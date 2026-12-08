-- Schema PostgreSQL de produção do Tryhard Hub (DP03 / DP05)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  display_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  riot_id VARCHAR(80),
  riot_puuid VARCHAR(80) UNIQUE,
  riot_verified BOOLEAN NOT NULL DEFAULT FALSE,
  riot_verification_method VARCHAR(40),
  riot_verified_at TIMESTAMP,
  discord_id VARCHAR(64) UNIQUE,
  discord_handle VARCHAR(80),
  discord_avatar_url TEXT,
  game VARCHAR(30) NOT NULL DEFAULT 'VALORANT',
  rank_tier VARCHAR(40) NOT NULL DEFAULT 'Platina I',
  rank_score INTEGER NOT NULL DEFAULT 15,
  role_name VARCHAR(40) NOT NULL DEFAULT 'Flex',
  avatar_agent VARCHAR(40) NOT NULL DEFAULT 'omen',
  top_agents_icons_json TEXT NOT NULL DEFAULT '["omen"]',
  objective VARCHAR(80) NOT NULL DEFAULT 'Subir de Elo / Tryhard',
  target_rank_min INTEGER NOT NULL DEFAULT 12,
  target_rank_max INTEGER NOT NULL DEFAULT 24,
  schedule VARCHAR(60) NOT NULL DEFAULT 'Noite (19h – 23h)',
  party_mode VARCHAR(20) NOT NULL DEFAULT 'grupo',
  comm_discord BOOLEAN NOT NULL DEFAULT TRUE,
  comm_mic BOOLEAN NOT NULL DEFAULT TRUE,
  style_calm BOOLEAN NOT NULL DEFAULT TRUE,
  style_no_toxic BOOLEAN NOT NULL DEFAULT TRUE,
  style_focused BOOLEAN NOT NULL DEFAULT FALSE,
  tags_json TEXT NOT NULL DEFAULT '[]',
  short_note VARCHAR(80) NOT NULL DEFAULT 'Tranquilo • Mic',
  availability_status BOOLEAN NOT NULL DEFAULT TRUE,
  privacy_show_discord BOOLEAN NOT NULL DEFAULT TRUE,
  tracker_source VARCHAR(80) NOT NULL DEFAULT 'Declarado pelo usuário',
  tracker_synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  kd_ratio NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  win_rate NUMERIC(5,1) NOT NULL DEFAULT 0.0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  adr NUMERIC(5,1) NOT NULL DEFAULT 0.0,
  hs_pct NUMERIC(4,1) NOT NULL DEFAULT 0.0,
  top_agents_json TEXT NOT NULL DEFAULT '[]',
  reputation_score NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  reputation_tags_json TEXT NOT NULL DEFAULT '[]',
  penalty_points NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  last_active_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  play_frequency VARCHAR(40) DEFAULT '3 a 5x por semana',
  games_json TEXT DEFAULT '["VALORANT"]',
  is_moderator BOOLEAN DEFAULT FALSE,
  restricted_until TIMESTAMP,
  steam_id VARCHAR(120),
  game_profiles_json TEXT DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_users_search_attrs
  ON users (game, rank_score, availability_status, objective, schedule);

CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(96) PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS groups_fixed (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game VARCHAR(30) NOT NULL DEFAULT 'VALORANT',
  max_size INTEGER NOT NULL DEFAULT 5,
  schedule_label VARCHAR(80) NOT NULL DEFAULT 'Seg a Sex 19h–23h',
  synergy_override INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  filter_objective VARCHAR(80) NOT NULL DEFAULT 'Subir de Elo',
  filter_elo_label VARCHAR(80) NOT NULL DEFAULT 'Platina III – Ascendente I',
  filter_convivencia VARCHAR(80) NOT NULL DEFAULT 'Tranquilo • Boa Com.',
  filter_schedule VARCHAR(60) NOT NULL DEFAULT 'Noite (19h – 23h)',
  filter_min_compat INTEGER NOT NULL DEFAULT 80,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  voice_channel_id VARCHAR(64),
  voice_channel_name VARCHAR(100),
  voice_invite_url TEXT,
  voice_created_at TIMESTAMP,
  voice_expires_at TIMESTAMP,
  custom_discord_url TEXT
);

CREATE TABLE IF NOT EXISTS group_members (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES groups_fixed(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot_index INTEGER NOT NULL,
  role_label VARCHAR(40) NOT NULL DEFAULT 'FLEX',
  status VARCHAR(20) NOT NULL DEFAULT 'accepted',
  UNIQUE (group_id, user_id),
  UNIQUE (group_id, slot_index)
);

CREATE TABLE IF NOT EXISTS group_invites (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES groups_fixed(id) ON DELETE CASCADE,
  inviter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_label VARCHAR(40) NOT NULL DEFAULT 'FLEX',
  compatibility_score INTEGER NOT NULL DEFAULT 80,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS matchmaking_queue (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL REFERENCES groups_fixed(id) ON DELETE CASCADE,
  game VARCHAR(30) NOT NULL DEFAULT 'VALORANT',
  status VARCHAR(20) NOT NULL DEFAULT 'SEARCHING',
  min_compatibility INTEGER NOT NULL DEFAULT 75,
  entered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game VARCHAR(30) NOT NULL DEFAULT 'VALORANT',
  result VARCHAR(16) NOT NULL,
  score VARCHAR(20) NOT NULL,
  agent VARCHAR(40) NOT NULL,
  rr_delta INTEGER NOT NULL DEFAULT 0,
  played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  teammates_json TEXT NOT NULL DEFAULT '[]',
  status VARCHAR(20) DEFAULT 'ENCERRADA',
  ended_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags_json TEXT NOT NULL DEFAULT '[]',
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (match_id, reviewer_id, target_user_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
  assigned_moderator VARCHAR(80) NOT NULL DEFAULT 'Moderação Tryhard Hub',
  deadline_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL,
  message TEXT NOT NULL,
  related_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_feedback (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
