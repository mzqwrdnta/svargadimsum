-- Migration: game fixes (kota/instagram persistence, player quota settings, RLS lockdown)
-- Run this in Supabase SQL Editor BEFORE deploying the updated /api/game routes.
--
-- Why:
--  1. game_players had no kota/instagram columns, so the registration form discarded them.
--  2. game_max_players / game_max_plays_per_ip were missing, so the daily quota was
--     mistakenly derived from game_max_winners (only 1 player per day could play).
--  3. The anon role could SELECT/UPDATE every row in game_players, exposing customer
--     phone numbers. The game routes now use the service-role key, so anon access
--     to game_players / game_vouchers / game_daily_winners is no longer needed.

-- ============================================
-- 1. Persist optional registration fields
-- ============================================
ALTER TABLE game_players ADD COLUMN IF NOT EXISTS kota TEXT;
ALTER TABLE game_players ADD COLUMN IF NOT EXISTS instagram TEXT;

-- ============================================
-- 2. Daily quota settings
-- ============================================
INSERT INTO game_settings (key, value) VALUES
  ('game_max_players', '500'),
  ('game_max_plays_per_ip', '5')
ON CONFLICT (key) DO NOTHING;

-- ============================================
-- 3. Lock down anon access to game tables
--    Public visitors reach game data only through /api/game/* (service role).
--    Logged-in admins keep their access via the "Admin all access ..." policies.
-- ============================================
DROP POLICY IF EXISTS "Public insert players" ON game_players;
DROP POLICY IF EXISTS "Public read players" ON game_players;
DROP POLICY IF EXISTS "Public update players" ON game_players;
DROP POLICY IF EXISTS "Public read winners" ON game_daily_winners;

-- game_vouchers was never exposed to anon; assert it stays that way.
DROP POLICY IF EXISTS "Public read vouchers" ON game_vouchers;
DROP POLICY IF EXISTS "Public update vouchers" ON game_vouchers;
DROP POLICY IF EXISTS "Public insert vouchers" ON game_vouchers;

REVOKE ALL ON TABLE game_players FROM anon;
REVOKE ALL ON TABLE game_vouchers FROM anon;
REVOKE ALL ON TABLE game_daily_winners FROM anon;

-- game_settings stays readable by anon: the public /game page renders the rules
-- (timer, lives, pairs, schedule) straight from it.
GRANT SELECT ON TABLE game_settings TO anon;

-- ============================================
-- 4. Support indexes
-- ============================================
CREATE INDEX IF NOT EXISTS idx_game_players_whatsapp_date
  ON game_players (whatsapp, play_date);
CREATE INDEX IF NOT EXISTS idx_game_players_date_status
  ON game_players (play_date, status);
CREATE INDEX IF NOT EXISTS idx_game_players_ip_date
  ON game_players (ip, play_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_game_daily_winners_date_voucher
  ON game_daily_winners (tanggal, voucher_code);

-- ============================================
-- 5. Verify (expect one row per key, anon grants empty for the three game tables)
-- ============================================
-- SELECT key, value FROM game_settings WHERE key LIKE 'game_%' ORDER BY key;
-- SELECT grantee, table_name, privilege FROM information_schema.role_table_grants
--   WHERE table_name LIKE 'game_%' AND grantee = 'anon';