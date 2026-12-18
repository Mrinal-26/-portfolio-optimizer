import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, pbkdf2Sync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_SYMBOLS, getQuotes } from './stockApi.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const dataDir = path.join(rootDir, 'server', 'data');
const dbPath = process.env.DB_PATH || path.join(dataDir, 'portfolio_optimizer.db');
const port = Number(process.env.PORT || 4173);
const sessionDays = 7;

mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'Portfolio Analyst',
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
`);

const userFields = 'id, name, email, role, created_at AS createdAt';
const joinedUserFields = 'users.id, users.name, users.email, users.role, users.created_at AS createdAt';

function json(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = pbkdf2Sync(String(password), salt, 210000, 32, 'sha256').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, storedHash, salt) {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// The sign-in form is prefilled with this demo account, so make sure it exists.
// INSERT OR IGNORE never touches an existing account with the same email.
function ensureDemoUser() {
  const { hash, salt } = hashPassword('QuantAI2026');
  db.prepare(
    'INSERT OR IGNORE INTO users (name, email, role, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)'
  ).run('Alex Morgan', 'alex@quantai.local', 'Portfolio Analyst', hash, salt);
}
// Never seed a known-password account into a production database.
if (process.env.NODE_ENV !== 'production') ensureDemoUser();

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt);
  return { token, expiresAt };
}

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' ? token : '';
}

function getAuthedUser(req) {
  const token = getBearerToken(req);
  if (!token) return null;

  const session = db.prepare(`
    SELECT sessions.token_hash, sessions.expires_at, ${joinedUserFields}
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
  `).get(hashToken(token));

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.token_hash);
    return null;
  }

  return {
    id: session.id,
    name: session.name,
    email: session.email,
    role: session.role,
    createdAt: session.createdAt,
  };
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('Request body is too large.');
  }
  return body ? JSON.parse(body) : {};
}

function validateAuthInput({ name, email, password }, requireName) {
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(name || '').trim();
  const cleanPassword = String(password || '');

  if (requireName && cleanName.length < 2) return 'Name must be at least 2 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return 'Enter a valid email address.';
  if (cleanPassword.length < 8) return 'Password must be at least 8 characters.';
  return '';
}

async function handleApi(req, res, url) {
  try {
    if (req.method === 'GET' && url.pathname === '/api/stocks') {
      const quotes = await getQuotes(DEFAULT_SYMBOLS);
      return json(res, 200, { quotes });
    }

    if (req.method === 'GET' && url.pathname === '/api/stocks/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      });

      const sendQuotes = async () => {
        if (res.writableEnded) return;
        try {
          const quotes = await getQuotes(DEFAULT_SYMBOLS);
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ quotes })}\n\n`);
          }
        } catch (err) {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ error: err instanceof Error ? err.message : 'Stock stream error' })}\n\n`);
          }
        }
      };

      await sendQuotes();
      const intervalId = setInterval(() => {
        void sendQuotes();
      }, 5000);

      req.on('close', () => {
        clearInterval(intervalId);
        if (!res.writableEnded) res.end();
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return json(res, 200, { ok: true, database: dbPath });
    }

    if (req.method === 'GET' && url.pathname === '/api/auth/me') {
      const user = getAuthedUser(req);
      return json(res, user ? 200 : 401, user ? { user } : { error: 'Not authenticated.' });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/register') {
      const body = await readJson(req);
      const error = validateAuthInput(body, true);
      if (error) return json(res, 400, { error });

      const email = normalizeEmail(body.email);
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) return json(res, 409, { error: 'An account with this email already exists.' });

      const { hash, salt } = hashPassword(body.password);
      const result = db.prepare(`
        INSERT INTO users (name, email, role, password_hash, password_salt)
        VALUES (?, ?, ?, ?, ?)
      `).run(String(body.name).trim(), email, 'Portfolio Analyst', hash, salt);
      const user = db.prepare(`SELECT ${userFields} FROM users WHERE id = ?`).get(result.lastInsertRowid);
      const session = createSession(user.id);
      return json(res, 201, { user, ...session });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      const body = await readJson(req);
      const error = validateAuthInput(body, false);
      if (error) return json(res, 400, { error });

      const userWithPassword = db.prepare(`
        SELECT id, name, email, role, created_at AS createdAt, password_hash, password_salt
        FROM users WHERE email = ?
      `).get(normalizeEmail(body.email));

      if (!userWithPassword || !verifyPassword(body.password, userWithPassword.password_hash, userWithPassword.password_salt)) {
        return json(res, 401, { error: 'Email or password is incorrect.' });
      }

      const session = createSession(userWithPassword.id);
      const { password_hash, password_salt, ...user } = userWithPassword;
      return json(res, 200, { user, ...session });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      const token = getBearerToken(req);
      if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
      return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: 'API route not found.' });
  } catch (error) {
    return json(res, 500, { error: error instanceof Error ? error.message : 'Unexpected server error.' });
  }
}

const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.ico', 'image/x-icon'],
]);

async function serveStatic(req, res, url) {
  const requestedPath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  let filePath = path.normalize(path.join(distDir, requestedPath));
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  try {
    const fileStat = await stat(filePath);
    if (fileStat.isDirectory()) filePath = path.join(filePath, 'index.html');
  } catch {
    filePath = path.join(distDir, 'index.html');
  }

  if (!existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Build the app first with npm run build.');
  }

  res.writeHead(200, {
    'Content-Type': contentTypes.get(path.extname(filePath)) || 'application/octet-stream',
  });
  createReadStream(filePath).pipe(res);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  return serveStatic(req, res, url);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Portfolio Optimizer server running at http://127.0.0.1:${port}`);
  console.log(`SQLite database: ${dbPath}`);
});
