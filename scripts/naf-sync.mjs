// يسحب عناصر سجلّ naf-ui على الإصدار المثبّت في .naf-version.
// بديلٌ عن `shadcn add` لأن الاعتماديات غير المسبوقة بـ@naf في السجلّ
// تُحلّ إلى سجلّ shadcn الافتراضي فيفشل التثبيت.
// الاستخدام: node scripts/naf-sync.mjs <item> [item...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const version = readFileSync(join(root, '.naf-version'), 'utf8').trim();
const base = `https://raw.githubusercontent.com/fahadaali/naf-ui/${version}/public/r`;

const seen = new Set();
const deps = new Set();

function targetFor(file) {
  if (file.target) return file.target;
  const name = basename(file.path);
  if (file.type === 'registry:ui') return `components/ui/${name}`;
  if (file.type === 'registry:lib') return `lib/${name}`;
  if (file.type === 'registry:component') return `components/${name}`;
  if (file.type === 'registry:hook') return `hooks/${name}`;
  throw new Error(`لا وجهة للملف ${file.path}`);
}

function rewrite(content) {
  return content
    .replaceAll('@/registry/naf/ui/', '@/components/ui/')
    .replaceAll('@/registry/naf/lib/', '@/lib/')
    .replaceAll('@/registry/naf/currency/', '@/components/')
    .replaceAll('@/registry/naf/brand/', '@/components/');
}

async function add(name) {
  name = name.replace(/^@naf\//, '');
  if (seen.has(name)) return;
  seen.add(name);
  const res = await fetch(`${base}/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const item = await res.json();
  for (const d of item.registryDependencies ?? []) await add(d);
  for (const d of item.dependencies ?? []) deps.add(d);
  for (const file of item.files ?? []) {
    const target = targetFor(file);
    mkdirSync(join(root, dirname(target)), { recursive: true });
    const isCode = /\.(tsx?|jsx?|css)$/.test(target);
    writeFileSync(join(root, target), isCode ? rewrite(file.content) : file.content);
    console.log(`${name} → ${target}`);
  }
}

for (const n of process.argv.slice(2)) await add(n);
console.log('\nالاعتماديات:', [...deps].join(' '));
