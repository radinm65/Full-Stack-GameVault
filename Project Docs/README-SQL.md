# GameVault — Neon PostgreSQL schema

This package contains the updated GameVault project documents and the initial PostgreSQL schema for Neon.

## Files

- `gamevault_schema.sql` — PostgreSQL enum types, tables, foreign keys, constraints, indexes, and database triggers.
- `Game-Vault-PRD.md` — product scope and phase roadmap.
- `project-architecture.md` — technical decisions and confirmed data model.
- `project-features.md` — feature behavior.
- `Figma-Todos.md` — visual/design checklist updated to match the current decisions.
- `GameVault-Hooks-Guide-updated.docx` — unchanged original reference document.

## Before running the SQL

1. Open the correct **development** Neon project/database.
2. Open Neon SQL Editor.
3. Confirm this is a new/empty database, or review the script carefully against existing objects.
4. Run `gamevault_schema.sql` once as a whole. It uses a transaction and creates enum types, tables, indexes, and triggers. Do not run it a second time unchanged; the enum types and objects already exist after a successful run.
5. Keep the production database separate. Apply schema changes through migrations when the project starts using a migration workflow.

## Important modeling notes

- `game_genre` is restricted to exactly six values: `Action`, `RPG`, `Adventure`, `Shooter`, `Strategy`, and `Racing`.
- `user_games.last_played` stores the last-played timestamp per user/game; update it in the same transaction when registering a game session.
- `user_games.status` is nullable. `NULL` means the game is wishlist-only; a non-null status (`playing`, `saved`, `completed`) means it is in the Library. `is_wishlisted` is independent, so a game can be in both.
- `game_sessions` stores the final `duration_minutes` only; it has no `created_at` field. The backend must validate the duration and calculate achievement progress from persisted sessions.
- `games.rating` and `games.rating_count` are maintained by a PostgreSQL trigger from the `reviews` table.
- Collections are private. `collections` has only `id`, `user_id`, `name`, `description`, `last_updated`; the `last_updated` trigger runs when collection games are added/removed.
- `notifications` has no `message` or `reference_id`. The frontend maps the `type` enum to generic display text and type-level navigation; the notification record cannot deep-link to a specific game/review/message.
- Chat conversation metadata and the two participants are stored in PostgreSQL. Chat message documents are stored in MongoDB; there is intentionally no PostgreSQL `messages` table.
- The SQL trigger prevents a conversation from getting more than two members. The backend must create both distinct members in one transaction before exposing the conversation and must verify membership on every operation.
- MongoDB message documents include `isRead` (boolean, default `false`). Set it to `true` when the recipient reads the message; the sender UI then displays a double check.
- MongoDB custom indexes are intentionally omitted. MongoDB's built-in `_id` index is retained. Do not create a unique `(conversationId, senderId)` index.

## Confirmed decisions represented in this package

- **Review uniqueness:** one review per user/game is enforced by `UNIQUE (user_id, game_id)`. A user edits or deletes their existing review rather than creating a second one.
- **Genres:** the enum contains exactly six approved values: `Action`, `RPG`, `Adventure`, `Shooter`, `Strategy`, `Racing`.
- **Message read receipt:** MongoDB message documents have `isRead: false` by default. When the recipient reads a message, the backend sets it to `true`; the sender sees a double-check indicator. This field is in MongoDB, not PostgreSQL.
- **Game image keys:** each game has one `storage_path` prefix. Choose the final stable object-key naming convention when Neon Object Storage is integrated and verify that the Neon project's region supports Object Storage.

## Storage separation

- Neon PostgreSQL: relational application data.
- MongoDB Atlas: persistent chat-message documents.
- Neon Object Storage: game artwork and user profile image files.
- Redis: not required initially; add only for a demonstrated need such as multi-instance Socket.IO coordination or measured caching/rate limiting.
