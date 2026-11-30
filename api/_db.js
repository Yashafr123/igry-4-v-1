import { neon } from '@neondatabase/serverless';

export const sql = neon(process.env.DATABASE_URL);

let schemaReady = null;
export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS players (
        id SERIAL PRIMARY KEY,
        nickname TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT '🐼',
        token TEXT UNIQUE NOT NULL,
        visits INTEGER NOT NULL DEFAULT 1,
        theme TEXT NOT NULL DEFAULT 'light',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        last_seen TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS scores (
        player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        game TEXT NOT NULL,
        best INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (player_id, game)
      )`;
      await sql`CREATE TABLE IF NOT EXISTS friendships (
        player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        friend_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        PRIMARY KEY (player_id, friend_id)
      )`;
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function playerByToken(req) {
  const token = req.headers['x-token'];
  if (!token) return null;
  const rows = await sql`SELECT id, nickname, avatar, visits, theme FROM players WHERE token = ${token}`;
  return rows[0] || null;
}

export function publicPlayer(p, bestTotal) {
  return {
    id: p.id,
    nickname: p.nickname,
    avatar: p.avatar,
    visits: p.visits,
    best_total: bestTotal || 0,
    last_seen: p.last_seen,
  };
}

export function applyCors(req, res) {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-token');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}
