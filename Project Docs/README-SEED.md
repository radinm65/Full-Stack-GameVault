# GameVault Seed Data

These sample records are designed for the `gamevault_schema.sql` in the supplied GameVault documentation package (2026-12-16 version).

## Files

- `gamevault_seed.sql`: sample records for PostgreSQL / Neon.
- `gamevault_mongodb_messages.json`: sample message documents for MongoDB.

## Before running

1. Create the PostgreSQL tables by running `gamevault_schema.sql` against a new/empty database.
2. Then run `gamevault_seed.sql`.
3. The seed script uses stable UUIDs and `ON CONFLICT DO NOTHING` so it can be rerun without duplicating the same records.
4. The users' `password_hash` values are deliberately marked `SEED_ONLY_REPLACE_WITH_REAL_PASSWORD_HASH`. They are placeholders, not usable password hashes. Replace them with real hashes produced by the exact password-hashing library/configuration used by the backend before testing login. Do not use these records for production.
5. No `sessions` rows are inserted because session tokens must be generated and hashed by the authentication backend.
6. PostgreSQL `notifications` and MongoDB `messages` are separate. MongoDB messages refer to the PostgreSQL conversation and user UUIDs in this seed package.

## Data consistency notes

- All six `game_genre` enum values are respected: `Action`, `RPG`, `Adventure`, `Shooter`, `Strategy`, `Racing`.
- Every foreign key points to a record inserted in this package.
- Every conversation has exactly two distinct participants.
- Each user has at most one review per game, respecting `uq_reviews_user_game`.
- Game `rating` and `rating_count` are recalculated by the review trigger; the seed does not hardcode those aggregate values.
- `user_games` rows respect `chk_user_games_has_membership`: a row must be wishlisted or have a non-NULL library status.
- `last_played` is populated only for games with a play history in this demo dataset.
- `game_sessions` does not include a timestamp column, matching the approved schema.
- MongoDB documents use `conversationId`, `senderId`, `content`, `createdAt`, and `isRead`. `isRead: true` means the recipient has read the message; the sender UI can render a double check.

## Useful verification queries

```sql
SELECT title, genre, rating, rating_count
FROM games
ORDER BY title;

SELECT u.username, g.title, ug.status, ug.is_wishlisted, ug.last_played
FROM user_games AS ug
JOIN users AS u ON u.id = ug.user_id
JOIN games AS g ON g.id = ug.game_id
ORDER BY u.username, g.title;

SELECT c.id, COUNT(cm.user_id) AS participant_count
FROM conversations AS c
JOIN conversation_members AS cm ON cm.conversation_id = c.id
GROUP BY c.id;

SELECT u.username, g.title, r.rating, r.content
FROM reviews AS r
JOIN users AS u ON u.id = r.user_id
JOIN games AS g ON g.id = r.game_id
ORDER BY r.created_at DESC;
```
