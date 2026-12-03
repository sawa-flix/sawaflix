<p align="center">
  <img src="../public/logos_and_pwas/sawa.svg" alt="SawaFlix" width="245" />
</p>

<h1 align="center">SawaFlix Frontend Dockerization</h1>
<p align="center"><strong>Engineering handoff for Clansin, with review and production coordination by John</strong></p>

## Purpose

Containerize the existing SawaFlix Next.js frontend for deployment to the VPS, with a reproducible build and a controlled production cutover. This document is the implementation guide; it does not mean Docker artifacts have already been created or deployed.

The immediate product concern is that AreaTory is not fetching all blogs and the team suspects inconsistent Sanity versions. Treat that as a release blocker to investigate independently: Docker makes the runtime more repeatable, but it does not by itself correct Sanity dependency incompatibilities, query behavior, project/dataset configuration, or missing content.

## Current Application Shape

- The frontend is a single Next.js App Router application. Pages, API routes, and server actions are served by the same Next.js process.
- The production scripts are `npm run build` and `npm run start`; Node 20 is specified by `package.json` and `.nvmrc`.
- AreaTory reads stories and categories from Sanity. Its interactions and counters also use Prisma with an external Neon Postgres database.
- Supabase and other external services remain external dependencies. Do not add a database or cache to the frontend image.
- `next.config.mjs` has a custom webpack replacement for Sanity/React compatibility, transpiles Sanity packages, and configures Serwist with its service worker disabled. Preserve and test these existing behaviors during the container build.
- The current `.github/workflows/deploy.yml` deploys the `refactored-code` branch by SSH, builds on the VPS, and reloads PM2. It is not a Docker deployment workflow. Do not point that workflow at a new branch or production target without John's review and an agreed cutover plan.

## Known Release Gates

### Sanity dependency consistency

The committed lockfile resolves `@sanity/client` to `7.23.0`. It also resolves `@sanity/preview-url-secret` to `4.1.5`, whose peer dependency requires `@sanity/client` `^7.26.2 || ^8.0.0`. The root `@sanity/client` range in `package.json` begins at `^7.22.0`, and `.npmrc` sets `legacy-peer-deps=true`, so the incompatible resolution can be hidden during install.

Before calling a container build production-ready:

1. Reproduce the lockfile state with `npm ci` and inspect the full Sanity dependency tree with `npm ls sanity next-sanity @sanity/client @sanity/preview-url-secret @sanity/ui @sanity/schema @sanity/types --all`.
2. Select a compatible, intentionally supported Sanity package set. Align direct dependencies and regenerate the lockfile together; do not fix the warning by arbitrarily upgrading every Sanity package.
3. Run a clean production build and exercise the AreaTory list/detail paths against the intended Sanity project and dataset. Confirm expected blog counts and pagination, not merely a successful HTTP response.
4. Record the chosen package versions and the AreaTory verification result in the pull request.

Also inspect the Prisma CLI/client/adapter versions resolved by the lockfile. `prisma generate` runs from the package `postinstall` script, and Prisma config reads `DATABASE_URL`. Keep Prisma packages compatible and verify generation in a clean image build without passing production database credentials into an image layer.

### Data and deployment boundaries

- Sanity project ID and dataset default in `lib/sanity/client.ts` to `eifjj9rh` and `production`; production values should be explicitly reviewed and supplied rather than silently relying on defaults.
- The Sanity read client enables CDN use in production. Confirm whether the AreaTory freshness expectation is compatible with that cache behavior before attributing missing posts to Docker or dependency versions.
- `prisma.config.ts` names `prisma/migrations`, but the repository currently has no migration files. Do not assume `prisma migrate deploy` can initialize or safely change the production database. Coordinate any schema work separately with John and the database owner.
- Keep Neon, Supabase, Sanity, the SawaFlix APIs, and any configured Redis/QStash or mail providers outside the container. A frontend container should not own persistent production data.

## Implementation Plan

### 1. Stabilize the baseline

From a clean checkout on the implementation branch:

```sh
nvm use
npm ci
npm ls sanity next-sanity @sanity/client @sanity/preview-url-secret @sanity/ui @sanity/schema @sanity/types --all
npm run build
```

Capture existing failures before changes, then resolve the Sanity compatibility issue and any Prisma package skew in a focused dependency change. The workflow currently runs `npm install` and installs `lightningcss` separately; the container path should use the committed lockfile and must not mutate dependencies during deployment.

### 2. Add the container files

Create a multi-stage `Dockerfile` and `.dockerignore` at the repository root. Start with a Node 20 Debian slim base (rather than Alpine) to reduce native dependency and Prisma/OpenSSL surprises. Keep install/build/runtime stages on compatible Node and OS bases.

The image should:

- Install exactly from `package-lock.json` with `npm ci` and the repository's peer-dependency policy; do not run `npm install` or add packages ad hoc in the image.
- Generate Prisma using the pinned toolchain and build Next.js in the build stage.
- Run the existing production server with `next start` on port `3000`; expose that port and bind to `0.0.0.0`.
- Run as a non-root user, set `NODE_ENV=production`, and copy only runtime-required artifacts into the final stage.
- Keep build and runtime environment responsibilities explicit. `NEXT_PUBLIC_*` values are compiled into client assets and must be available when `next build` runs. Server-only secrets belong at runtime and must never be copied into an image layer.
- Exclude at least `.git`, `node_modules`, `.next`, local `.env*` files, logs, local generated output, and editor/OS files in `.dockerignore`. Do not exclude required source assets or Prisma schema/configuration.
- Avoid enabling Next standalone output as an incidental optimization. `next.config.mjs` has custom webpack and Prisma handling; evaluate standalone packaging separately after the conventional `next start` image is proven.

If the production build requires an environment value, identify whether it is genuinely needed at build or runtime. Use non-secret placeholders only where a build-time tool requires them, and verify that no secret is present in build args, image history, or generated client bundles.

### 3. Prove the image locally

After the files and dependency fixes are in place, run:

```sh
docker build --no-cache -t sawaflix-frontend:handoff .
docker run --rm --env-file <secure-local-runtime-env-file> -p 3000:3000 sawaflix-frontend:handoff
```

Supply required public build variables through a documented, non-secret build mechanism. Supply runtime-only values through the local env file for this test; do not commit that file. Confirm the application loads, server-rendered routes work, static assets load, and server logs contain no missing environment or Prisma initialization errors.

Verify at minimum:

- Homepage and authentication entry points render.
- AreaTory blog listing, pagination, and a blog detail page return the expected published content from the intended Sanity project/dataset.
- A controlled AreaTory interaction exercises its database-backed path without modifying production data.
- API routes and image delivery continue to work behind the container port mapping.
- The container runs as non-root and restarts cleanly after a stop/start.

Use the repository's real test/build commands where available; do not treat a successful `docker build` as sufficient content verification.

### 4. Deploy to the VPS safely

Use one frontend container behind the existing VPS reverse proxy. Keep HTTPS termination, DNS, and firewall rules at the existing edge. Persist no application data in the container filesystem. Configure a restart policy, resource limits appropriate to the VPS, log rotation, and a health check using a verified route; do not invent a health endpoint without confirming it exists.

Before cutover, agree with John on:

- The VPS directory/Compose or systemd ownership and container naming.
- The source of build-time public configuration and runtime secret injection.
- Whether CI builds and publishes an immutable image, or the VPS builds from a reviewed commit. Prefer deploying a commit- or digest-pinned image over `latest`.
- Reverse-proxy upstream/port, health check, downtime window, rollback image, and who executes and monitors the cutover.
- What to do with the existing PM2 process and current SSH workflow. Do not stop or replace PM2 until the container has passed health and content checks and rollback is ready.

Never commit `.env.production.local`, VPS secret files, private registry credentials, Supabase service-role keys, or database credentials. Do not echo secrets into CI logs. Rotate any credential that is found in a tracked file or image layer.

### 5. CI and release workflow

Update CI in a separate reviewed step after the Docker build is reproducible. It should build from the lockfile, run the focused checks, build and tag an immutable image, publish it to the agreed registry, and deploy only after approval. Keep deployment credentials in GitHub Actions secrets and VPS runtime secrets outside the repository.

The existing workflow only triggers for pushes to `refactored-code` and currently deploys that branch directly. A documentation/dependency branch should not trigger a production release. Coordinate any workflow trigger or deployment change with John before merging.

## Environment Configuration Inventory

There is no committed `.env.example` in the repository. Derive a complete variable inventory from the production deployment configuration and code references before creating one. At minimum, the current deploy workflow supplies these public build-time values:

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_ADMIN_API_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`

The Sanity client also reads `NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET`. The Prisma config reads server-side `DATABASE_URL`. Audit other integrations and classify each variable as build-time public, runtime server-only, or optional. Document names and purpose only; never put real secret values in this file.

## Pull Request and Handoff Checklist

Clansin should submit a pull request containing the Docker files, any focused dependency alignment, CI/deployment changes only if agreed, and evidence for the checks below. John should review the dependency choice, production configuration, cutover, and rollback plan before merge/deploy.

- [ ] Clean `npm ci` succeeds from the committed lockfile.
- [ ] Sanity dependency tree has no unexplained peer mismatch; selected versions are recorded.
- [ ] Clean `npm run build` succeeds with documented build-time values.
- [ ] Docker image builds from a clean checkout and contains no local env files or secrets.
- [ ] Runtime starts as non-root and passes the agreed health check.
- [ ] AreaTory list/detail/pagination checks show the expected published blogs on the intended dataset.
- [ ] Database-backed paths use the existing external database and no unreviewed migration runs during deployment.
- [ ] VPS reverse proxy, secrets, restart policy, logs, monitoring, and rollback are documented and tested.
- [ ] John approves the PR and explicitly coordinates merge and production cutover.

## Repository References

- `package.json` and `package-lock.json`: Node/dependency versions and build scripts.
- `.nvmrc`: local Node version.
- `.npmrc`: current `legacy-peer-deps` behavior.
- `next.config.mjs`: Next build configuration and Sanity/React webpack workaround.
- `lib/sanity/client.ts`: Sanity project/dataset defaults and production CDN behavior.
- `prisma.config.ts` and `prisma/schema.prisma`: Prisma setup and external database contract.
- `.github/workflows/deploy.yml`: current SSH/PM2 production deployment; treat as the existing baseline, not a Docker deploy implementation.
- `components/SawaflixLogo.jsx`: navbar logo variants. This document uses `public/logos_and_pwas/sawa.svg`, the dark-typography logo rendered by the navbar in light theme, so the letterhead is legible on a white page.