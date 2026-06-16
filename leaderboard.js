import { sql } from './_db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const rows = await sql`
      SELECT code, points, streak, refer_count
      FROM users ORDER BY points DESC LIMIT 10
    `;
    const ranked = rows.map((u, i) => ({
      rank:        i + 1,
      name:        u.code.slice(0, 9),
      pts:         u.points,
      streak:      u.streak,
      refer_count: u.refer_count,
    }));
    return res.status(200).json(ranked);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
