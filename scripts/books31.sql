ALTER TABLE nk_books3.staff ADD COLUMN IF NOT EXISTS duties text[];
UPDATE nk_books3.staff SET duties=ARRAY[duty] WHERE duties IS NULL;
