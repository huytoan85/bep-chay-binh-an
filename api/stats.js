import { sendJson, verifyToken } from './_auth.js';
import { getStorageMode, getStore, saveStore } from './_store.js';

export default async function handler(req, res) {
  const session = verifyToken(req);
  if (!session) {
    return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    const store = await getStore();
    return sendJson(res, 200, {
      ok: true,
      storageMode: getStorageMode(),
      visits: store.visits,
      clicks: store.clicks,
    });
  }

  if (req.method === 'DELETE') {
    const url = new URL(req.url || '/api/stats', 'http://localhost');
    const scope = url.searchParams.get('scope') || 'all';
    const store = await getStore();
    if (scope === 'visits') store.visits = [];
    else if (scope === 'clicks') store.clicks = [];
    else {
      store.visits = [];
      store.clicks = [];
    }
    await saveStore(store);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}
