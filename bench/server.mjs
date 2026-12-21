// Local web server for the benchmark. Chrome is started with
//   --host-resolver-rules="MAP *.test 127.0.0.1:PORT"
// so every *.test hostname (first-party sites, ad script hosts, ad landing pages) resolves here.
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { buildCases, ALL_AD } from './cases.mjs';

export function startServer(port = 8080) {
  const cases = buildCases();
  const byPath = new Map();
  const files = new Map();
  for (const c of cases) {
    byPath.set(`${c.site}/case/${c.id}`, c);
    for (const [k, v] of Object.entries(c.files)) files.set(k, v);
  }
  const log = [];
  const srv = http.createServer((req, res) => {
    const host = (req.headers.host || '').split(':')[0];
    const u = new URL(req.url, `http://${host}`);
    const key = host + u.pathname;
    log.push({ t: Date.now(), host, path: u.pathname, method: req.method });
    if (byPath.has(key)) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(byPath.get(key).html); }
    if (files.has(key)) {
      const body = files.get(key);
      res.writeHead(200, { 'content-type': key.endsWith('.html') ? 'text/html' : 'application/javascript', 'cache-control': 'no-store' });
      return res.end(body);
    }
    if (u.pathname === '/out' && u.searchParams.get('u')) { res.writeHead(302, { location: u.searchParams.get('u') }); return res.end(); }
    if (u.pathname === '/collect') { res.writeHead(204); return res.end(); }
    const ad = ALL_AD.has(host);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><title>${ad ? 'AD' : 'LANDING'} ${host}${u.pathname}</title><body style="font-family:Arial;padding:40px;background:${ad ? '#ffebee' : '#e8f5e9'}"><h1>${ad ? '&#9888; AD / unwanted page' : '&#10004; Intended page'}</h1><p>${host}${u.pathname}</p></body>`);
  });
  return new Promise((resolve) => srv.listen(port, '127.0.0.1', () => resolve({ srv, cases, log })));
}

// run only when this file is started directly (works on Windows paths too)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer(Number(process.argv[2] || 8080)).then(({ cases }) => console.log(`serving ${cases.length} cases`));
}
