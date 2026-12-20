import { readJsonBody, sendJson, signToken, verifyCredentials, verifyToken } from './_auth.js';
import { getStorageMode } from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const session = verifyToken(req);
    if (!session) return sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập' });
    return sendJson(res, 200, { ok: true, user: session.u, storageMode: getStorageMode() });
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!verifyCredentials(username, password)) {
      return sendJson(res, 401, { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu' });
    }
    const token = signToken(username);
    return sendJson(res, 200, { ok: true, token, user: username, storageMode: getStorageMode() });
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}
