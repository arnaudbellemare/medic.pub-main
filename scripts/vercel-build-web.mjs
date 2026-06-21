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

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function cleanNextOutput(projectDir) {
  rmSync(join(projectDir, '.next'), { force: true, recursive: true });
}

function copyDirectory(sourceDir, targetDir) {
  rmSync(targetDir, { force: true, recursive: true });
  mkdirSync(dirname(targetDir), { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

const invocationCwd = resolve(process.cwd());
const repoRoot = findRepoRoot(invocationCwd);
const webDir = join(repoRoot, 'apps', 'web');
const landingDir = join(repoRoot, 'apps', 'landing');
const relativeInvocationCwd = relative(repoRoot, invocationCwd);

if (relativeInvocationCwd === 'apps/landing') {
  cleanNextOutput(landingDir);
  rmSync(join(landingDir, 'apps', 'web', '.next'), { force: true, recursive: true });
  copyDirectory(join(webDir, 'public'), join(landingDir, 'public'));
  run('pnpm', ['exec', 'next', 'build'], landingDir);
  copyDirectory(join(landingDir, '.next'), join(landingDir, 'apps', 'web', '.next'));
  process.exit(0);
}

cleanNextOutput(webDir);
run('pnpm', ['--dir', repoRoot, '--filter', 'web', 'build'], repoRoot);
