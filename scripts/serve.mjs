#!/usr/bin/env node

import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const port = Number.parseInt(process.env.PORT || '8000', 10);
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
  '.webp': 'image/webp',
};

createServer(async (request, response) => {
  let requestPath;
  try { requestPath = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { return response.writeHead(400).end('Bad request'); }
  const relativePath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
  const filePath = path.resolve(root, relativePath);

  // Never serve .dev.vars, .git or other local configuration, even via a symlink.
  const privatePath = file => !file.startsWith(`${root}${path.sep}`) ||
    path.relative(root, file).split(path.sep).some(part => part.startsWith('.'));
  if (privatePath(filePath)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    if (privatePath(await realpath(filePath))) return response.writeHead(403).end('Forbidden');
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('Not a file');
    const type = types[path.extname(filePath)] || 'application/octet-stream';
    const headers = {'Content-Type':type,'Cache-Control':'no-cache','Content-Length':info.size};
    let range;
    if (type === 'audio/mpeg' || type === 'video/mp4') {
      headers['Accept-Ranges']='bytes';
      const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
      if (match && (match[1] || match[2])) {
        const start = match[1] ? Number(match[1]) : Math.max(0,info.size-Number(match[2]));
        const end = match[1] && match[2] ? Math.min(Number(match[2]),info.size-1) : info.size-1;
        if (start > end) return response.writeHead(416, {'Content-Range':'bytes */'+info.size}).end();
        headers['Content-Range']='bytes '+start+'-'+end+'/'+info.size;
        headers['Content-Length']=end-start+1;
        range={start,end};
      }
    }
    response.writeHead(range ? 206 : 200, headers);
    if(request.method === 'HEAD') return response.end();
    createReadStream(filePath,range).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`LawScape is ready at http://127.0.0.1:${port}`);
});
