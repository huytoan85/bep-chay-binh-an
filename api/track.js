import crypto from 'node:crypto';
import { readJsonBody, sendJson } from './_auth.js';
import { getStore, saveStore } from './_store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  const body = await readJsonBody(req);
  const type = body.type === 'shopee_click' ? 'shopee_click' : body.type === 'pageview' ? 'pageview' : null;
  if (!type) {
    return sendJson(res, 400, { ok: false, error: 'Invalid event type' });
  }

  const store = await getStore();
  const ts = typeof body.ts === 'number' && body.ts > 0 ? body.ts : Date.now();
  const id = crypto.randomUUID ? crypto.randomUUID() : `${ts}-${Math.random().toString(36).slice(2, 8)}`;

  if (type === 'pageview') {
    store.visits.push({
      id,
      ts,
      path: String(body.path || '/').slice(0, 300),
      title: String(body.title || '').slice(0, 300),
      referrer: String(body.referrer || '').slice(0, 400),
      device: body.device === 'mobile' ? 'mobile' : 'desktop',
    });
  } else {
    store.clicks.push({
      id,
      ts,
      ma: String(body.ma || '').slice(0, 40),
      ten: String(body.ten || '').slice(0, 300),
      nhom: String(body.nhom || '').slice(0, 40),
      gia: Number(body.gia) || 0,
      path: String(body.path || '/').slice(0, 300),
      url: String(body.url || '').slice(0, 600),
      device: body.device === 'mobile' ? 'mobile' : 'desktop',
    });
  }

  await saveStore(store);
  return sendJson(res, 200, { ok: true });
}
