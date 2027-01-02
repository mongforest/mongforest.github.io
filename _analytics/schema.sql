-- The table stores daily counters only. No event log or per-visitor key.
CREATE TABLE IF NOT EXISTS daily (
  day TEXT NOT NULL,
  action TEXT NOT NULL,
  source TEXT NOT NULL,
  screen TEXT NOT NULL,
  lang TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  firsts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, action, source, screen, lang)
) WITHOUT ROWID;
