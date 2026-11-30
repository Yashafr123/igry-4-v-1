import { sql, ensureSchema, playerByToken, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  await sql`DELETE FROM players WHERE id = ${me.id}`;
  return res.status(200).json({ ok: true });
}
