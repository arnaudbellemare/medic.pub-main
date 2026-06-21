import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    app: 'medic.pub-web',
    source: 'apps/web',
    marker: 'clinical-workspace-auth-2026-06-21',
    vercelGitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    vercelGitCommitRef: process.env.VERCEL_GIT_COMMIT_REF ?? null,
    vercelUrl: process.env.VERCEL_URL ?? null,
  });
}
