// alvin-icon v2 构建：源文件 → SVG + icons.json + 打样页 + 几何自检
// 用法：node tools/build-v2.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS, CATEGORIES, VIEWBOX, STROKE } from '../v2/icons.source.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'v2');
const SVG_DIR = path.join(OUT, 'svg');
const DIST = path.join(ROOT, 'dist-v2');

fs.rmSync(SVG_DIR, { recursive: true, force: true });
fs.mkdirSync(SVG_DIR, { recursive: true });
fs.mkdirSync(DIST, { recursive: true });

const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" fill="none" stroke="currentColor" ` +
  `stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="bevel">${body}</svg>`;

// ─────────── 1. 写 SVG ───────────
for (const icon of ICONS) {
  fs.writeFileSync(path.join(SVG_DIR, `${icon.name}.svg`), wrap(icon.body) + '\n', 'utf8');
}

// ─────────── 2. 几何自检 ───────────
const problems = [];
const ALLOWED_TAGS = /^<(path|circle|line|rect)\b/g;
for (const icon of ICONS) {
  const where = icon.name;
  const b = icon.body;

  // 元素白名单
  const tags = [...b.matchAll(/<([a-zA-Z]+)/g)].map(m => m[1]);
  const bad = tags.filter(t => !['path', 'circle', 'line', 'rect'].includes(t));
  if (bad.length) problems.push(`${where}: 用了不允许的元素 ${bad.join(',')}`);

  // 禁止项
  if (/fill="/.test(b)) problems.push(`${where}: body 里出现 fill=，stroke 体系不该有填充`);
  if (/transform=|<style|stroke-dasharray|gradient/.test(b)) problems.push(`${where}: 出现 transform/style/dash/gradient`);
  if (tags.length === 0) problems.push(`${where}: body 为空`);
  if (tags.length > 8) problems.push(`${where}: 元素数 ${tags.length} > 8，24px 下会糊`);

  // 坐标粗筛：d 里的数字不得越界
  const nums = [...(b.match(/d="([^"]*)"/g) || []).map(s => s.slice(3, -1)).join(' ').matchAll(/-?\d+(\.\d+)?/g)].map(m => +m[0]);
  const over = nums.filter(n => n > 24 || n < -12);
  if (over.length) problems.push(`${where}: 坐标越界 ${over.slice(0, 3).join(',')}`);

  // 语义元数据
  if (!CATEGORIES[icon.category]) problems.push(`${where}: 未知分类 ${icon.category}`);
  if (!icon.zh || icon.zh.length < 2) problems.push(`${where}: 中文关键词少于 2 个`);
  if (!icon.en || icon.en.length < 1) problems.push(`${where}: 缺英文关键词`);
  if (b.length > 700) problems.push(`${where}: body ${b.length} 字节，细节过多`);
}

// 重名 / 别名冲突检查
const nameSet = new Set();
for (const i of ICONS) {
  if (nameSet.has(i.name)) problems.push(`${i.name}: 图标名重复`);
  nameSet.add(i.name);
}
const aliasMap = {};
for (const i of ICONS) {
  for (const a of i.aliases || []) {
    if (nameSet.has(a)) problems.push(`别名 ${a}: 与真名冲突`);
    if (aliasMap[a]) problems.push(`别名 ${a}: 重复定义`);
    aliasMap[a] = { parent: i.name };
  }
}

// ─────────── 3. 生成 icons.json ───────────
const icons = {};
for (const i of ICONS) {
  icons[i.name] = {
    body: i.body,
    width: 24,
    height: 24,
    category: i.category,
    keywords: [...new Set([...(i.zh || []), ...(i.en || []), i.name])]
  };
}

const data = {
  prefix: 'alvin',
  info: {
    name: 'Alvin Icon v2',
    total: ICONS.length,
    author: { name: 'Alvin', url: 'https://github.com/UIDAVW' },
    license: { title: '原创作品，保留所有权利', spdx: 'UNLICENSED', url: '' },
    source: '自绘（stroke 体系）',
    note: '24 网格 / 1.5 线宽 / round cap / bevel join'
  },
  lastModified: Math.floor(Date.now() / 1000),
  width: 24,
  height: 24,
  categories: CATEGORIES,
  icons,
  aliases: aliasMap
};
fs.writeFileSync(path.join(DIST, 'icons.json'), JSON.stringify(data), 'utf8');

// ─────────── 4. v1 旧名映射 ───────────
let legacy = { mapped: {}, unmapped: [] };
try {
  const v1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'icons.json'), 'utf8'));
  const v1names = Object.keys(v1.icons);
  const overrides = {
    'lock-outlined': 'lock', 'delete-outlined': 'delete', 'edit-outlined': 'edit',
    'search-outlined': 'search', 'settings-outlined': 'settings', 'refresh-outlined': 'refresh',
    'close-outlined': 'close', 'menu-fold-outlined': 'menu', 'arrow-left-outlined': 'back'
  };
  for (const n of v1names) {
    const stripped = n.replace(/-(outlined|filled)$/, '');
    const target = overrides[n] || (icons[stripped] ? stripped : null);
    if (target && icons[target]) legacy.mapped[n] = target;
    else legacy.unmapped.push(n);
  }
} catch { /* 没有 v1 就跳过 */ }
fs.writeFileSync(path.join(DIST, 'legacy-map.json'), JSON.stringify(legacy, null, 2), 'utf8');

// ─────────── 5. 打样页 ───────────
const demo = (name, px = 56, color = '#111') => {
  const i = ICONS.find(x => x.name === name);
  if (!i) return '';
  return `<div class="demo"><svg viewBox="${VIEWBOX}" width="${px}" height="${px}" fill="none" stroke="${color}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="bevel">${i.body}</svg></div>`;
};

const MARKS = [
  { t: '记号 1｜45° 切角', d: '所有转角自动切成 45° 斜切，不用手画圆角。改线宽时切角自动跟着变。',
    demo: `<svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" stroke-linejoin="bevel"><path d="M5 5h14v14H5z"/></svg>` },
  { t: '记号 2｜识别框四角', d: '四个 L 形角标围出检测区。凡"AI 识别 / 目标检测"类图标都带它，形成领域语言。', demo: demo('detection-box') },
  { t: '记号 3｜双波纹', d: '两道同心弧表示"感知 / 信号 / 在线"。摄像头、传感器、路由器共用这一个符号。', demo: demo('sensor') },
  { t: '记号 4｜恒定断口', d: '元素叠加处留 1.5px 缺口，避免小尺寸粘连。只在叠加处留，不是到处挖。', demo: demo('cctv-camera') },
  { t: '记号 5｜单层负形', d: '需要"挖空"时断开路径（如锁孔），不用白色填充——保证换色不破裂。', demo: demo('lock') }
];

const byCat = {};
for (const i of ICONS) (byCat[i.category] ||= []).push(i);

const sections = Object.entries(CATEGORIES).map(([key, label]) => {
  const list = byCat[key] || [];
  if (!list.length) return '';
  const cards = list.map(i => `
    <div class="card">
      <div class="row">
        ${[24, 32, 48].map(px => `<svg viewBox="${VIEWBOX}" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="bevel">${i.body}</svg>`).join('')}
      </div>
      <div class="n">${i.name}</div>
      <div class="k">${(i.zh || []).slice(0, 3).join(' · ')}</div>
    </div>`).join('');
  return `<h2>${label} <span class="cnt">${list.length}</span></h2><div class="grid">${cards}</div>`;
}).join('');

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>alvin-icon v2 打样</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#fff;color:#111;font:14px/1.5 -apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;padding:40px 48px}
  h1{font-size:26px;font-weight:650;letter-spacing:-.5px}
  .sub{color:#6b7280;font-size:13px;margin-top:6px}
  .badge{display:inline-block;background:#111;color:#fff;font-size:11px;padding:2px 8px;border-radius:20px;vertical-align:3px;margin-left:8px}
  .ok{background:#0f7b3f}
  .bad{background:#b42318}
  h2{font-size:15px;font-weight:600;margin:34px 0 14px;padding-bottom:8px;border-bottom:1px solid #e5e7eb}
  .cnt{color:#9ca3af;font-weight:400;font-size:12px}
  .marks{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:18px}
  .mark{border:1px solid #e5e7eb;border-radius:10px;padding:14px}
  .mark .demo{display:flex;align-items:center;justify-content:center;height:70px;color:#111}
  .mark .t{font-size:12px;font-weight:600;margin-top:10px}
  .mark .d{font-size:11px;color:#6b7280;margin-top:4px;line-height:1.45}
  .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}
  .card{border:1px solid #eceef1;border-radius:10px;padding:12px 10px 10px;text-align:center}
  .row{display:flex;align-items:center;justify-content:center;gap:4px;height:52px;color:#111}
  .n{font:11px/1.3 ui-monospace,Menlo,monospace;color:#111;margin-top:8px;word-break:break-all}
  .k{font-size:10px;color:#9ca3af;margin-top:2px}
  .dark{margin-top:34px;background:#0d1117;border-radius:12px;padding:20px 24px;display:flex;align-items:center;gap:26px}
  .dark .lbl{color:#8b949e;font-size:11px}
  .dark svg{color:#e6edf3}
  .row16{display:flex;flex-wrap:wrap;gap:16px;align-items:center;border:1px solid #eceef1;border-radius:10px;padding:16px 18px}
  .row16 svg{color:#111}
  footer{margin-top:26px;color:#9ca3af;font-size:11px}
</style></head><body>

<h1>alvin-icon v2 <span class="badge ${problems.length ? 'bad' : 'ok'}">${problems.length ? problems.length + ' 项待修' : '几何自检全绿'}</span></h1>
<div class="sub">24 网格 · stroke 1.5 · round cap · bevel join · 只用 0/45/90 度 · ${ICONS.length} 个图标 · 6 个分类</div>

<h2>五个品牌记号（这就是"设计点"）</h2>
<div class="marks">${MARKS.map(m => `<div class="mark">${m.demo}<div class="t">${m.t}</div><div class="d">${m.d}</div></div>`).join('')}</div>

${sections}

<div class="dark">
  <span class="lbl">深色背景<br>check</span>
  ${ICONS.slice(0, 12).map(i => `<svg viewBox="${VIEWBOX}" width="32" height="32" fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="bevel">${i.body}</svg>`).join('')}
</div>

<h2>16px 回归（最小可用尺寸，线宽降到 1.25）</h2>
<div class="row16">
  ${ICONS.map(i => `<svg viewBox="${VIEWBOX}" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="bevel">${i.body}</svg>`).join('')}
</div>

<footer>生成时间 ${new Date().toLocaleString('zh-CN')} · 线宽三档 1.25 / 1.5 / 2.0 由渲染参数控制，本页展示 1.5（16px 段用 1.25）</footer>
</body></html>`;

fs.writeFileSync(path.join(OUT, 'contact-sheet.html'), html, 'utf8');

// ─────────── 6. 报告 ───────────
const report = {
  icons: ICONS.length,
  aliases: Object.keys(aliasMap).length,
  categories: Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, v.length])),
  avgKeywords: +(ICONS.reduce((s, i) => s + new Set([...i.zh, ...i.en]).size, 0) / ICONS.length).toFixed(2),
  legacyMapped: Object.keys(legacy.mapped).length,
  legacyUnmapped: legacy.unmapped.length,
  problems
};
fs.writeFileSync(path.join(DIST, 'report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log(JSON.stringify(report, null, 2));
if (problems.length) {
  console.log('\n--- 待修 ---');
  problems.forEach(p => console.log('  ' + p));
  process.exit(1);
}
