import { sql, ensureSchema, publicPlayer, applyCors } from './_db.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  await ensureSchema();
  const rows = await sql`
    SELECT p.id, p.nickname, p.avatar, p.visits, p.last_seen,
           COALESCE(SUM(s.best),0)::int AS best_total
    FROM players p LEFT JOIN scores s ON s.player_id = p.id
    GROUP BY p.id
    ORDER BY best_total DESC, p.visits DESC
    LIMIT 200`;
  return res.status(200).json({ players: rows.map((r) => publicPlayer(r, r.best_total)) });
}
