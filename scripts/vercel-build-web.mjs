#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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

const invocationCwd = process.cwd();
const repoRoot = findRepoRoot(invocationCwd);
const webOutputDir = join(repoRoot, 'apps', 'web', '.next');

const result = spawnSync('pnpm', ['--dir', repoRoot, '--filter', 'web', 'build'], {
  env: process.env,
  stdio: 'inherit'
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

if (!existsSync(webOutputDir)) {
  throw new Error(`Expected web build output was not found at ${webOutputDir}`);
}

mirrorBuildOutput(webOutputDir, join(invocationCwd, '.next'));
mirrorBuildOutput(webOutputDir, join(invocationCwd, 'apps', 'web', '.next'));
