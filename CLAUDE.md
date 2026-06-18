# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Early-stage backend for a realtime chat app. The architectural scaffolding (error handling, response helpers, validation, route registration) is in place. The **Authentication feature is implemented** (register / login / JWT-guarded `me` / logout), the **Room module is implemented** (create / list user's rooms / get details / join — all behind `authGuard`), and **real-time messaging via Socket.io is implemented** (JWT-authenticated sockets, `join_room` / `leave_room`, `send_message` → `message_received`, `typing_start` / `typing_stop` → `user_typing` / `user_stopped_typing`, online presence → `user_online` / `user_offline`, read receipts via `mark_read` → `messages_read`, plus REST `GET /messages/:roomId` and `DELETE /messages/:id`). **Direct (1-on-1) messaging** (`POST /rooms/direct`), **image uploads via Cloudinary** (`POST /upload`), and **notifications** (realtime `notification` event + `GET /notifications/unread`) are implemented. The `user` service+routes are still stubbed.

What's wired up now:

- `src/server.ts` connects Mongoose (`config/db.ts`), wraps the Express app in `http.createServer`, attaches Socket.io via `initSocket(httpServer)`, then calls `httpServer.listen` on `envConfig.port`. Express and Socket.io share the same underlying HTTP server.
- `src/app.ts` mounts the root router at `/api/v1` and reads CORS origin from `envConfig.client_origin`.
- `src/config/env-config.ts` loads and Zod-validates env vars (exits on invalid env); `config/db.ts` opens the Mongoose connection.
- The `User` model lives in `src/modules/user/user.model.ts` (single source of truth — auth and the guard both import it; there is intentionally no separate `auth.model.ts`).
- `authGuard` (`src/middleware/auth-guard.middleware.ts`) is active and verifies a Bearer JWT against `envConfig.jwt_secret`, loads the user, and attaches `req.user` (`{ id, email }`).
- `src/types/index.ts` augments `Express.Request` with the optional `user` field.

Still stubbed / to build: `modules/user` service+routes. When implementing these, follow the auth/room/message modules as the reference and reuse the existing helpers rather than recreating the patterns.

The `room` module (`src/modules/room/`) follows that convention: `room.routes.ts` mounts at `/rooms` (registered in `routes-array.ts`) and applies `authGuard()` to the whole router; `room.service.ts` owns all query logic and populates `members` with a fixed safe field set (never `passwordHash`); the creator is always forced into `members` on create; `getRoomById`/`joinRoom` validate the `:id` is a valid ObjectId (400) and enforce membership (403) / existence (404); direct rooms reject `join`.

**Direct (1-on-1) messaging:** the generic `POST /rooms` (`createRoom`) only creates `group` rooms — it rejects `type: "direct"` with 400 and points callers to the dedicated endpoint, because direct rooms have invariants the generic path can't enforce. `POST /rooms/direct` (`createDirectRoom`, body `{ userId }`) is idempotent: it rejects DMs with yourself (400) and unknown users (404), then finds the existing direct room for the exact two-member pair (`members: { $all: [a, b], $size: 2 }`) and returns it, or creates one if none exists — so a pair never accumulates duplicate conversations. Direct rooms still carry the required `name` (a `"<a> & <b>"` label stored for admin/debugging only; clients render the DM title from the other member). DMs surface in `getUserRooms` like any other room. `room.service.isRoomMember(userId, roomId)` is a lightweight `Room.exists` membership check used by the socket and message layers (no population). `room.socket.ts` also handles `typing_start` / `typing_stop`: high-frequency, non-persisted events relayed only when `socket.rooms.has(roomId)` (membership was already verified at `join_room`, so no per-keystroke DB lookup) and broadcast via `socket.to(roomId)` so the typing user is excluded.

The `message` module (`src/modules/message/`) follows the same convention: `message.routes.ts` mounts at `/messages` and is fully behind `authGuard()`; `message.service.ts` owns all query logic, enforces room membership via `roomService.isRoomMember` (403 if not a member), and populates `sender` with the same safe field set; messages store `readBy: [senderId]` on create. `markRoomRead(userId, roomId)` `$addToSet`s the user into `readBy` for every message in the room not already read by them and returns the newly-marked ids; the `mark_read` socket handler broadcasts `messages_read { userId, roomId, messageIds }` to the room only when something changed. `GET /messages/:roomId` uses **cursor-based pagination** (not offset): query params `limit` (default 30, max 100) and optional `before` (a message `_id`) are parsed in the controller with `getMessagesQuerySchema` (not `validateRequest`, which only handles `req.body`). `getRoomMessages` sorts by `_id` descending, fetches `limit + 1` to compute `hasMore`, derives `nextCursor` from the oldest returned message, and reverses the batch to oldest→newest for rendering. The response carries `meta: { limit, hasMore, nextCursor }`; cursor on `_id` (unique + monotonic) avoids the offset-shift and `createdAt`-tie bugs that break scroll-up history.

**Image uploads** (`src/modules/upload/`): `POST /upload` (behind `authGuard()`) accepts `multipart/form-data` with a single `file` field. `src/middleware/upload.middleware.ts` runs multer with **memory storage** (the buffer streams straight to Cloudinary — nothing is written to disk), a 5MB limit, and an image-only MIME filter (`jpeg/png/gif/webp`); it wraps multer so its errors map to 400s instead of the generic 500. `upload.service.ts` pipes the buffer to Cloudinary via `upload_stream` (folder `chat-app`, `resource_type: "image"`) and returns `{ url, publicId, format, bytes, width, height }`, mapping Cloudinary failures to 502. **The upload endpoint is decoupled from messaging**: the client uploads, gets back the `secure_url`, then sends a normal `send_message` with `type: "image"` and that URL as `content` — so the image URL is persisted on the `Message` like any other content. `sendMessageSchema` enforces this with a `.refine` requiring `content` to be an `http(s)` URL when `type === "image"`.

**Notifications** (`src/modules/notification/`): alerts members about activity in rooms they aren't currently viewing, without a separate notifications collection. Two parts: (1) On connect, every socket joins a personal room `user:<id>` (`notificationService.userRoom`, joined in `socket.ts`) for room-agnostic delivery. `notificationService.notifyNewMessage(io, message, senderId)` — called fire-and-forget from the `send_message` handler so a failure never fails the already-sent message — loads the room's members, uses `io.in(roomId).fetchSockets()` to find who's actively viewing, and emits a `notification` to each member's personal room **except the sender and current viewers** (viewers already got `message_received`). (2) `GET /notifications/unread` (`getUnreadSummary`) returns per-room unread counts via a `Message` aggregation matching `readBy: { $ne: userId }` over the user's rooms — the persistent backbone (reuses read-receipt data) that survives reconnects/refreshes. Future notification types (mentions, room invites) could justify a real model; message unread doesn't, since `readBy` already captures it.

**Socket.io layer** (`src/socket/`): `socket.ts` exports `initSocket(httpServer)` (called once from `server.ts`) and `getIO()`. CORS uses `envConfig.client_origin`. An `io.use` middleware authenticates every connection — it reads the JWT from `socket.handshake.auth.token` (or the `authorization` header), verifies it against `envConfig.jwt_secret`, loads the user, and attaches `socket.data.user = { id, email }` (mirroring `authGuard`); auth failures reject the connection via `next(new Error(...))`. On `connection`, `registerPresenceSocket` runs first, then each module's `register*Socket(io, socket)` wires its scoped events.

`presence.socket.ts` is the cross-module online/offline concern. It keeps an in-memory `Map<userId, Set<socketId>>` so multiple tabs/devices per user are handled correctly — it flips `User.isOnline` and broadcasts `user_online` only on a user's first connection, and sets `isOnline: false` + `lastSeen` and broadcasts `user_offline` only when their last socket disconnects (both via `io.emit`, i.e. to everyone). This state is per-process; a multi-instance deployment needs a shared store (Redis adapter). `getOnlineUserIds()` exposes the current snapshot for a future REST endpoint. `socket.types.ts` holds the typed `ClientToServerEvents` / `ServerToClientEvents` / `SocketData` maps and the exported `TypedServer` / `TypedSocket` aliases that module socket files import. Module socket handlers validate payloads with their Zod schema inline (sockets bypass `validateRequest`), reply via an optional ack callback `{ success, message }`, and emit `error_occurred` on failure. `message.socket.ts` fans messages out with `io.to(roomId).emit("message_received", { message })`.

## Commands

Uses **pnpm**.

- `pnpm dev` — run with hot reload via `ts-node-dev` (entry: `src/server.ts`)
- `pnpm build` — compile TypeScript to `dist/` via `tsc`
- `pnpm start` — run compiled output (`node dist/server.js`)

No test runner or linter is configured. Typecheck with `pnpm exec tsc --noEmit`.

## Architecture

Layered Express 5 app following a feature-module convention.

**Request flow:** `app.ts` builds the Express `Application` (json body parsing, CORS limited to `envConfig.client_origin` with credentials), mounts the root router at `/api/v1`, then attaches `notFoundRoute` and `globalErrorHandler` last. `server.ts` connects Mongoose then calls `app.listen`.

**Config:** `src/config/env-config.ts` parses `process.env` through a Zod schema and exports a typed `envConfig` (`port`, `mongodb_uri`, `jwt_secret`, `jwt_expires_in`, `client_origin`, `cloudinary_cloud_name`, `cloudinary_api_key`, `cloudinary_api_secret`); it `process.exit(1)`s on invalid env. The three `CLOUDINARY_*` vars are **required** — `.env` ships with placeholder values so the server still boots; uploads fail (502) until real credentials are set. `src/config/cloudinary.ts` configures the shared Cloudinary v2 client from those vars. Import config from `envConfig` rather than reading `process.env` directly.

**Route registration is data-driven.** Don't wire routers into `app.ts` directly. Instead, add an entry to `src/routes/routes-array.ts`:
```ts
export const routesArray = [
    { path: "/auth", route: authRoutes },
];
```
`src/routes/index.ts` iterates that array and `.use()`s each onto the root router. Adding a feature = add one line to `routes-array.ts`.

**Feature modules** live under `src/modules/<feature>/` with suffix-based filenames. The `auth` module is the reference: `auth.routes.ts` → `auth.controller.ts` → `auth.service.ts`, with `auth.schema.ts` (Zod) and `auth.types.ts` alongside. The Mongoose `User` model lives in `modules/user/user.model.ts` and is imported by auth — keep one model per entity rather than duplicating it per module.

**Error handling contract:**
- Throw `CustomError(statusCode, message)` (`src/lib/CustomError.ts`) for known errors.
- Wrap async route handlers in `asyncHandler` (`src/utils/async-handler.ts`) so rejected promises forward to `next(err)`.
- `globalErrorHandler` (`src/middleware/global-error.middleware.ts` — note the typo'd filename) produces the final JSON. It special-cases `ZodError` (→ 400 with per-field details) and Mongoose duplicate-key errors (`err.code === 11000`). Response shape: `{ success: false, message, errorDetails }`.

**Success responses** go through `sendResponse(res, { statusCode, message, result, meta? })` (`src/utils/send-response.ts`), shape: `{ success: true, message, meta, result }`. Use this rather than calling `res.json` directly.

**Validation:** `validateRequest(zodSchema)` (`src/middleware/validate-request.middleware.ts`) validates `req.body`, replaces it with parsed data, and forwards Zod errors to the error handler. Use it as route middleware before controllers.

**Auth:** `authGuard()` (`src/middleware/auth-guard.middleware.ts`) is active. It reads a JWT from the `authorization` header (accepting a raw token or a `Bearer <token>` form), verifies it with `envConfig.jwt_secret`, loads the user via the `User` model, and attaches `req.user = { id, email }` (typed via the `Express.Request` augmentation in `src/types/index.ts`). It throws `CustomError(401, ...)` for missing / expired / invalid tokens or unknown users. The current `User` model has no `role` field, so the guard takes no arguments — add role handling here if/when roles are introduced.

## Conventions

- TypeScript strict mode, `NodeNext` module resolution, target ES2022 — use ESM-style relative imports without extensions as the existing files do.
- Filenames are kebab-case; middleware/service/model files carry a `.middleware.ts` / `.service.ts` / `.model.ts` suffix.
- Indentation is tabs.
- Stack: Express 5, Mongoose, Zod (v4), `jsonwebtoken`, `bcrypt`, `dotenv`, `socket.io`, `cloudinary`, `multer`.
