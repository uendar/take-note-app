import { query } from '../db.js';
import { unauthorized } from '../errors.js';

// Postgres INTEGER tops out here, anything bigger would blow up in the query
const MAX_ID = 2147483647;

// Reads X-User-Id and loads the user. It never rejects by itself,
// routes that need a user use requireUser below.
export async function loadUser(req, res, next) {
  const header = req.header('X-User-Id');
  if (!header || !/^\d+$/.test(header.trim())) return next();

  const id = Number(header.trim());
  if (id < 1 || id > MAX_ID) return next();

  const { rows } = await query('SELECT id, name, email FROM users WHERE id = $1', [id]);
  req.user = rows[0];
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) {
    const msg = req.header('X-User-Id')
      ? 'Përdoruesi nuk u gjet.'
      : 'Duhet të zgjidhni një përdorues për të vazhduar.';
    return next(unauthorized(msg));
  }
  next();
}
