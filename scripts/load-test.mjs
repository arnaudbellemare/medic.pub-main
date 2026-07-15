import { performance } from 'node:perf_hooks';

const arg = (name, fallback) => {
  const marker = `--${name}=`;
  return process.argv.find((value) => value.startsWith(marker))?.slice(marker.length) ?? fallback;
};

const baseUrl = arg('url', process.env.LOAD_TEST_URL);
const path = arg('path', '/health');
const requestCount = Number(arg('requests', '1000'));
const concurrency = Number(arg('concurrency', '25'));
const p95LimitMs = Number(arg('p95-ms', '500'));
const cookie = process.env.LOAD_TEST_COOKIE;

if (!baseUrl || !Number.isInteger(requestCount) || !Number.isInteger(concurrency) || requestCount < 1 || concurrency < 1) {
  throw new Error('Usage: node scripts/load-test.mjs --url=https://host --path=/health --requests=1000 --concurrency=25');
}

const durations = [];
let failures = 0;
let nextRequest = 0;
const startedAt = performance.now();

const worker = async () => {
  while (nextRequest < requestCount) {
    nextRequest += 1;
    const started = performance.now();
    try {
      const response = await fetch(new URL(path, baseUrl), {
        headers: cookie ? { cookie } : undefined,
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) failures += 1;
      await response.arrayBuffer();
    } catch {
      failures += 1;
    } finally {
      durations.push(performance.now() - started);
    }
  }
};

await Promise.all(Array.from({ length: concurrency }, worker));
durations.sort((a, b) => a - b);
const percentile = (value) => durations[Math.min(durations.length - 1, Math.ceil(durations.length * value) - 1)] ?? 0;
const elapsedSeconds = (performance.now() - startedAt) / 1000;
const report = {
  url: new URL(path, baseUrl).toString(),
  requests: requestCount,
  concurrency,
  failures,
  failureRate: failures / requestCount,
  requestsPerSecond: requestCount / elapsedSeconds,
  latencyMs: { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) },
  thresholds: { p95LimitMs, maxFailureRate: 0.01 }
};

console.log(JSON.stringify(report, null, 2));
if (report.failureRate > report.thresholds.maxFailureRate || report.latencyMs.p95 > p95LimitMs) process.exitCode = 1;
