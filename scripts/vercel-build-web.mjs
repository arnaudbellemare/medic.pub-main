#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import process from 'node:process';

function findRepoRoot(startDir) {
  let current = resolve(startDir);

  while (current !== dirname(current)) {
    if (existsSync(join(current, 'pnpm-workspace.yaml'))) {
      return current;
    }

    current = dirname(current);
  }

  throw new Error(`Could not find pnpm-workspace.yaml from ${startDir}`);
}

function mirrorBuildOutput(sourceDir, targetDir) {
  const source = resolve(sourceDir);
  const target = resolve(targetDir);

  if (source === target) {
    return;
  }

  rmSync(target, { force: true, recursive: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target, { recursive: true });
  console.log(`Mirrored web build output to ${target}`);
}

function cleanBuildOutput(projectDir) {
  rmSync(join(projectDir, '.next'), { force: true, recursive: true });
}

function syncPublicAssets(sourceDir, targetDir) {
  const source = resolve(sourceDir);
  const target = resolve(targetDir);

  if (source === target) {
    return;
  }

  rmSync(target, { force: true, recursive: true });
  cpSync(source, target, { recursive: true });
  console.log(`Synced public assets to ${target}`);
}

const invocationCwd = process.cwd();
const repoRoot = findRepoRoot(invocationCwd);
const relativeInvocationCwd = relative(repoRoot, invocationCwd);

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (relativeInvocationCwd === 'apps/landing') {
  cleanBuildOutput(invocationCwd);
  rmSync(join(invocationCwd, 'apps', 'web', '.next'), { force: true, recursive: true });
  syncPublicAssets(join(repoRoot, 'apps', 'web', 'public'), join(invocationCwd, 'public'));
  run('pnpm', ['exec', 'next', 'build'], invocationCwd);

  const landingOutputDir = join(invocationCwd, '.next');

  if (!existsSync(landingOutputDir)) {
    throw new Error(`Expected landing-root clinical build output was not found at ${landingOutputDir}`);
  }

  mirrorBuildOutput(landingOutputDir, join(invocationCwd, 'apps', 'web', '.next'));
  process.exit(0);
}

if (relativeInvocationCwd === 'apps/web') {
  cleanBuildOutput(invocationCwd);
  run('pnpm', ['exec', 'next', 'build'], invocationCwd);
  process.exit(0);
}

cleanBuildOutput(join(repoRoot, 'apps', 'web'));
run('pnpm', ['--dir', repoRoot, '--filter', 'web', 'build'], repoRoot);
