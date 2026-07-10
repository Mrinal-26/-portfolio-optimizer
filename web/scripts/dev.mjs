import { spawn } from 'node:child_process';

function run(command, args, name, env = {}) {
  const child = spawn(command, args, {
    shell: true,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });

  child.on('exit', code => {
    if (code && code !== 0) process.exit(code);
  });

  return child;
}

const api = run('node', ['server/server.mjs'], 'api', { PORT: '3001' });
const vite = run('vite', ['--host', '127.0.0.1'], 'vite');

function shutdown() {
  api.kill();
  vite.kill();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
