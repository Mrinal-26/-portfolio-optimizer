type PdfLine = {
  text: string;
  size?: number;
  font?: 'regular' | 'bold';
  color?: [number, number, number]; // RGB 0-1
  gapAfter?: number;
};

function escapePdfText(text: string) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars = 84) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function expandLines(lines: PdfLine[]): PdfLine[] {
  const result: PdfLine[] = [];
  for (const line of lines) {
    const chunks = wrapText(line.text);
    chunks.forEach((chunk, index) => {
      result.push({
        text: chunk,
        size: line.size ?? 10,
        font: line.font ?? 'regular',
        color: line.color,
        gapAfter: index === chunks.length - 1 ? (line.gapAfter ?? 4) : 4,
      });
    });
  }
  return result;
}

function buildPageStream(lines: PdfLine[]): string {
  const ops: string[] = [];
  let y = 740;

  for (const line of lines) {
    const sz = line.size ?? 10;
    const f = line.font === 'bold' ? '/F2' : '/F1';
    const gap = line.gapAfter ?? 4;

    if (line.color) {
      ops.push(`${line.color[0].toFixed(3)} ${line.color[1].toFixed(3)} ${line.color[2].toFixed(3)} rg`);
    } else {
      ops.push('0 0 0 rg');
    }

    ops.push(`BT ${f} ${sz} Tf 48 ${y.toFixed(2)} Td (${escapePdfText(line.text)}) Tj ET`);
    y -= sz + gap;
  }

  return ops.join('\n');
}

export function downloadPdfReport(options: { fileName: string; title: string; lines: PdfLine[] }) {
  // Split lines into pages
  const allLines = expandLines([
    { text: options.title, size: 20, font: 'bold', gapAfter: 6 },
    { text: `QuantAI Pro — Institutional Portfolio Report`, size: 9, color: [0.4, 0.4, 0.5], gapAfter: 14 },
    ...options.lines,
  ]);

  const pages: PdfLine[][] = [];
  const maxPerPage = 42;
  for (let i = 0; i < allLines.length; i += maxPerPage) {
    pages.push(allLines.slice(i, i + maxPerPage));
  }
  if (pages.length === 0) pages.push([]);

  // Build objects with sequential numbering:
  // obj 1 = Catalog
  // obj 2 = Pages
  // obj 3 = Font Regular (Helvetica)
  // obj 4 = Font Bold (Helvetica-Bold)
  // obj 5,6,... = alternating Page, Stream for each page

  const numPages = pages.length;
  const pageObjNums: number[] = [];
  const streamObjNums: number[] = [];
  for (let i = 0; i < numPages; i++) {
    pageObjNums.push(5 + i * 2);
    streamObjNums.push(6 + i * 2);
  }
  const totalObjects = 4 + numPages * 2;

  // Build raw object strings indexed by object number (1-based)
  const objStrings: Record<number, string> = {};

  // 1: Catalog
  objStrings[1] = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj`;

  // 2: Pages
  const kidsStr = pageObjNums.map(n => `${n} 0 R`).join(' ');
  objStrings[2] = `2 0 obj\n<< /Type /Pages /Kids [${kidsStr}] /Count ${numPages} >>\nendobj`;

  // 3: Font Regular
  objStrings[3] = `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj`;

  // 4: Font Bold
  objStrings[4] = `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj`;

  // Page and stream objects
  for (let i = 0; i < numPages; i++) {
    const pageNum = pageObjNums[i];
    const streamNum = streamObjNums[i];
    const stream = buildPageStream(pages[i]);

    objStrings[pageNum] = [
      `${pageNum} 0 obj`,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]`,
      `   /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamNum} 0 R >>`,
      `endobj`,
    ].join('\n');

    objStrings[streamNum] = [
      `${streamNum} 0 obj`,
      `<< /Length ${stream.length} >>`,
      `stream`,
      stream,
      `endstream`,
      `endobj`,
    ].join('\n');
  }

  // Assemble PDF in object-number order
  const header = '%PDF-1.4\n';
  let body = '';
  const offsets: number[] = new Array(totalObjects + 1).fill(0);

  for (let n = 1; n <= totalObjects; n++) {
    offsets[n] = header.length + body.length;
    body += objStrings[n] + '\n';
  }

  // Cross-reference table
  const xrefStart = header.length + body.length;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= totalObjects; n++) {
    xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  const pdfContent = `${header}${body}${xref}${trailer}`;

  const blob = new Blob([pdfContent], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = options.fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
