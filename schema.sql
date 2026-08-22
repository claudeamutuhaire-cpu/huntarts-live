-- HuntArts schema. Run once against your Cloud SQL database.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',   -- 'student' or 'admin'
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen TIMESTAMPTZ,
  visits INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,          -- e.g. 'phy'
  code TEXT NOT NULL,           -- e.g. 'P510'
  name TEXT NOT NULL,
  type TEXT NOT NULL,           -- 'Principal' or 'Subsidiary'
  topics JSONB NOT NULL DEFAULT '[]',
  tactics JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS feed_posts (
  id SERIAL PRIMARY KEY,
  subject_id TEXT REFERENCES subjects(id),
  type TEXT NOT NULL,           -- 'Text' | 'Note' | 'Video' | 'File'
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  media_url TEXT,
  author TEXT NOT NULL DEFAULT 'HuntArts',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  subject_id TEXT REFERENCES subjects(id),
  title TEXT NOT NULL,
  due_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, user_id)
);

CREATE TABLE IF NOT EXISTS topic_progress (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  subject_id TEXT REFERENCES subjects(id),
  topic_index INTEGER NOT NULL,
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, subject_id, topic_index)
);

CREATE INDEX IF NOT EXISTS idx_feed_subject ON feed_posts(subject_id);
CREATE INDEX IF NOT EXISTS idx_assignments_subject ON assignments(subject_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON topic_progress(user_id);
