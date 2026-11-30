import { sql, ensureSchema, playerByToken, publicPlayer, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  const tot = await sql`SELECT COALESCE(SUM(best),0)::int AS total FROM scores WHERE player_id = ${me.id}`;
  const fr = await sql`SELECT friend_id FROM friendships WHERE player_id = ${me.id}`;
  return res.status(200).json({
    player: publicPlayer(me, tot[0].total),
    friendIds: fr.map((r) => r.friend_id),
  });
}
