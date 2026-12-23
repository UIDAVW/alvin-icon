// 从 iconfont 导出包构建 alvin-icon 图标集
// 输入：_src/unzipped/<font_dir>/iconfont.js + iconfont.json
// 输出：dist/icons.json (IconifyJSON) + dist/svg/*.svg + dist/report.json
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] || '.';
const SRC_DIR = path.join(ROOT, '_src', 'unzipped');
const DIST = path.join(ROOT, 'dist');
const PREFIX = process.env.ICON_PREFIX || 'alvin';

const fontDir = fs.readdirSync(SRC_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory()).map(d => d.name)[0];
if (!fontDir) throw new Error('找不到 iconfont 导出目录');
const base = path.join(SRC_DIR, fontDir);

const jsRaw = fs.readFileSync(path.join(base, 'iconfont.js'), 'utf8');
const metaRaw = fs.readFileSync(path.join(base, 'iconfont.json'), 'utf8');
const meta = JSON.parse(metaRaw);

// 1. 取出雪碧图字符串
const m = jsRaw.match(/window\._iconfont_svg_string_\d+\s*=\s*'([\s\S]*?)'\s*[,;]/);
if (!m) throw new Error('iconfont.js 结构不符预期，无法提取雪碧图');
const sprite = m[1];

// 2. 拆 symbol
const symbols = [...sprite.matchAll(/<symbol\s+id="([^"]+)"\s+viewBox="([^"]+)"\s*>([\s\S]*?)<\/symbol>/g)];
if (!symbols.length) throw new Error('未解析到任何 <symbol>');

const glyphByClass = new Map(meta.glyphs.map(g => [g.font_class, g]));

fs.mkdirSync(DIST, { recursive: true });
const svgDir = path.join(DIST, 'svg');
fs.rmSync(svgDir, { recursive: true, force: true });
fs.mkdirSync(svgDir, { recursive: true });

const icons = {};
const problems = [];
const multiColorIcons = [];
let sizeSum = 0;

for (const [, name, viewBox, innerRaw] of symbols) {
  const vb = viewBox.trim().split(/\s+/).map(Number);
  const width = vb[2], height = vb[3];
  if (!width || !height) { problems.push({ name, issue: 'viewBox 异常:' + viewBox }); continue; }
  if (vb[0] !== 0 || vb[1] !== 0) problems.push({ name, issue: 'viewBox 原点非 0:' + viewBox });

  // 颜色统一：无色→补 currentColor；单色→改 currentColor；多色品牌图标→原样保留
  let inner = innerRaw.trim();
  if (!inner) { problems.push({ name, issue: '空 body' }); continue; }

  const fills = [...new Set(inner.match(/fill="[^"]*"/g) || [])];
  let multiColor = false;
  if (fills.length === 0) {
    inner = inner.replace(/<path/g, '<path fill="currentColor"');
  } else if (fills.length === 1) {
    const val = fills[0].slice(6, -1).toLowerCase();
    if (val === 'none' || val === 'transparent') {
      inner = inner.replace(/stroke="[^"]*"/g, 'stroke="currentColor"');
    } else {
      inner = inner.replace(/fill="[^"]*"/g, 'fill="currentColor"');
    }
  } else {
    multiColor = true;
    multiColorIcons.push(name);
  }

  icons[name] = { body: inner, width, height };
  sizeSum += inner.length;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1em" height="1em" fill="currentColor">${inner}</svg>`;
  fs.writeFileSync(path.join(svgDir, `${name}.svg`), svg, 'utf8');

  const g = glyphByClass.get(name);
  if (!g) problems.push({ name, issue: 'iconfont.json 中无对应 font_class' });
}

// 3. 检查 iconfont.json 里有但雪碧图里没有的
for (const g of meta.glyphs) {
  if (!icons[g.font_class]) problems.push({ name: g.font_class, issue: '在 iconfont.json 中存在但雪碧图缺失' });
}

const widths = [...new Set(Object.values(icons).map(i => `${i.width}x${i.height}`))];
const data = {
  prefix: PREFIX,
  info: {
    name: 'Alvin Icon',
    total: Object.keys(icons).length,
    author: { name: 'Alvin', url: '' },
    license: { title: '', spdx: '', url: '' },
    source: `iconfont 项目「${meta.name}」`,
    note: meta.description || '',
  },
  lastModified: Math.floor(Date.now() / 1000),
  width: Number(widths[0].split('x')[0]) || 1024,
  height: Number(widths[0].split('x')[1]) || 1024,
  icons,
};

fs.writeFileSync(path.join(DIST, 'icons.json'), JSON.stringify(data), 'utf8');

const report = {
  prefix: PREFIX,
  source: `iconfont 项目「${meta.name}」(id ${meta.id})`,
  parsedSymbols: symbols.length,
  builtIcons: Object.keys(icons).length,
  glyphsInMeta: meta.glyphs.length,
  viewBoxVariants: widths,
  multiColorIcons,
  avgBodyBytes: Math.round(sizeSum / Object.keys(icons).length),
  iconsJsonKB: Math.round(fs.statSync(path.join(DIST, 'icons.json')).size / 1024),
  problems,
};
fs.writeFileSync(path.join(DIST, 'report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log(JSON.stringify({ ...report, problems: report.problems.length }, null, 2));
if (report.problems.length) {
  console.log('\n--- problems ---');
  report.problems.forEach(p => console.log(`${p.name}: ${p.issue}`));
}
