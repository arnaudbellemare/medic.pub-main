# Medic.pub

Medic.pub is a healthcare workspace for clinic teams and patient/family users. It combines patient profiles, documents, clinical inbox workflows, device imports, wearable data, stock/pharmacy operations, audit history, and AI-assisted suggestions with human review.

## Monorepo

This pnpm/Turborepo workspace includes:

### Apps and Packages

- `apps/web`: Next.js app for clinic and patient portal workflows
- `apps/server`: Hono/@orpc API with Better Auth, Drizzle/Postgres, object storage, audit, device/wearable, and AI workflow APIs
- `apps/landing`: Next.js marketing/landing app
- `packages/database`: Drizzle schema, migrations, and database client
- `@repo/ui`: a stub React component library shared by both `web` and `docs` applications
- `@repo/eslint-config`: `eslint` configurations (includes `eslint-config-next` and `eslint-config-prettier`)
- `@repo/typescript-config`: `tsconfig.json`s used throughout the monorepo

Each package/app is 100% [TypeScript](https://www.typescriptlang.org/).

### Utilities

This Turborepo has some additional tools already setup for you:

- [TypeScript](https://www.typescriptlang.org/) for static type checking
- [ESLint](https://eslint.org/) for code linting
- [Prettier](https://prettier.io) for code formatting

### Build

To build all apps and packages, run the following command:

```
pnpm build
```

### Develop

To develop all apps and packages, run the following command:

```
pnpm dev
```

### Staging Deployment Readiness

Before pushing or deploying to a development/staging domain, run:

```bash
pnpm verify:staging
```

This runs server/web typechecks, package builds, server tests, a production dependency audit, and an obvious-secret scan.

Use [.env.staging.example](.env.staging.example) as the staging environment template and follow [docs/staging-deployment-runbook.md](docs/staging-deployment-runbook.md) for DNS, services, health checks, migrations, demo users, and the acceptance test flow.

### Local Demo Login

For local testing, seed a verified demo account after configuring `.env` and running migrations:

```bash
pnpm db:migrate
pnpm seed:demo
```

Credentials:

```text
demo@medic.pub
Password123!
```

See [docs/local-demo-login.md](docs/local-demo-login.md) for the required local environment variables.

### Data Hosting Direction

The production architecture keeps structured application data in PostgreSQL and stores file-like clinical data in private S3-compatible object storage such as Fil One.

- PostgreSQL: patients, profiles, appointments, diagnoses, members, permissions, billing records, import status, and audit events.
- Object storage: patient documents, scans, prescriptions, lab reports, raw device imports, radiology/imaging files, encrypted database backups, and immutable audit/export archives.

See [docs/data-hosting-architecture.md](docs/data-hosting-architecture.md) for the object storage bucket model and Fil One environment variables.

### Deployment Images

Production/staging deployment units are separated so they can scale independently:

- Web: [deploy/Dockerfile.web](deploy/Dockerfile.web)
- API server: [deploy/Dockerfile.server](deploy/Dockerfile.server)
- Worker/scheduler: [deploy/Dockerfile.worker](deploy/Dockerfile.worker)

Reference compose file:

```bash
docker compose -f deploy/docker-compose.production.yml up --build
```

For first development testing, deploy web and API first. Add worker/scheduler once background queue processing is connected to the deployment environment.

### Remote Caching

> [!TIP]
> Vercel Remote Cache is free for all plans. Get started today at [vercel.com](https://vercel.com/signup?/signup?utm_source=remote-cache-sdk&utm_campaign=free_remote_cache).

Turborepo can use a technique known as [Remote Caching](https://turbo.build/repo/docs/core-concepts/remote-caching) to share cache artifacts across machines, enabling you to share build caches with your team and CI/CD pipelines.

By default, Turborepo will cache locally. To enable Remote Caching you will need an account with Vercel. If you don't have an account you can [create one](https://vercel.com/signup?utm_source=turborepo-examples), then enter the following commands:

```
cd my-turborepo
npx turbo login
```

This will authenticate the Turborepo CLI with your [Vercel account](https://vercel.com/docs/concepts/personal-accounts/overview).

Next, you can link your Turborepo to your Remote Cache by running the following command from the root of your Turborepo:

```
npx turbo link
```

## Useful Links

Learn more about the power of Turborepo:

- [Tasks](https://turbo.build/repo/docs/core-concepts/monorepos/running-tasks)
- [Caching](https://turbo.build/repo/docs/core-concepts/caching)
- [Remote Caching](https://turbo.build/repo/docs/core-concepts/remote-caching)
- [Filtering](https://turbo.build/repo/docs/core-concepts/monorepos/filtering)
- [Configuration Options](https://turbo.build/repo/docs/reference/configuration)
- [CLI Usage](https://turbo.build/repo/docs/reference/command-line-reference)
