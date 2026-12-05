import { getDb } from '../db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = req.headers['x-admin-token'];
  if (!token || token !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const db = getDb();

  try {
    const { data, error } = await db
      .from('users')
      .select('name, email, grade, progress, updated_at')
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Admin users error:', error);
      return res.status(500).json({ error: 'Server error' });
    }

    const users = (data || []).map((row) => ({
      name: row.name,
      email: row.email,
      grade: row.grade,
      progress: row.progress || {},
      updatedAt: row.updated_at,
    }));

    return res.status(200).json({ users });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
