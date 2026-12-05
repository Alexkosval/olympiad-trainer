import { getDb } from './db.js';

// Ежедневный пинг базы, чтобы бесплатный проект Supabase не уходил на паузу.
// Vercel Cron вызывает этот endpoint по расписанию из vercel.json
// и передаёт заголовок Authorization: Bearer <CRON_SECRET>.
export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { count, error } = await getDb()
      .from('users')
      .select('user_id', { count: 'exact', head: true });

    if (error) {
      console.error('Keepalive error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }

    return res.status(200).json({ ok: true, users: count, at: new Date().toISOString() });
  } catch (err) {
    console.error('Keepalive error:', err);
    return res.status(500).json({ ok: false, error: 'Server error' });
  }
}
