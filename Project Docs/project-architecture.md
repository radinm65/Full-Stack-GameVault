# 🏗️ GameVault — Architecture & Technology

> **Document:** `project-architecture.md`
> **Version:** 2.2 · **Updated:** 2026-12-16
> **Purpose:** The "how" — why each technology exists, where it is used, how data, auth, API, storage, and deployment are organized, and the engineering rules the project follows.

**Related docs:** [PRD](./Game-Vault-PRD.md) · [Figma Todos](./Figma-Todos.md) · [Features](./project-features.md)

> 📌 Source of truth: PRD owns product scope and roadmap; this document owns technical decisions; Features owns feature behavior; Figma Todos owns visual/design requirements. If a conflict appears, update the responsible source document rather than keeping contradictory copies.

---

## 📑 Table of Contents

1. [Technology usage](#-1-technology-usage)
2. [Data stores](#-2-data-stores)
3. [Caching](#-3-caching)
4. [Authentication](#-4-authentication)
5. [Authorization](#-5-authorization)
6. [API architecture](#-6-api-architecture)
7. [Error handling](#-7-error-handling)
8. [Security](#-8-security)
9. [Frontend structure and rules](#-9-frontend-structure-and-rules)
10. [Environment variables](#-10-environment-variables)
11. [Deployment architecture](#-11-deployment-architecture)
12. [Scope and philosophy](#-12-scope-and-philosophy)

---

## 🧱 1. Technology usage

### 🖥️ Frontend

| Technology | Used for | Notes |
|---|---|---|
| **React** | UI, components, pages, forms, client-side architecture | |
| **TypeScript** | Everywhere: frontend, backend, API models, props, Redux state, RTK Query, DB types | No JavaScript-only source files in the main app |
| **Vite** | Dev server and build | |
| **React Router** | Routing, dynamic routes, nested layouts (public layout, app shell), protected routes | |
| **Redux Toolkit** | Shared client state: UI state, notifications, chat client state | Not everything belongs in Redux; keep local state local |
| **RTK Query** | Server state: fetching, caching, loading/error state, refetching, invalidation | Sits on top of Axios |
| **Axios** | HTTP transport: base URL, credentials, headers, error handling | One centralized instance |
| **React Hook Form** | Complex forms: login, register, review, collection, profile, password reset, messages | |
| **Yup** | Frontend validation schemas | The backend must still validate independently |
| **CSS Modules** | Primary styling: component-scoped styles, full design control, clean JSX | Tailwind intentionally **not** used; one `.module.css` per component |
| **React.lazy + Suspense** | Route-level code splitting | |
| **Sileo** | The single toast/notification UI system for all user-facing success, error, warning, info, and achievement messages. Do not add Sonner alongside it. |
| **socket.io-client** | One shared, authenticated realtime connection for chat, presence, and notifications | Wrapped in a shared service exposed through React Context or a custom hook; advanced release |
| **IntersectionObserver** | Infinite scrolling (Explore and Community feed) | Avoids polling scroll position; backed by pagination/cursor requests |
| **Debounce** | Explore title search and Community username search | One request after typing pauses, not one per keystroke |
| **Service Worker / PWA** | Offline support, app-shell caching, installable app, background sync | Advanced release |
| **IndexedDB** | Offline structured data, review drafts, pending actions | Advanced release |
| **localStorage** | Small preferences — primarily `theme` | **Never** for auth tokens |

**RTK Query API slices:** `authApi` · `gamesApi` · `libraryApi` (Library + Wishlist) · `collectionsApi` · `usersApi` (profile, follows) · `communityApi` (feed) · `notificationsApi` · `messagesApi` · `reviewsApi`

### ⚙️ Backend

| Technology | Used for |
|---|---|
| **Node.js + Express** | REST API, routes, middleware, authentication, authorization, validation, error handling, business logic, DB communication |
| **Socket.IO** | Real-time chat, online/offline presence, and real-time notifications over **one authenticated connection** |

**REST vs Socket.IO** — REST handles persistent data operations; Socket.IO handles real-time events. Socket.IO must **not** replace REST.

#### Shared Socket.IO connection

- **One** authenticated connection per client serves chat, presence, and notifications — never a separate connection just for presence.
- The server authenticates the socket from the session and **derives presence from authenticated connections and lifecycle events**, never from a client claim.
- **Multi-tab/device safe:** keep a per-user count (or set) of active sockets; a user goes offline only when the last one disconnects. Allow for delay after abrupt network/browser failure (heartbeat/timeout).
- Conversation membership is verified server-side on every join/send; never trust a client-supplied conversation ID.
- An **in-memory presence registry** is enough for a single server. A Redis/shared adapter is a later option for multi-instance deployment, not an initial requirement.

---

## 🗄️ 2. Data stores

| Store | Role | Used for |
|---|---|---|
| 🐘 **PostgreSQL (Neon)** | Primary relational database, hosted on [Neon](https://neon.tech) | Users, sessions, games, user-library/wishlist relations, collections, follows, reviews and aggregate game ratings, notifications, game sessions, achievements/unlocks, conversation metadata and participants |
| 🍃 **MongoDB Atlas** | Secondary document database for persistent chat messages | Message documents only. Use the Atlas Free (M0) cluster during development; observe its storage/throughput limits before production. No custom indexes are planned initially. |
| ⚡ **Redis** | Support layer, never primary — planned for the advanced/later phase | Caching, rate limiting, temporary data, and Socket.IO adapter only if multi-instance deployment requires it |
| 🌐 **IndexedDB** | Browser-side storage | Offline data, cached structured data, offline review drafts, pending sync actions |
| 🖼️ **Neon Object Storage** | S3-compatible object storage | Game covers/screenshots and user-uploaded images; PostgreSQL stores object keys/prefixes, never image binaries |

```
User
 ├── Library / Wishlist ├── Collections ├── Reviews
 ├── Followers           ├── Notifications
 └── Conversations (PostgreSQL metadata) → Messages (MongoDB documents)
```

### 🐘 Neon (PostgreSQL) setup notes

- **Connection string** lives in `DATABASE_URL` (server-side env only, never committed or exposed to the frontend). Neon requires SSL (`sslmode=require`).
- **Two connection types:** use the *pooled* connection string for the running API, and the *direct* (unpooled) one for migrations.
- **Environments:** use separate Neon branches (or projects) for development and production, so local work never touches production data.
- **Cold starts:** idle Neon compute can auto-suspend, so the first query after a pause may be slower. Account for it in health checks and the DB client's connection timeout.
- It is standard PostgreSQL — nothing in the schema or queries is Neon-specific, so the choice of driver/ORM and migration tool stays open.

### 🍃 MongoDB message storage

- PostgreSQL owns `conversations` and `conversation_members`; every conversation is a private one-to-one conversation with exactly two distinct users. The backend verifies membership before every read, send, or socket join.
- MongoDB stores the durable message history. Each message document has one `conversationId`, one `senderId`, `content`, `createdAt`, and `isRead` (boolean, default `false`). The sender must be one of that conversation's two PostgreSQL members. When the recipient reads the message, the backend sets `isRead = true`; the sender UI displays a double-check indicator.
- Example document:

```json
{
  "_id": "ObjectId",
  "conversationId": "conversation-uuid",
  "senderId": "user-uuid",
  "content": "Hello!",
  "createdAt": "2026-12-16T10:00:00.000Z",
  "isRead": false
}
```

- Do not create a unique index on `(conversationId, senderId)`: each participant can send many messages. `isRead` starts as `false`; the backend changes it to `true` when the recipient reads the message, and the sender sees a double-check indicator. No custom MongoDB indexes are planned initially; MongoDB's built-in `_id` index remains. Add query indexes only if measured query performance later requires them.
- MongoDB is hosted separately from Neon. The initial development option is MongoDB Atlas Free (M0), whose current published limits include 512 MB storage and 100 read/write operations per second. Reassess the tier before production or if limits are approached.
- Redis is not required for durable message storage and is not part of the initial setup.

### 🎮 Game catalog and images

- **Ownership:** game records are curated and added to the project's own PostgreSQL database by the project owner. The app does **not** fetch its catalog from external game-data providers, and regular users cannot create or add game records.
- **Serving:** the custom Game Vault API serves game records from this database.
- **Content images:** game covers, screenshots, user avatars, and profile covers are stored in **Neon Object Storage** (S3-compatible). Collections do not have cover images in the current data model; review images are out of MVP scope.
- **Database reference:** PostgreSQL stores object keys/prefixes, never binary image data. The API returns the appropriate public URL or a time-limited URL according to bucket access policy.
- **Game image organization:** each game has one `storage_path` prefix. Vertical/horizontal cover keys and screenshot objects are derived beneath that prefix; screenshots are listed by prefix. The final stable prefix/key naming convention is fixed during storage implementation.
- **Static UI assets:** the frontend `public` directory is reserved for app-owned assets such as logos, icons, decorative backgrounds, and other small interface artwork. It is not the storage location for the game catalogue or user content.
- **Image handling:** prefer WebP or AVIF where appropriate, use consistent object-key naming, validate uploads on the backend, and lazy-load images where appropriate.
- **Catalogue fields that drive Explore:** title, release year, one primary genre, publisher, user-review average rating, and a single integer **estimated playtime in hours**. Games are PC-only in the MVP; there is no platform table/field and no separate developer field. Only filters and sorts backed by stored fields are exposed. Estimated playtime is descriptive and is never an achievement threshold or completion signal.

```json
{ "title": "Cyberpunk 2077", "coverImage": "https://images.example.com/games/cyberpunk-2077.webp" }
```

> The snippet illustrates an image URL only; the database stores object keys/prefixes. User uploads use the same Neon Object Storage service: see [Features → Image upload](./project-features.md#7-image-upload).


### Confirmed relational data model (MVP)

| Table | Responsibility and confirmed rules |
|---|---|
| `users` | `id`, `username`, `email`, `password_hash`, `display_name`, `bio`, `avatar_key`, `cover_key`. No role or user-level created/updated timestamps. |
| `sessions` | Server-side cookie sessions; store only a token hash, user, expiry, creation time, and optional revocation time. |
| `games` | `id`, `title`, `description`, `release_year`, `publisher`, one `genre` enum (`Action`, `RPG`, `Adventure`, `Shooter`, `Strategy`, `Racing`), aggregate `rating`, `rating_count`, `estimated_playtime` (hours), `storage_path`. No slug, release date, developer, platform, or global play status. |
| `user_games` | One row per user/game; `is_wishlisted`, nullable per-user library `status` enum (`playing`, `saved`, `completed`), and nullable `last_played TIMESTAMPTZ`. Wishlist-only rows have `status = NULL`; library entries have a status. Composite primary key; no added-at timestamp. Backend updates `last_played` when a game session is registered. |
| `collections` | `id`, `user_id`, `name`, `description`, `last_updated`. All collections are private; no cover, visibility, created_at, or updated_at. |
| `collection_games` | Composite key `(collection_id, game_id)` only; no `added_at` or display order. Adding/removing a game updates the collection's `last_updated`. |
| `follows` | Directed follower/following relationship; no self-follow or duplicate pair. |
| `game_sessions` | `id`, `user_id`, `game_id`, `duration_minutes`. The frontend measures elapsed time; backend validates the submitted duration. No `created_at`. |
| `achievements` | `id`, `game_id`, `name`, `description`, `category`, `requirement_value`. No icon key or created timestamp; icons are static UI assets. |
| `user_achievements` | Per-user progress and unlock state: `user_id`, `achievement_id`, `progress_value`, nullable `unlocked_at`. Backend derives progress from stored game sessions. |
| `reviews` | `id`, `user_id`, `game_id`, `rating`, `content`, `created_at`. Game rating is the average of review ratings. No title, images, helpful/report tables, or updated_at. Enforce one review per user/game with `UNIQUE (user_id, game_id)`. |
| `notifications` | `id`, recipient `user_id`, nullable `actor_id`, `type` enum, `is_read`, `created_at`. No message/text or reference ID; the frontend renders generic content from `type` and may display the actor's name. Navigation is type-based, not a deep link to a specific content item. |
| `conversations` + `conversation_members` | PostgreSQL stores conversation metadata and exactly two distinct participants. Membership is checked server-side. Message documents live in MongoDB and include `isRead` for read receipts. |

**Important boundaries:** user-specific play status belongs in `user_games`, not `games`; game `rating`/`rating_count` are aggregates of `reviews`; community activity is derived from reviews and achievement unlocks (no generic posts/activity table); notifications contain a type, not a prewritten message; chat messages are not stored in PostgreSQL.


---

## ⚡ 3. Caching

> Caching must have a **clear purpose** and must **never** compromise authorization or expose one user's data to another.

| Layer | Tool | Responsible for |
|---|---|---|
| **Client** | RTK Query | Game details/lists, reviews, Library, profile data — loading/error states, request caching, refetching, tag invalidation |
| **Server** | Redis *(planned for the advanced phase; not mandatory initially)* | Only where it has a real, measured benefit: popular/trending games, frequently requested game details, expensive read-heavy responses. User-specific data only with care |

---

## 🔐 4. Authentication

```mermaid
flowchart LR
    R[React] --> L[Login] --> E[Express API] --> A[Authentication] --> C[HttpOnly Secure Cookie]
```

- Use **secure cookie-based sessions** — never a casual mix of session cookies, access tokens, and refresh tokens.
- **Session lifetime: 3 days.** The session ID is stored in a cookie; session details and validation are handled on the server side.
- The session identifier is **never** stored in `localStorage`; protected requests use the authentication cookie.
- Cookie attributes: `HttpOnly`, `Secure` in production, appropriate `SameSite` — final settings are chosen during authentication implementation. CORS and credential handling must match the deployment.
- **The server validates the session** — frontend state alone never proves a user is authenticated.
- Passwords are always hashed. Responsibilities: register · login · logout · current user · password reset · authorization. OAuth is optional/later.

---

## 🛡️ 5. Authorization

Backend authorization must **verify ownership**. A user can only edit/delete **their own** review, collection, library entries, and profile.

> 🛑 A user must not be able to modify another user's resources simply by changing an ID in the request.

---

## 🔌 6. API architecture

Resource-oriented REST using `GET` · `POST` · `PATCH` · `DELETE`. Use plural resource nouns in paths (for example, `/api/games`, `/api/users`), avoid action verbs in resource URLs where an HTTP method expresses the operation, and use path parameters for resource identifiers (for example, `/api/games/:gameId`). Define request/response contracts **before** connecting the UI. Detailed endpoint contracts are finalized in each feature phase.

### Endpoint reference

> The endpoints below are a **provisional overview**. Detailed endpoints and contracts (and the database schemas behind them) are designed in each domain's own phase, not finalized in Phase 0.

| Domain (phase) | Endpoints |
|---|---|
| **Auth** (3) | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` *(+ recovery endpoints if included)* |
| **Dashboard** (4) | `GET /api/dashboard` |
| **Games** (5) — *read-only for users; records are curated by the owner. `GET /api/games` supports title search, one genre, release-year range, publisher (if exposed), rating range, estimated-playtime range, sort by name/rating/estimated playtime (asc/desc), and controlled pagination or cursor fetching* | `GET /api/games` · `GET /api/games/:gameId` |
| **Library** (5) | `GET /api/library` · `POST /api/library` · `PATCH /api/library/:entryId` · `DELETE /api/library/:entryId` |
| **Wishlist** (5) | `GET /api/wishlist` · `POST /api/wishlist` · `DELETE /api/wishlist/:entryId` |
| **Collections** (6) | `GET /api/collections` · `POST /api/collections` · `GET/PATCH/DELETE /api/collections/:collectionId` · `POST /api/collections/:collectionId/games` · `DELETE /api/collections/:collectionId/games/:gameId` |
| **Profile** (7) | `GET /api/users/:username` · `PATCH /api/users/me` · `GET/PATCH /api/users/me/settings` |
| **Social** (8) — *the feed is open-world (publicly readable); `filter` selects All / Following / Reviews / Achievement Unlocks and Following requires auth; cursor-based pagination for infinite scroll; username search is its own endpoint (defined in this phase)* | `POST/DELETE /api/users/:userId/follow` · `GET /api/users/:userId/followers` · `GET /api/users/:userId/following` · `GET /api/users?search=` · `GET /api/community/feed` |
| **Notifications** (9) — *feeds the Notifications page and the header bell's unread indicator* | `GET /api/notifications` · `PATCH /api/notifications/:notificationId/read` · `POST /api/notifications/read-all` |
| **Reviews** (10) | `GET/POST /api/games/:gameId/reviews` · `PATCH/DELETE /api/reviews/:reviewId` |
| **Messaging** (11) | `GET/POST /api/conversations` · `GET/POST /api/conversations/:conversationId/messages` + Socket.IO |
| **Sessions and achievements** (12) — *the backend validates conditions and persists unlocks; duplicate unlocks prevented per user/game/achievement* | `POST /api/games/:gameId/sessions` (start) · `PATCH /api/sessions/:sessionId` (exit / progress) · `GET /api/games/:gameId/achievements` · `GET /api/users/:userId/achievements` |

> Favorites *(optional)* get their own endpoints only if implemented.

### Backend layering

> Business logic must **not** live directly in route handlers. The exact architecture can be finalized before implementation.

```mermaid
flowchart TD
    A[routes] --> B[controllers] --> C[services] --> D[repositories / database]
```

### Feature sequence

For every backend feature: user story → data models → request/response contracts → validation and permissions → service + DB operations → controller/route → middleware → consistent errors → test success and failure → integrate frontend → test the full flow → document the endpoint.

### Design rules

- Consistent resource naming; correct HTTP methods and status codes.
- Validate every request on the backend.
- **Never trust user IDs or ownership information from the client.**
- Return only fields the caller may access.
- Paginate potentially large collections.
- Keep database logic out of UI components and reusable business logic out of route handlers.
- Document any external API dependency. The game catalog has none — it is served from the project's own database.

---

## 🚨 7. Error handling

One consistent error format on the backend; meaningful UI states on the frontend — never raw errors or stack traces. The `success`, `message`, and `code` fields are required for an error response; `errors` is an object or `null`.

| Code | Meaning |
|---|---|
| `400` | Bad Request |
| `401` | Unauthorized |
| `403` | Forbidden |
| `404` | Not Found |
| `409` | Conflict |
| `429` | Too Many Requests |
| `500` | Internal Server Error |

**Standard error response:**

```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": {
    "email": "Invalid email address"
  }
}
```

- `errors` is `null` when field-level details do not apply.
- HTTP status codes remain independent of the application error `code` (for example: 400, 401, 403, 404, 409, 429, 500).
- Never expose stack traces, SQL details, secrets, or internal server information to the client.

**Frontend UI states:** error message · retry · empty · loading · skeleton · offline indicator. Display user-facing messages through Sileo.

---

## 🔒 8. Security

- [ ] Password hashing
- [ ] HttpOnly cookies (Secure in production) and SameSite configuration
- [ ] CORS configuration
- [ ] CSRF considerations for cookie-based auth
- [ ] Input validation and safe output handling
- [ ] Authorization checks on every private resource
- [ ] Rate limiting on sensitive endpoints
- [ ] File upload validation — size limits and allowed MIME types
- [ ] Environment variables (including the Neon `DATABASE_URL`); **no secrets in source control**

---

## 🧩 9. Frontend structure and rules

### Folder structure

Domain-specific components live in their feature folder; only reusable visuals live in `components/`.

```
src/
├── app/
│   ├── router/
│   └── store/
├── components/
│   ├── common/        Button · Input · Modal · Dropdown · Avatar · Badge · Toast · Skeleton · EmptyState · ErrorState
│   └── layout/        PublicLayout (public header, footer) · AppShell (side nav, bottom nav, header)
├── features/          domain UI, logic, and RTK Query slices
│   ├── auth/
│   ├── dashboard/
│   ├── games/         GameCard · GameGrid · GameHero · ExploreFilters (RangePopover, GenreChips) · SortControl · ScreenshotGallery
│   ├── library/       Library tab and Wishlist modal
│   ├── collections/   CollectionCard · CollectionForm
│   ├── community/     ActivityItem/List · FeedFilters · UsernameSearch
│   ├── messages/      ConversationList/Item · ChatWindow · MessageBubble · MessageInput
│   ├── notifications/ NotificationBell (unread indicator, in AppShell header) · NotificationList · NotificationItem
│   ├── profile/       ProfileHeader · ProfileStats · ProfileTabs
│   ├── reviews/       ReviewCard · ReviewList · ReviewForm
│   ├── sessions/      GameSessionControl (Start/Exit Game, timer)
│   └── achievements/  AchievementCard · AchievementToast
├── pages/             public/ (Home, Features, About, Terms) · auth/ · app pages
├── services/          Axios instance · socket (shared Socket.IO client)
├── hooks/
├── styles/
├── types/
└── utils/
```

> 🃏 `GameCard` and `GameGrid` are reused in Games, Dashboard, Related Games, Wishlist, and Collection Details — build them first and keep them generic.

### Page composition

| Page | Key components |
|---|---|
| **Public Home** | Navbar (links to the public sibling pages, Login / Register) · Hero (featured game, content, actions) · featured games · benefits · community preview · final CTA · Footer |
| **Public sibling pages** (Features, About, Terms) | Same PublicLayout (Navbar + Footer) · page header · content sections · CTA to Register |
| **Dashboard** | WelcomeHeader · FeaturedBanner · MetricRow · PlayingGames · SavedGames · WishlistPreview · RecentAchievements · ActivityPreview (game sections reuse `GameGrid`/`GameCard`, each with a ghost "See All") |
| **Games hub** | PageHeader (with WishlistButton) · tabs (Explore, then Library) |
| **Explore** | TitleSearch · single-select GenreControl · RangePopover (release year, rating, estimated playtime) · SortControl (name, rating, estimated playtime) · ResultCount · ActiveFilterChips · GameGrid · LoadingSkeleton · InfiniteScrollTrigger · MobileFilterDrawer |
| **Library** | LibraryHeader (count) · LibrarySearch · StatusFilter (Playing, Saved, Completed) · SortControl · GameGrid of LibraryGameCards · SignInPrompt (guests) |
| **Wishlist** *(modal on the Games page)* | WishlistButton (count badge) · WishlistModal (list, RemoveAction, MoveToLibrary, empty state) |
| **Game Details** | GameHero (background, cover, info, actions incl. Start/Exit Game) · Description · ScreenshotGallery · Metadata · Achievements (playtime / completion / optional) · Reviews (summary, form, list) · RelatedGames |
| **Community** | UsernameSearch · FeedFilters (All, Following, Reviews, Achievement Unlocks) · ActivityList (review and achievement-unlock cards) · InfiniteScrollTrigger |
| **Notifications** *(page)* | NotificationList · NotificationItem · MarkAllRead · empty/loading/error states (the header NotificationBell shows the unread indicator) |
| **Messages** | ConversationList · ChatWindow (header, MessageList, MessageInput) · PresenceIndicator · ConnectionStatus |
| **My Collections** | CreateCollectionButton · CollectionGrid |
| **Collection Details** | CollectionHeader (title, description, actions) · CollectionInfo (game count, last updated) · GameGrid |
| **Profile** *(own and other users')* | ProfileHeader (cover, avatar, name, bio, Follow / Message, counts) · ProfileStats · ProfileTabs (Overview, Library, Reviews, Activity; Collections only on the owner's own profile) · EditProfileModal (owner) · FollowListModal |
| **Settings** | Profile & Account · Privacy · Appearance (ThemeSelector) — only these three |
| **Auth** | LoginForm · RegisterForm · ForgotPasswordForm · ResetPasswordForm · OAuthButtons *(if enabled)* |

### Component responsibilities

| Layer | Responsibility |
|---|---|
| Pages | Compose feature components |
| Feature components | Domain-specific UI |
| Shared components | Reusable visual behavior |
| API modules | Centralize server communication |
| RTK Query | Server-state fetching and caching |
| Redux slices | Client state that genuinely needs sharing |
| Local state | Local interactions |
| Custom hooks / utils | Reusable behavior / pure operations |

### State management rules

- **RTK Query** for server data (games, Library, Collections, notifications).
- **Redux slices** for shared client state when appropriate; **local state** for isolated UI.
- **Context** only when it suits the specific shared concern — the shared Socket.IO client is a good fit (Context or a custom hook). Don't put all state into Context or Redux.
- **Infinite-scroll lists** (Explore, Community): reset loaded results whenever the query, filters, or sort change; keep search, filters, and sort as combined state rather than overwriting one another.
- Never duplicate server data across RTK Query and hand-maintained slices without a specific reason.

### Form and validation rules

- **Frontend:** React Hook Form for form state/submission and Yup for validation schemas.
- **Backend:** validate incoming data with straightforward, explicit TypeScript checks in the relevant request/service flow. Do not add a separate backend validation library for now.
- The backend validates every incoming request independently; frontend validation is for user experience and never replaces server validation.
- Authorization and ownership checks are separate from input validation and must always run on the backend.
- Show field-level errors and handle server-side validation errors. Block resubmission while a request is in progress; use Sileo for user-facing success/failure feedback.

---

## 🔐 10. Environment variables

- Add an environment variable only when a feature or deployment requirement needs it; do not create a speculative list of unused variables.
- Backend secrets and credentials stay on the backend/server. Never expose secrets through frontend variables or client bundles.
- Vite variables prefixed with `VITE_` are public and must contain only values safe to expose (for example, the public API base URL).
- `.env` files containing real values must be excluded from Git. Keep a `.env.example` with variable names and safe placeholders, never real secrets.
- Keep development and production configuration separate. Production secrets are configured on the VPS/deployment environment, not committed to the repository.
- Expected variables when the corresponding feature is implemented may include `DATABASE_URL`, `CLIENT_URL`, `PORT`, `SESSION_SECRET`, Neon Object Storage S3 endpoint/region/bucket/credentials, MongoDB connection URI, and `VITE_API_URL`. Add only the ones actually required and document each when introduced.

## 🚀 11. Deployment architecture

- **Infrastructure direction:** one ArvanCloud VPS is intended to host GameVault and other projects. The VPS is a shared host, not a separate VPS per project.
- **Project layout:** GameVault frontend and backend live together in one project directory and are deployed on the same VPS; they are not deployed to separate hosting providers.
- **Containers:** use Docker (with Docker Compose where appropriate) to run the GameVault frontend and backend as separate services/containers within the same project. This does not make them separate projects or separate servers.
- **Reverse proxy:** use Nginx as the public entry point and reverse proxy. It routes the site traffic to the frontend service and API traffic (for example `/api`) to the backend service, and handles domain/HTTPS configuration.
- **External managed services:** Neon PostgreSQL and Neon Object Storage, plus MongoDB Atlas for message documents, remain external managed services; none is hosted inside the GameVault application containers.
- **PM2:** do not run PM2 inside the Docker-managed GameVault services by default. PM2 may be used for other projects on the shared VPS when their deployment approach calls for it.
- Exact VPS sizing, Docker Compose files, Nginx configuration, domains, TLS/SSL, backups, monitoring, and production hardening are implemented in Phase 15, not prematurely in Phase 0.

## 🧭 12. Scope and philosophy

**Deployment learning and implementation:** Docker and Nginx are part of the planned deployment work in PRD Phase 15. CI/CD can be added when it provides practical value; it is not required to make the first deployment.

| Principle | Meaning |
|---|---|
| **Quality over quantity** | Not every possible feature needs to be implemented |
| **Real technical reasons** | A technology is introduced because the project needs it |
| **Strong UI** | A polished, custom visual identity |
| **Maintainability** | Components, services, state, API, and DB logic have clear responsibilities |
| **Learning** | New technologies are learned when a real requirement introduces them |
| **Resume value** | Shows the developer can combine frontend, backend, databases, authentication, state management, caching, real-time communication, offline web, UI/UX, and TypeScript — without becoming a huge production platform |
