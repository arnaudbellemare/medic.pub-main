# Vercel Web App Deployment

This repo is a monorepo with two Next.js apps:

- `apps/web`: the clinical Medic.pub application, including `/fr/login`, `/fr/dashboard`, `/fr/documents`, `/fr/portal`, and the patient/clinic workspaces.
- `apps/landing`: the marketing/landing site.

For development testing of the real clinical product, deploy `apps/web`.

## Recommended Vercel Project Settings

- Framework preset: `Next.js`
- Node.js version: `22.x`
- Root directory: repo root, or `apps/web` if you use the `apps/web/vercel.json` fallback
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm --filter web build`
- Development command: `pnpm --filter web dev`
- Output directory: `apps/web/.next`

The root `vercel.json` is configured for the clinical web app. `apps/web/vercel.json` and `apps/landing/vercel.json` both call the same web build wrapper so accidental root-directory settings still build the clinical app.

Do not point the clinical app project at `apps/landing` long term. That folder is the marketing site. The fallback config exists only to prevent broken preview/development deployments while the Vercel project settings are being corrected.

## Quick Sanity Check

After deployment, these routes should resolve:

- `/fr/login`
- `/fr/dashboard`
- `/fr/clinical-inbox`
- `/fr/documents`
- `/fr/portal`
- `/fr/portal/ai-activity`

If the deployment shows a marketing page or does not have `/fr/login`, the Vercel project is building the landing app instead of `apps/web`.
