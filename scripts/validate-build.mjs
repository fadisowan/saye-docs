// Checks the built site: every expected page exists, and every internal link and image in it
// points to a file in dist/. Run after `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { groupSlugs, componentSlugs, movedPages, quickPages } from '../src/data/slugs.mjs';

const dist = new URL('../dist/', import.meta.url).pathname;
const base = '/saye-docs/';
const pages = [
  '', ...quickPages.map(([s]) => `quick/${s}/`), 'docs/start/', 'docs/home-order/', 'docs/logo/', 'docs/card-styles/', 'docs/shared/', 'docs/faq/', 'docs/updates/', 'docs/preview-status/',
  'settings/', ...Object.values(groupSlugs).map((s) => `settings/${s}/`),
  'components/', ...Object.values(componentSlugs).map((s) => `components/${s}/`),
  ...Object.keys(movedPages).map((s) => `${s}/`),
];
const problems = [];

for (const page of pages) {
  if (!fs.existsSync(path.join(dist, page, 'index.html'))) problems.push(`صفحة ناقصة: ${page || '/'}`);
}

// GitHub Pages serves only <root>/404.html for a wrong address; without it the visitor gets GitHub's English page.
const notFound = path.join(dist, '404.html');
if (!fs.existsSync(notFound)) problems.push('صفحة ناقصة: 404.html (صفحة الرابط الخاطئ)');
else if (!/<html[^>]*lang="ar"/.test(fs.readFileSync(notFound, 'utf8'))) problems.push('404.html ليست صفحة الدليل العربية');

// The button to the beginner's guide stands in the header of every page.
const QUICK_BUTTON = 'class="sy-quick-btn"';

const htmlFiles = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) htmlFiles.push(full);
  }
})(dist);

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('<header') && !html.includes(QUICK_BUTTON)) problems.push(`زر الإعدادات السريعة غائب: ${path.relative(dist, file)}`);
  // «و**«نص»**» is not bold in Markdown: the stars reach the reader
  if (html.replace(/<(script|style|pre|code)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').includes('**')) problems.push(`علامات ** ظاهرة في النص: ${path.relative(dist, file)}`);
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (!url.startsWith(base)) continue;
    const rel = decodeURI(url.slice(base.length));
    const target = path.join(dist, rel);
    const ok = fs.existsSync(target) && (fs.statSync(target).isFile() || fs.existsSync(path.join(target, 'index.html')));
    if (!ok) problems.push(`رابط مكسور في ${path.relative(dist, file)}: ${url}`);
  }
}

// Every option of the theme has an explanation: what it does, where it works, and what each value does.
const read = (name) => JSON.parse(fs.readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const theme = read('saye');
const shared = read('explain/shared');
const texts = { ...read('explain/settings'), ...read('explain/blocks-a'), ...read('explain/blocks-b') };
const flat = (fields) => fields.flatMap((field) => [field, ...flat(field.fields || [])]).filter((field) => field.type !== 'static');
let options = 0;
for (const [scope, fields] of [...theme.groups.map((g) => [g.id, g.settings]), ...theme.components.map((c) => [c.path, c.fields])]) {
  for (const field of flat(fields)) {
    options += 1;
    const text = texts[scope]?.[field.id] ?? shared[field.id];
    if (!text?.what || !text?.where) problems.push(`خيار بلا شرح: ${scope} «${field.label}»`);
    if (field.options && !field.source) {
      for (const option of field.options) {
        if (!text?.options?.[option.value]) problems.push(`قيمة بلا شرح: ${scope} «${field.label}» = ${option.label}`);
      }
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`البناء سليم: ${pages.length} صفحة متوقعة، و${htmlFiles.length} ملف HTML بلا روابط داخلية مكسورة، و${options} خياراً لكل منها شرح.`);
