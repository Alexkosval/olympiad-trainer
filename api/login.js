import { getDb } from './db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code } = req.body || {};
  if (!code || !code.trim()) {
    return res.status(400).json({ error: 'Code is required' });
  }

  const db = getDb();

  try {
    const { data, error } = await db
      .from('users')
      .select('code, name, progress, updated_at')
      .ilike('code', code.trim())
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Code not found' });
    }

    return res.status(200).json({
      code: data.code,
      name: data.name,
      progress: data.progress || {},
      updatedAt: data.updated_at,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
