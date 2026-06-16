import { sql } from './_db.js';

const REFER_REWARD = 500;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { myCode, referCode } = req.body;
  const codeRx = /^VOID-[A-Z2-9]{6}$/;
  if (!codeRx.test(myCode) || !codeRx.test(referCode)) {
    return res.status(400).json({ error: 'Invalid code format' });
  }
  if (myCode === referCode) {
    return res.status(400).json({ error: 'Cannot use own code' });
  }

  try {
    const rxRows = await sql`SELECT * FROM users WHERE code = ${myCode}`;
    if (!rxRows.length) return res.status(404).json({ error: 'Your user not found' });
    if (rxRows[0].code_used) return res.status(409).json({ error: 'You have already applied a referral code' });

    const rfRows = await sql`SELECT * FROM users WHERE code = ${referCode}`;
    if (!rfRows.length) return res.status(404).json({ error: 'Referral code not found' });

    const updatedRx = await sql`
      UPDATE users SET points = points + ${REFER_REWARD}, code_used = ${referCode}
      WHERE code = ${myCode} RETURNING *
    `;

    const updatedRf = await sql`
      UPDATE users
      SET points = points + ${REFER_REWARD},
          refer_pts = refer_pts + ${REFER_REWARD},
          refer_count = refer_count + 1
      WHERE code = ${referCode} RETURNING *
    `;

    return res.status(200).json({ receiver: updatedRx[0], referrer: updatedRf[0] });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
