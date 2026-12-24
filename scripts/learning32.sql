CREATE TABLE IF NOT EXISTS nk_books3.learning (
 actor text NOT NULL, duty text NOT NULL, track smallint NOT NULL CHECK(track BETWEEN 0 AND 2),
 pos smallint NOT NULL DEFAULT 0 CHECK(pos BETWEEN 0 AND 18),
 PRIMARY KEY(actor,duty,track)
);
