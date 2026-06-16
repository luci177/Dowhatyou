import { sql } from './_db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { code } = req.query;
  if (!code || !/^VOID-[A-Z2-9]{6}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid code' });
  }

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        code        TEXT PRIMARY KEY,
        points      INTEGER NOT NULL DEFAULT 0,
        streak      INTEGER NOT NULL DEFAULT 0,
        last_claim  BIGINT  NOT NULL DEFAULT 0,
        last_date   TEXT    NOT NULL DEFAULT '',
        refer_pts   INTEGER NOT NULL DEFAULT 0,
        refer_count INTEGER NOT NULL DEFAULT 0,
        code_used   TEXT    NOT NULL DEFAULT '',
        created_at  TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    await sql`INSERT INTO users (code) VALUES (${code}) ON CONFLICT (code) DO NOTHING`;

    const rows = await sql`SELECT * FROM users WHERE code = ${code}`;
    return res.status(200).json(rows[0]);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
