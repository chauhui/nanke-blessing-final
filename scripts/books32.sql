ALTER TABLE nk_books3.copies ADD COLUMN IF NOT EXISTS object_path text;
ALTER TABLE nk_books3.copies ADD COLUMN IF NOT EXISTS checked_at timestamptz;
