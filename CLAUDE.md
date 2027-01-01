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
- `sawaflix.com` isn't in `sawaflix-admin-backend`'s CORS `allowedOrigins`
  (only `admin.sawaflix.com`/`ADMIN_APP_URL` are) — see that repo's
  ADR-002. Likely already breaking `/api/public/*` calls from real
  production browsers (featured content, Collections), not just something
  from this session.

## Translation (next-intl + DeepL for dynamic content)

Two layers, don't confuse them:

- **Static UI strings** (nav, buttons, section headings) — `next-intl`
  dictionaries in `messages/en.json` / `messages/fr.json`. Locale comes
  from the `NEXT_LOCALE` cookie, read server-side in `i18n.ts`. Switching
  languages is client-only and instant: `components/providers/LocaleProvider.tsx`
  dynamically imports the target locale's JSON and swaps it into React
  state — it deliberately does **not** call `router.refresh()`, which
  would do a full RSC round-trip and feel like a page reload. Use
  `useTranslations()` from `'next-intl'` (not the old hand-rolled
  `lib/i18n/TranslationProvider` — deleted, don't recreate it) and
  `useLocaleSwitcher()` from `hooks/useLocaleSwitcher.ts` to change locale.
- **Dynamic/backend-sourced content** (video titles, descriptions, Sanity
  story titles that don't have an authored French version) — can't live in
  a static dictionary. `components/common/DynamicText.tsx` +
  `hooks/useDynamicTranslation.ts` call a server-side DeepL proxy at
  `app/api/translate/route.ts` (`lib/translate/deepl.ts`), cached both
  client- and server-side so the same string is never translated twice.
  **Requires `DEEPL_API_KEY` in `.env.local`/production env** — without it,
  `DynamicText` silently passes the original text through (no crash, just
  no translation). Use `needsDynamicTranslation()` from
  `lib/sanity/localization.ts` to decide whether a Sanity field actually
  needs the DeepL path (i.e. no author-provided translation exists for the
  current locale) vs. just rendering the already-localized string.

Known gap: translation coverage is still partial — large chunks of the app
don't call `useTranslations()`/`DynamicText` yet. Expand page-by-page
rather than attempting a blind find-and-replace sweep.

## SawaFlix Collections (public playlists)

Playlists (built admin-side per `sawaflix-admin-backend`'s ADR-001/ADR-002)
are surfaced publicly as "SawaFlix Collections":

- `services/collectionsService.ts` — `fetchCollections()` /
  `fetchCollection(id)`, hitting the admin backend's
  `/api/public/playlists` routes. Fails soft (empty array / null) so a
  backend hiccup never breaks the home feed.
- `components/Dashboard/CollectionCard.tsx` — the shared card (accent-color
  stacked layers, hover play affordance, a small SawaFlix logo badge next
  to the title, a "NEW" indicator for collections this browser hasn't
  opened yet). Used by `components/Dashboard/CollectionsSection.tsx` (home
  feed row, right after the Reels preview), `app/(dashboard)/watch/series/page.tsx`
  (the full browse-all-collections grid — pass `fluid` for grid layouts,
  it was built for fixed-width scroll rows), and the compact "More
  collections" list in the detail page's sidebar (see below).
- `app/(dashboard)/watch/series/[id]/page.tsx` is the detail/watch page.
  Notable pieces:
  - The player is framed in the same dark `sawai.svg` texture + gradient
    overlay used behind the onboarding map
    (`components/onboarding/CameroonMapOnboarding.tsx`) — a deliberate
    reused visual motif, not a copy-paste accident if you see it
    duplicated.
  - Theater mode (`expanded` state) is NOT the OS Fullscreen API — it's a
    portal-rendered overlay (`createPortal` to `document.body`) so it can
    escape the page's layout entirely. Backdrop is fully opaque black on
    mobile, `black/70` + `backdrop-blur-sm` + an ambient accent-color glow
    on desktop (`sm:` breakpoint) — deliberately different per screen
    size, not a bug. The player remounts when toggling in/out (it moves
    DOM position), so `handleReady` seeks back to `resumeTimeRef.current`
    to avoid restarting from 0.
  - `components/Dashboard/VideoEngagementPanel.tsx` (title, like/favorite/
    comment pills, description, comments list) is rendered in TWO places:
    inline below the player normally, and again inside the theater-mode
    overlay itself (scrollable, `forceCommentsOpen`) — comments/likes must
    stay reachable without leaving theater mode, especially on mobile
    where there's no page left to scroll to.
  - `hooks/useSimulatedEngagement.ts` drives the "Liked by X and N
    others" avatar row and fake comments interleaved with real ones —
    explicitly mocked ambient social proof, not real data, resets per
    video.
  - `goToPrevious`/`goToNext` (SkipBack/SkipForward buttons in the control
    bar) and the `onEnded` auto-advance both move `activeIndex` within
    `collection.videos` — same array, two ways to move through it.
  - The sidebar's "Up Next" list is followed immediately by a compact
    "more collections" list (thumbnail + title + item count, not the full
    `CollectionCard`) — deliberately right there so there's always
    somewhere to go after finishing the current collection, without
    scrolling to the bottom of the page.
- **Needs `NEXT_PUBLIC_ADMIN_API_URL`** set (e.g. `http://localhost:3001`
  locally) — without it, this falls back to `NEXT_PUBLIC_API_URL` (the
  *main* backend, wrong service) or the production admin API, which is
  why Collections/featured content can silently come back empty in local
  dev if that var is missing.
- **Needs the admin-backend's Postgres container running** (see that
  repo's `docker-compose.yml` / ADR-002) — if Docker Desktop isn't up,
  `/api/public/playlists` 500s and Collections just doesn't render
  (fails soft, no crash, but also no content). Docker does not survive a
  Claude Code session restart in this dev environment — check
  `docker ps` / `systemctl --user start docker-desktop` first if
  Collections/playlist pages come back empty after a break.
- **Playlist videos can come from two different sources** — MongoDB
  `BaseVideo` (native admin uploads) or Supabase's `contents` table (the
  admin's content picker surfaces both). The admin-backend's
  `resolvePlaylistVideo()` (in `public.routes.ts`) tries Mongo first, then
  Supabase — if a future endpoint resolves playlist items against Mongo
  only, Supabase-sourced videos will silently vanish from the list again.
