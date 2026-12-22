# sawaflix-app — Notes for Claude Code

This file documents behavior that isn't obvious from reading the code alone.
Read the workspace-root `CLAUDE.md` first for cross-repo rules; this file is
scoped to `sawaflix-app` specifics, verified against the running app.

## Notification architecture (verified end-to-end)

Two independent channels, per the workspace notification rules:

- **In-app**: Supabase `notifications` table + Realtime. Always works
  regardless of push opt-in. Fetched by `hooks/useNotifications.ts`.
- **Push**: Neon `PushSubscription` table (Prisma) + VAPID Web Push, sent by
  `services/pushNotificationService.ts`. Only this app holds the VAPID
  private key and the Neon `PushSubscription` table — every other service
  that needs to deliver push asks this app to do it, via a secret-protected
  webhook (see below). Never duplicate the VAPID key or that table elsewhere.

### Event sources and how each one notifies

| Source | Where | In-app | Push |
|---|---|---|---|
| New video/reel published (admin upload or worker pipeline) | `app/api/webhooks/admin-video/route.ts` | `notificationService.broadcastNotification` (one row per user, deduped by `eventId`) | Internal to `broadcastNotification` via `sendWebPushToSubscribers` (all subscribers) |
| New story/blog published (Sanity) | `app/api/webhooks/sanity/route.ts` | same `broadcastNotification`, `eventId = story-published:<sanity _id>` | same, internal to `broadcastNotification` |
| Video/reel/movie like, comment, reply, comment-like | `sawaflix-backend` `videoInteraction.controller.ts` → `NotificationService` (`notifyOwner`/`notifyCommentReply`/`notifyCommentLike`) | Direct Supabase insert from the backend | Backend calls this app's `app/api/webhooks/push-notify/route.ts` *after* the in-app row is confirmed written |
| Story comment reply / comment like (blog) | `app/api/stories/[id]/comments/route.ts`, `.../[commentId]/like/route.ts` | `notificationService.createNotification` | Internal to `createNotification` via `sendWebPushToSubscribers(payload, userId)` |
| Story like, top-level story comment | `app/api/stories/[id]/like/route.ts`, `.../comments/route.ts` | **None currently** | **None currently** |

The last row is a known, intentional-ish gap: Sanity stories don't carry a
resolvable platform `userId` for "the author" (most are "SawaFlix
Editorial", not an individual creator account), so there's no one to notify
on a bare like or a top-level comment. If a future requirement needs this,
it needs an explicit author→user mapping first — don't fake one.

### Why `VideoLike`/`VideoComment`/`VideoStats` cover movies too

`sawaflix-backend`'s Prisma models for these are keyed by an opaque
`videoId: String // Canonical Video / Content ID` — there is no
video/reel/movie distinction in the schema or controller. The movie detail
page (`app/(dashboard)/dashboard/movie/[id]/page.tsx`) was wired to the same
`/api/interactions/video/:id/...` endpoints (via `useVideoStats`/
`useComments`/`videoInteractivityService`, the same hooks `ReelCard`/
`ReelActions` already use) — **no new DB schema was needed.** If you're
about to add a `MovieLike` table, stop — it already works through the
existing generic tables.

### Webhook secrets — required, separate per caller

Every inbound webhook on this app requires a shared secret header. These
are **not interchangeable** — each caller gets its own secret so one leak
doesn't compromise the others:

- `ADMIN_WEBHOOK_SECRET` — header `x-sawaflix-admin-webhook-secret`. Sent by
  `sawaflix-admin-backend`'s `upload.controller.ts` and `video.worker.ts`
  when a video finishes publishing. Must be set identically in this app's
  env **and** `sawaflix-admin-backend`'s env.
- `SANITY_WEBHOOK_SECRET` — header `x-sawaflix-sanity-webhook-secret`. Must
  be configured as a custom header in Sanity Studio's webhook settings (the
  Sanity dashboard, not code) pointing at `/api/webhooks/sanity`. **Until
  that's done in the Sanity dashboard, the production Sanity webhook will
  get 401s** — this was previously unauthenticated and open to anyone.
- `PUSH_WEBHOOK_SECRET` — header `x-sawaflix-push-webhook-secret`. Sent by
  `sawaflix-backend`'s `notifications.service.ts` (`dispatchPush`) to
  `/api/webhooks/push-notify` to deliver a single-user push after an in-app
  row is written. Must be set identically in this app's env **and**
  `sawaflix-backend`'s env.

All three webhooks also dedupe by `eventId` inside `broadcastNotification`
(contained in the Supabase `notifications.data` JSON) so retries from the
caller (Sanity retries on non-2xx, QStash retries, etc.) never double-insert
or double-push. `push-notify` doesn't need its own dedup — it only sends
push for a row the caller already deduped.

### QStash / Neon worker (the "notifications never die" piece)

There is no separate standalone worker service — it's the existing
`app/api/notifications/send-worker/route.ts`, protected by QStash signature
verification (`verifySignatureAppRouter`), which QStash calls with
`{ subscription, payload }` and retries automatically (3 retries,
exponential backoff) on any non-2xx response. On a `404`/`410` from the push
service it deletes the dead `PushSubscription` row and returns `200` so
QStash stops retrying a device that will never come back. This path is used
by the admin-video/Sanity broadcast fan-out historically; the newer
`push-notify` webhook (used for single-user like/comment push) calls
`sendWebPushToSubscribers` directly instead of going through QStash, because
QStash can't reach `localhost` for local testing and a single user rarely
has more than a couple of devices — if that ever needs retry durability at
scale, route it through `send-worker` too instead of rebuilding a new queue.

### Notification permission prompt

`components/NotificationPrompt.tsx` only triggers for **signed-in users**
(`useAuthSession().isAuthenticated`) — a guest has no `userId` for the
backend to ever target with a push. It renders as a **top fixed banner**
(`fixed top-16 ... inset-x-3 sm:inset-x-0 sm:mx-auto`), not a bottom-left
card — don't regress this back to a corner toast.

## Env vars this app needs (local `.env.local`, and production)

In addition to the existing Supabase/Neon/Sanity/VAPID vars:

- `ADMIN_WEBHOOK_SECRET`, `SANITY_WEBHOOK_SECRET`, `PUSH_WEBHOOK_SECRET` —
  generate with `openssl rand -hex 32`, and set the **same value** on the
  corresponding caller's side (see table above). These are secrets — never
  commit them, never print them in logs.

## Known follow-ups (not yet done)

- Broadcast push (admin-video/Sanity) sends to every subscriber
  synchronously inside the webhook's own HTTP request via
  `sendWebPushToSubscribers`. Fine at current scale; if the subscriber count
  grows large enough to risk a serverless function timeout, move that fan-out
  through QStash → `send-worker` per-subscriber (the old pattern, already
  proven) instead of adding a new queue.
- Story-level like and top-level story comment don't notify/push anyone
  (see table above) — needs an author→user mapping decision first.
