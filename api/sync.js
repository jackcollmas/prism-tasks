export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-sync-pin');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const requiredPin = process.env.SYNC_PIN;

  if (!url || !token) {
    return res.status(500).json({ error: 'Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN' });
  }

  if (requiredPin && req.headers['x-sync-pin'] !== requiredPin) {
    return res.status(401).json({ error: 'Invalid sync PIN' });
  }

  const KEY = 'prism_tasks_cloud_snapshot';

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${url}/get/${KEY}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await r.json();
      console.log('[api/sync] GET result:', r.status, 'hasResult:', !!json.result);
      if (!r.ok) throw new Error(json.error || 'Upstash GET failed');
      let data = json.result ? JSON.parse(json.result) : null;
      if (typeof data === 'string') data = JSON.parse(data);
      return res.status(200).json({ data });
    }

    if (req.method === 'POST') {
      const { data } = req.body || {};
      if (!data || typeof data !== 'object') {
        return res.status(400).json({ error: 'Missing data object' });
      }
      const r = await fetch(`${url}/set/${KEY}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      const json = await r.json();
      console.log('[api/sync] POST result:', r.status, 'keys:', Object.keys(data).length, json);
      if (!r.ok) throw new Error(json.error || 'Upstash SET failed');
      return res.status(200).json({ ok: true, updatedAt: Date.now() });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[api/sync] Error:', err);
    return res.status(500).json({ error: err.message || 'Sync failed' });
  }
}
