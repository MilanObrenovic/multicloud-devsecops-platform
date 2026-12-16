CREATE TABLE notes (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  title      text        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  content    text        NOT NULL DEFAULT '' CHECK (char_length(content) <= 100000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Supports keyset pagination ordered by newest first.
CREATE INDEX notes_created_at_id_idx ON notes (created_at DESC, id DESC);
