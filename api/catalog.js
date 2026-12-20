import { readJsonBody, sendJson, verifyToken } from './_auth.js';
import { getStorageMode, getStore, saveStore } from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const store = await getStore();
    return sendJson(res, 200, {
      ok: true,
      storageMode: getStorageMode(),
      catalog: store.catalog,
    });
  }

  const session = verifyToken(req);
  if (!session) {
    return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
  }

  if (req.method === 'PUT') {
    const body = await readJsonBody(req);
    if (!Array.isArray(body.nhom) || !Array.isArray(body.sanPham) || !Array.isArray(body.dungCu)) {
      return sendJson(res, 400, { ok: false, error: 'Dữ liệu danh mục không hợp lệ' });
    }
    const store = await getStore();
    store.catalog = {
      nhom: body.nhom,
      sanPham: body.sanPham,
      dungCu: body.dungCu,
      updatedAt: Date.now(),
    };
    await saveStore(store);
    return sendJson(res, 200, { ok: true, storageMode: getStorageMode() });
  }

  if (req.method === 'DELETE') {
    const store = await getStore();
    store.catalog = null;
    await saveStore(store);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}
