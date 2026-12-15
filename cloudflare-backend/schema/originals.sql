-- Additive content for an existing arcade. Never replace a player upload or
-- reset play counts, publication choices or earned awards on a second run.
-- Run both statements in one D1 batch. A conflicting identity must abort
-- the batch, not silently skip a row. SQLite RAISE is trigger-only, so
-- mismatches deliberately fail the existing NOT NULL constraint on slug.
INSERT INTO games (id, slug, title, era, genre, description, controls, track, status, featured, score_label, score_cap, html_path, art_url, created_at, data_origin) VALUES
  ('original:dead-end-depot', 'dead-end-depot', 'Dead End Depot', 'Original', '3D Zombie shooter', 'Fight endless waves across five rail districts. Earn starting kits, stack perks and choose which boss to face after the Bellkeeper.', 'Drag to fire or use arrows and Space. A/D sidestep, Q switches modes, E pulses. During warnings: hit Bellkeeper three times, dodge Switchjack or hit Stoker with Fan. Pulse counters all three. Tap choices or press 1–4.', 'A', 'published', 1, 'Score', 99999999, NULL, '/assets/games/dead-end-depot.png', '2026-12-14T01:00:00Z', 'new'),
  ('original:cinder-run', 'cinder-run', 'Cinder Run', 'Original', '3D Arcade racing', 'Ride 10 levels across five districts. Collect tickets and 34 airborne seals on the 4,000 m line.', 'A/D or arrows change tracks. Space or up jumps striped hurdles. Choose Local (1) for a shield or Express (2) for double ticket points on a faster route. Touch buttons work too.', 'A', 'published', 1, 'Score', 70000, NULL, '/assets/games/cinder-run.png', '2026-12-14T01:00:00Z', 'new'),
  ('original:canyon-courier', 'canyon-courier', 'Canyon Courier', 'Original', 'Flight', 'Fly 10 mail routes from Mailbox Mesa to Sunset Station. Meet each delivery target before the last green ring.', 'Tap Start or press Space. Tap a lane or use ↑ and ↓. Collect letters and fly through green rings to deliver. Storms cost a heart and your cargo. Recover one heart between flights.', 'A', 'published', 1, 'Score', 70000, NULL, '/assets/games/canyon-courier.png', '2026-12-14T00:00:00Z', 'new'),
  ('original:lantern-grove', 'lantern-grove', 'Lantern Grove', 'Original', 'Puzzle', 'Connect every lantern in 10 moonlit groves. The boards grow from 4×4 to 5×5 after grove five.', 'Tap a tile to rotate it clockwise. Use the arrow keys to move and Space to turn. Light every tile before you run out of turns.', 'A', 'published', 1, 'Score', 10000, NULL, '/assets/games/lantern-grove.png', '2026-12-14T00:00:00Z', 'new'),
  ('original:dead-air', 'dead-air', 'Dead Air', 'Original', '3D Action adventure', 'It is 11:58 PM at Valley 31 and the phones are ringing on their own. Only what is on camera is real. Cut between eight studio cameras to make floors solid, walk through walls and take the station off the air.', 'WASD to move, mouse or arrow keys to look, Space to jump. Aim at a red camera lamp and right-click to cut to it. Left-click fires, E uses, Esc or P pauses. Touch and gamepad work too.', 'B', 'published', 0, 'Dollars raised', 5000, '/games/dead-air.html', '/assets/games/dead-air.png', '2026-12-15T00:00:00Z', 'new')
ON CONFLICT(id) DO UPDATE SET
  slug = CASE WHEN games.track = excluded.track AND games.created_by IS NULL AND games.slug = excluded.slug THEN games.slug END,
  description = excluded.description, controls = excluded.controls,
  score_cap = CASE WHEN (games.id = 'original:cinder-run' AND games.score_cap = 20000)
    OR (games.id = 'original:canyon-courier' AND games.score_cap = 30000)
    THEN excluded.score_cap ELSE games.score_cap END;

INSERT INTO achievements (id, game_id, slug, name, description, hint, xp, sort_order) VALUES
  ('depot-first', 'original:dead-end-depot', 'night-shift', 'Night shift', 'Survive the first wave.', 'Clear the platform.', 25, 1),
  ('depot-hundred', 'original:dead-end-depot', 'century', 'Century', 'Defeat 100 zombies in one run.', 'Save pulses for crowds.', 75, 2),
  ('depot-five', 'original:dead-end-depot', 'last-train', 'Last train', 'Survive five waves.', 'Choose upgrades between waves.', 100, 3),
  ('depot-boss', 'original:dead-end-depot', 'bell-breaker', 'Bell breaker', 'Defeat the Bellkeeper.', 'Watch for the bell in wave three.', 75, 4),
  ('depot-chain', 'original:dead-end-depot', 'twenty-deep', 'Twenty deep', 'Chain twenty defeats without taking damage.', 'Use Fan and save a pulse for a big group.', 100, 5),
  ('cinder-ticket', 'original:cinder-run', 'fare-paid', 'Fare paid', 'Collect ten tickets.', 'Follow the brass tickets.', 25, 1),
  ('cinder-air', 'original:cinder-run', 'air-time', 'Air time', 'Clear five hurdles.', 'Jump the striped barriers.', 50, 2),
  ('cinder-finish', 'original:cinder-run', 'terminus', 'Terminus', 'Finish all 10 levels.', 'Travel 4,000 metres.', 100, 3),
  ('cinder-seals', 'original:cinder-run', 'stamp-book', 'Stamp book', 'Collect five airborne seals in one trip.', 'Jump through the red seal above a hurdle.', 50, 4),
  ('cinder-express', 'original:cinder-run', 'no-brakes', 'No brakes', 'Finish with nine Express legs.', 'Choose Express at every stop.', 125, 5),
  ('courier-first', 'original:canyon-courier', 'first-post', 'First post', 'Deliver at least one letter.', 'Fly through a green post ring with mail.', 25, 1),
  ('courier-full', 'original:canyon-courier', 'full-bag', 'Full bag', 'Deliver six letters at once.', 'Skip a ring and keep collecting.', 50, 2),
  ('courier-clear', 'original:canyon-courier', 'sunset', 'Before sunset', 'Finish all 10 flights.', 'Meet every delivery target and reach Sunset Station.', 100, 3),
  ('grove-first', 'original:lantern-grove', 'first-light', 'First light', 'Light the first grove.', 'Connect every tile to the seed.', 25, 1),
  ('grove-clean', 'original:lantern-grove', 'light-touch', 'Light touch', 'Finish a grove in the minimum planned turns.', 'Plan the route before turning.', 50, 2),
  ('grove-clear', 'original:lantern-grove', 'dawn', 'Dawn', 'Light all 10 groves.', 'Complete the last grove.', 100, 3),
  ('air-finish', 'original:dead-air', 'first-sign-off', 'Sign-off', 'End the broadcast and leave the station.', 'Reach Master Control and hold the mark.', 100, 1),
  ('air-clean', 'original:dead-air', 'clean-signal', 'Clean signal', 'Finish without falling.', 'Check which camera is live before you step.', 100, 2),
  ('air-fast', 'original:dead-air', 'prime-time', 'Prime time', 'Finish in under four minutes.', 'Cut ahead of where you are going.', 125, 3)
ON CONFLICT(id) DO UPDATE SET
  slug = CASE WHEN achievements.game_id = excluded.game_id AND achievements.slug = excluded.slug THEN achievements.slug END,
  description = excluded.description, hint = excluded.hint;
