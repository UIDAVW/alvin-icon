// 语义层构建：给 291 个图标补别名 + 关键词，并做严格校验
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] || '.';
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, '_src', 'unzipped');

const iconsData = JSON.parse(fs.readFileSync(path.join(DIST, 'icons.json'), 'utf8'));
const curated = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'curated.json'), 'utf8'));

const fontDir = fs.readdirSync(SRC, { withFileTypes: true }).filter(d => d.isDirectory())[0].name;
const meta = JSON.parse(fs.readFileSync(path.join(SRC, fontDir, 'iconfont.json'), 'utf8'));
const cnName = new Map(meta.glyphs.map(g => [g.font_class, g.name]));

const names = new Set(Object.keys(iconsData.icons));
const problems = [];
const warnings = [];

// ---- 1. 关键词 ----
const KEY_STOP = new Set(['outlined', 'filled']);
const keywords = {};

for (const name of names) {
  const set = new Set();

  // 中文名（iconfont 里 283 个有）
  const zh = cnName.get(name);
  if (zh && /[\u4e00-\u9fa5]/.test(zh)) set.add(zh.trim().toLowerCase());

  // 英文名拆词
  const tokens = name.split(/[-_\s]+/).filter(t => t && !KEY_STOP.has(t.toLowerCase()));
  const base = tokens.join(' ').toLowerCase();
  if (base) set.add(base);
  const joined = tokens.join('').toLowerCase();
  if (joined !== base) set.add(joined);      // mindMap -> mindmap
  tokens.forEach(t => set.add(t.toLowerCase()));

  // 人工补充
  for (const k of (curated.keywords[name] || [])) set.add(String(k).toLowerCase());

  keywords[name] = [...set];
}

// 未知的 curated.keywords 键（写错了要报出来）
for (const k of Object.keys(curated.keywords)) {
  if (!names.has(k)) problems.push({ type: 'keywords', key: k, issue: '图标不存在，关键词被丢弃' });
}

// ---- 2. 别名 ----
const aliases = {};
for (const [alias, parent] of Object.entries(curated.aliases || {})) {
  const a = alias.trim();
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(a)) { problems.push({ type: 'alias', key: a, issue: '别名格式不合法' }); continue; }
  if (names.has(a)) { problems.push({ type: 'alias', key: a, issue: `与真实图标名冲突，已丢弃（指向 ${parent}）` }); continue; }
  if (aliases[a]) { problems.push({ type: 'alias', key: a, issue: '别名重复定义' }); continue; }
  if (!names.has(parent)) { problems.push({ type: 'alias', key: a, issue: `父图标 ${parent} 不存在，已丢弃` }); continue; }
  aliases[a] = { parent };
}

// ---- 3. 回写 icons.json ----
for (const name of names) iconsData.icons[name].keywords = keywords[name];
iconsData.aliases = aliases;
iconsData.info.total = names.size + Object.keys(aliases).length;

fs.writeFileSync(path.join(DIST, 'icons.json'), JSON.stringify(iconsData), 'utf8');
fs.writeFileSync(path.join(DIST, 'keywords.json'), JSON.stringify(keywords, null, 0), 'utf8');

// ---- 4. 别名搜索兜底：别名的关键词继承父图标 ----
const aliasKeywords = {};
for (const [a, v] of Object.entries(aliases)) aliasKeywords[a] = keywords[v.parent] || [];

const report = {
  canonicalIcons: names.size,
  aliases: Object.keys(aliases).length,
  totalResolvable: names.size + Object.keys(aliases).length,
  iconsWithKeyword: Object.values(keywords).filter(v => v.length).length,
  avgKeywords: +(Object.values(keywords).reduce((s, v) => s + v.length, 0) / names.size).toFixed(2),
  problems,
  warnings
};
fs.writeFileSync(path.join(DIST, 'semantic-report.json'), JSON.stringify({ ...report, aliasKeywords }, null, 2), 'utf8');

console.log(JSON.stringify(report, null, 2));
