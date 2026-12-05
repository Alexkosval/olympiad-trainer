import { getDb } from './db.js';

function generateCode(name) {
  const prefix = name.trim().split(/\s+/)[0].toUpperCase();
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${digits}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const db = getDb();

  for (let i = 0; i < 10; i++) {
    const code = generateCode(name);
    const { error } = await db.from('users').insert({
      code,
      name: name.trim(),
      progress: {},
    });

    if (!error) {
      return res.status(200).json({ code, name: name.trim() });
    }

    if (error.code === '23505') {
      continue; // unique constraint violation, retry
    }

    console.error('Register error:', error);
    return res.status(500).json({ error: 'Server error' });
  }

  return res.status(500).json({ error: 'Could not generate unique code' });
}
