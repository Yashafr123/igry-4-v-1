import { sql, ensureSchema, playerByToken, publicPlayer, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  const rows = await sql`UPDATE players SET visits = visits + 1, last_seen = now()
    WHERE id = ${me.id} RETURNING id, nickname, avatar, visits, theme, last_seen`;
  const tot = await sql`SELECT COALESCE(SUM(best),0)::int AS total FROM scores WHERE player_id = ${me.id}`;
  return res.status(200).json({ player: publicPlayer(rows[0], tot[0].total) });
}
