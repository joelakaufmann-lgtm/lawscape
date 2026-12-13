#!/usr/bin/env node
// Release gate for the online Worker: a dry-run deploy (bundles server/worker.mjs
// with esbuild, validates wrangler.jsonc and the ./dist assets manifest), a
// secrets-hygiene check and a bundle size budget. No account is needed for a
// dry run; if Wrangler nevertheless asks for one, the script explains and only
// passes in CI without a CLOUDFLARE_API_TOKEN (where there is nothing to do).

import { readFile, readdir, stat, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, '.wrangler', 'dry-run');
const MAX_BUNDLE_BYTES = 3 * 1024 * 1024;
const failures = [];

const config = await readFile(path.join(root, 'wrangler.jsonc'), 'utf8');
if (/DEV_IDENTITY_EMAIL/.test(config)) failures.push('wrangler.jsonc must not define DEV_IDENTITY_EMAIL (it belongs in the gitignored .dev.vars).');
if (/"HOLMES_STUB"/.test(config)) failures.push('wrangler.jsonc must not define HOLMES_STUB (the free stub belongs in the gitignored .dev.vars).');
if (/"JUSTICES_(?:API_KEY|STUB)"/.test(config)) failures.push('Keep the Justices key in Worker secrets and the local stub in .dev.vars.');
if (/"ANTHROPIC_API_KEY"|sk-ant-/.test(config)) failures.push('wrangler.jsonc must not carry the Anthropic key: store it with `npx wrangler secret put ANTHROPIC_API_KEY`.');
if (/"(?:TYPESAFE_API_KEY|REGISTRY_ADMIN_EMAIL)"/.test(config)) failures.push('Configure the Jev key and registry reviewer as Worker secrets.');
try {
  const { HOLMES_PERSONA } = await import(path.join(root, 'server', 'holmes-persona.mjs'));
  if (typeof HOLMES_PERSONA !== 'string' || HOLMES_PERSONA.length < 20_000) failures.push('server/holmes-persona.mjs looks incomplete: run `npm run holmes:build`.');
} catch {
  failures.push('server/holmes-persona.mjs is missing: run `npm run holmes:build`.');
}
const workerFirst = config.match(/"run_worker_first"\s*:\s*\[([^\]]*)\]/)?.[1] || '';
for (const route of ['/api/*', '/ws', '/health']) {
  if (!workerFirst.includes(`"${route}"`)) failures.push(`wrangler.jsonc must list "${route}" in assets.run_worker_first so the Worker answers it before static assets.`);
}

try {
  if (!(await stat(path.join(root, 'dist', 'index.html'))).isFile()) throw new Error();
} catch {
  failures.push('dist/index.html is missing: run `npm run build` first.');
}

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

await rm(outDir, { recursive: true, force: true });
const dryRun = spawnSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', outDir], {
  cwd: root, encoding: 'utf8', env: { ...process.env, CI: process.env.CI || '', WRANGLER_SEND_METRICS: 'false' },
});
const output = `${dryRun.stdout || ''}\n${dryRun.stderr || ''}`;
if (dryRun.status !== 0) {
  const needsAuth = /not authenticated|wrangler login|CLOUDFLARE_API_TOKEN|requires an account|Authentication error/i.test(output);
  if (needsAuth && process.env.CI && !process.env.CLOUDFLARE_API_TOKEN) {
    console.log('wrangler deploy --dry-run asked for Cloudflare credentials and none are configured in CI; skipping the bundle check.');
    console.log(output.trim());
    process.exit(0);
  }
  console.error(output.trim());
  console.error(needsAuth
    ? 'The dry run needs Cloudflare credentials: run `npx wrangler login` or set CLOUDFLARE_API_TOKEN.'
    : 'wrangler deploy --dry-run failed.');
  process.exit(1);
}

let bundleBytes = 0;
const bundleFiles = [];
for (const entry of await readdir(outDir, { withFileTypes: true, recursive: true })) {
  if (!entry.isFile() || !/\.(m?js)$/.test(entry.name)) continue;
  const file = path.join(entry.parentPath ?? entry.path, entry.name);
  const bytes = (await stat(file)).size;
  bundleBytes += bytes;
  bundleFiles.push(`${path.relative(root, file)} (${(bytes / 1024).toFixed(1)} KB)`);
}
if (!bundleFiles.length) failures.push(`No bundled Worker script found under ${path.relative(root, outDir)}.`);
console.log(`Bundled Worker: ${(bundleBytes / 1024).toFixed(1)} KB across ${bundleFiles.length} file(s)`);
for (const line of bundleFiles) console.log(`  ${line}`);
if (bundleBytes > MAX_BUNDLE_BYTES) failures.push(`Bundled Worker is ${(bundleBytes / 1024 / 1024).toFixed(2)} MB; the budget is 3 MB.`);

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}
console.log('Online checks passed.');
