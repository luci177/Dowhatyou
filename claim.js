import { sql } from './_db.js';

const COOLDOWN_MS = 24 * 60 * 60 * 1000;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { code } = req.body;
  if (!code || !/^VOID-[A-Z2-9]{6}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid code' });
  }

  try {
    const rows = await sql`SELECT * FROM users WHERE code = ${code}`;
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const user = rows[0];

    const now = Date.now();
    if (user.last_claim > 0 && now - user.last_claim < COOLDOWN_MS) {
      return res.status(429).json({ error: 'Cooldown active', next_claim: user.last_claim + COOLDOWN_MS });
    }

    const today = new Date().toISOString().slice(0, 10);
    let streak = user.streak;
    if (!user.last_date) {
      streak = 1;
    } else {
      const diff = Math.round((new Date(today) - new Date(user.last_date)) / 86400000);
      streak = diff === 1 ? streak + 1 : 1;
    }

    const updated = await sql`
      UPDATE users
      SET points = points + 100, streak = ${streak}, last_claim = ${now}, last_date = ${today}
      WHERE code = ${code}
      RETURNING *
    `;
    return res.status(200).json(updated[0]);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
