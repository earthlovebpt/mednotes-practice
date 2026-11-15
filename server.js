const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/data.js': ['data.js', 'text/javascript; charset=utf-8'],
};

http.createServer((request, response) => {
  const asset = assets[new URL(request.url, 'http://localhost').pathname];
  if (!asset || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end('Not found');
    return;
  }
  response.setHeader('Content-Type', asset[1]);
  if (request.method === 'HEAD') return response.end();
  fs.createReadStream(path.join(__dirname, 'dist', asset[0]))
    .on('error', () => response.writeHead(500).end('Unable to load asset'))
    .pipe(response);
}).listen(process.env.PORT || 3000, '0.0.0.0');
