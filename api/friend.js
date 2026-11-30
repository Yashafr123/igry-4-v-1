import { sql, ensureSchema, playerByToken, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  const body = req.body || {};
  const friendId = Math.floor(Number(body.playerId) || 0);
  if (!friendId || friendId === me.id) return res.status(400).json({ error: 'playerId' });
  if (body.op === 'remove') {
    await sql`DELETE FROM friendships WHERE player_id = ${me.id} AND friend_id = ${friendId}`;
  } else {
    await sql`INSERT INTO friendships (player_id, friend_id) VALUES (${me.id}, ${friendId})
      ON CONFLICT DO NOTHING`;
  }
  const fr = await sql`SELECT friend_id FROM friendships WHERE player_id = ${me.id}`;
  return res.status(200).json({ ok: true, friendIds: fr.map((r) => r.friend_id) });
}
