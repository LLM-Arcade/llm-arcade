-- The standard kit needs no row. An equipped kit references the same
-- earned medal as the player's card, not a second writable unlock flag.
CREATE TABLE IF NOT EXISTS rail_loadouts (
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL REFERENCES games(id),
  achievement_id TEXT NOT NULL,
  PRIMARY KEY (user_id, game_id),
  FOREIGN KEY (user_id, achievement_id)
    REFERENCES user_achievements(user_id, achievement_id) ON DELETE CASCADE
);
