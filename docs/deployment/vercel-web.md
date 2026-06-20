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

The root `vercel.json` is configured for the clinical web app. If you create a separate landing-site project later, configure that Vercel project explicitly for `apps/landing`.

Do not point the clinical app project at `apps/landing`. That folder is the marketing site and does not contain the new clinic/patient workspace routes.

## Quick Sanity Check

After deployment, these routes should resolve:

- `/fr/login`
- `/fr/dashboard`
- `/fr/clinical-inbox`
- `/fr/documents`
- `/fr/portal`
- `/fr/portal/ai-activity`

If the deployment shows a marketing page or does not have `/fr/login`, the Vercel project is building the landing app instead of `apps/web`.
