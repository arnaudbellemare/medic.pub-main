import { execFileSync } from 'node:child_process';

const projects = JSON.parse(execFileSync('pnpm', ['--recursive', 'list', '--prod', '--json', '--depth', 'Infinity'], {
  encoding: 'utf8',
  maxBuffer: 50 * 1024 * 1024
}));

const versionsByPackage = new Map();
const visit = (dependencies = {}) => {
  for (const [name, dependency] of Object.entries(dependencies)) {
    if (!dependency || typeof dependency !== 'object') continue;
    const version = typeof dependency.version === 'string' ? dependency.version.split('(')[0] : null;
    if (version && !version.startsWith('link:') && !version.startsWith('workspace:')) {
      const versions = versionsByPackage.get(name) ?? new Set();
      versions.add(version);
      versionsByPackage.set(name, versions);
    }
    visit(dependency.dependencies);
    visit(dependency.optionalDependencies);
  }
};

for (const project of projects) {
  visit(project.dependencies);
  visit(project.optionalDependencies);
}

const payload = Object.fromEntries(
  [...versionsByPackage.entries()].map(([name, versions]) => [name, [...versions]])
);

const response = await fetch('https://registry.npmjs.org/-/npm/v1/security/advisories/bulk', {
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json' },
  body: JSON.stringify(payload)
});

if (!response.ok) {
  throw new Error(`Dependency audit endpoint returned HTTP ${response.status}.`);
}

const advisories = await response.json();
const findings = Object.entries(advisories).flatMap(([name, entries]) =>
  Array.isArray(entries) ? entries.map((entry) => ({ name, ...entry })) : []
);

if (findings.length) {
  for (const finding of findings) {
    console.error(`${finding.severity?.toUpperCase() ?? 'UNKNOWN'} ${finding.name}: ${finding.title ?? finding.url ?? 'Security advisory'}`);
  }
  process.exitCode = 1;
} else {
  console.log(`No known vulnerabilities found across ${versionsByPackage.size} production packages.`);
}
