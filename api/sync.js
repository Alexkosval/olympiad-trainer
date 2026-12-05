import { getDb } from './db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code, progress, updatedAt } = req.body || {};
  if (!code) {
    return res.status(400).json({ error: 'Code is required' });
  }

  const db = getDb();

  try {
    const { data: cloud, error: fetchError } = await db
      .from('users')
      .select('progress, updated_at')
      .ilike('code', code)
      .single();

    if (fetchError || !cloud) {
      return res.status(404).json({ error: 'Code not found' });
    }

    if (progress && updatedAt) {
      const clientTime = new Date(updatedAt).getTime();
      const cloudTime = new Date(cloud.updated_at).getTime();

      if (clientTime >= cloudTime) {
        const now = new Date().toISOString();
        await db
          .from('users')
          .update({ progress, updated_at: now })
          .ilike('code', code);

        return res.status(200).json({ progress, updatedAt: now, source: 'local' });
      } else {
        return res.status(200).json({
          progress: cloud.progress || {},
          updatedAt: cloud.updated_at,
          source: 'cloud',
        });
      }
    }

    return res.status(200).json({
      progress: cloud.progress || {},
      updatedAt: cloud.updated_at,
      source: 'cloud',
    });
  } catch (err) {
    console.error('Sync error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
