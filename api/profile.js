import { sql, ensureSchema, playerByToken, publicPlayer, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  const body = req.body || {};
  const nickname = String(body.nickname || me.nickname).trim().slice(0, 24) || me.nickname;
  const avatar = String(body.avatar || me.avatar).slice(0, 8);
  const theme = body.theme === 'dark' ? 'dark' : body.theme === 'light' ? 'light' : me.theme;
  const rows = await sql`UPDATE players SET nickname = ${nickname}, avatar = ${avatar}, theme = ${theme}
    WHERE id = ${me.id} RETURNING id, nickname, avatar, visits, theme, last_seen`;
  const tot = await sql`SELECT COALESCE(SUM(best),0)::int AS total FROM scores WHERE player_id = ${me.id}`;
  return res.status(200).json({ player: publicPlayer(rows[0], tot[0].total) });
}
