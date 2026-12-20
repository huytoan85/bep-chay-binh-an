import fs from 'node:fs/promises';
import path from 'node:path';

const STORE_KEY = 'bcba_store_v1';
const MAX_LOGS = 5000;

function getKvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

export function getStorageMode() {
  if (getKvConfig()) return 'kv';
  if (process.env.VERCEL) return 'tmp';
  return 'file';
}

function getFilePath() {
  if (process.env.VERCEL) return '/tmp/bcba-store.json';
  return path.join(process.cwd(), 'data', 'store.json');
}

function normalizeStore(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    catalog: s.catalog && typeof s.catalog === 'object' ? s.catalog : null,
    visits: Array.isArray(s.visits) ? s.visits.slice(-MAX_LOGS) : [],
    clicks: Array.isArray(s.clicks) ? s.clicks.slice(-MAX_LOGS) : [],
  };
}

export async function getStore() {
  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${STORE_KEY}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (!res.ok) return normalizeStore(null);
      const data = await res.json();
      if (!data.result) return normalizeStore(null);
      const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
      return normalizeStore(parsed);
    } catch {
      return normalizeStore(null);
    }
  }

  try {
    const raw = await fs.readFile(getFilePath(), 'utf8');
    return normalizeStore(JSON.parse(raw));
  } catch {
    return normalizeStore(null);
  }
}

export async function saveStore(store) {
  const clean = normalizeStore(store);
  const kv = getKvConfig();
  if (kv) {
    const res = await fetch(`${kv.url}/set/${STORE_KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(clean)),
    });
    if (!res.ok) {
      throw new Error(`KV save failed (${res.status})`);
    }
    return clean;
  }

  const fp = getFilePath();
  await fs.mkdir(path.dirname(fp), { recursive: true });
  await fs.writeFile(fp, JSON.stringify(clean, null, 2), 'utf8');
  return clean;
}
