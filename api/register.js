import { sql, ensureSchema, publicPlayer, applyCors } from './_db.js';
import { randomUUID } from 'node:crypto';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const body = req.body || {};
  const nickname = String(body.nickname || '').trim().slice(0, 24);
  const avatar = String(body.avatar || '🐼').slice(0, 8);
  if (!nickname) return res.status(400).json({ error: 'nickname required' });
  const token = randomUUID();
  const rows = await sql`INSERT INTO players (nickname, avatar, token)
    VALUES (${nickname}, ${avatar}, ${token}) RETURNING id, nickname, avatar, visits, theme, last_seen`;
  return res.status(200).json({ token, player: publicPlayer(rows[0], 0) });
}
