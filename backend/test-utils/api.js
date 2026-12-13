import { app } from '../src/app.js';

let server;
let baseUrl;

// Starts the app on a random port the first time it's needed.
async function start() {
  if (server) return;
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
}

export function stop() {
  server?.close();
}

// call('/api/notes', { user: 1 }) -> { status, body }
// `body` is sent as JSON, `raw` is sent as-is (to test broken JSON).
export async function call(path, { user, method = 'GET', body, raw } = {}) {
  await start();
  const headers = {};
  if (user !== undefined) headers['X-User-Id'] = String(user);
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  return { status: res.status, body: await res.json() };
}
