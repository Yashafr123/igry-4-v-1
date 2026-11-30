import { sql, ensureSchema, playerByToken, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  await ensureSchema();
  const me = await playerByToken(req);
  if (!me) return res.status(401).json({ error: 'unknown token' });
  const body = req.body || {};
  const game = String(body.game || '').slice(0, 40);
  const points = Math.max(0, Math.floor(Number(body.points) || 0));
  if (!game || points <= 0) return res.status(400).json({ error: 'game/points' });
  await sql`INSERT INTO scores (player_id, game, best) VALUES (${me.id}, ${game}, ${points})
    ON CONFLICT (player_id, game) DO UPDATE SET best = GREATEST(scores.best, EXCLUDED.best)`;
  const tot = await sql`SELECT COALESCE(SUM(best),0)::int AS total FROM scores WHERE player_id = ${me.id}`;
  return res.status(200).json({ ok: true, best_total: tot[0].total });
}
