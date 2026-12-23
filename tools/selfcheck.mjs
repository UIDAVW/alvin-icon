// 端到端自检：数据结构 + SVG 有效性 + MCP 协议握手 + 工具调用 + 检索命中率
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const results = [];
const t = (name, fn) => {
  try { const info = fn(); results.push({ name, pass: true, info }); }
  catch (e) { results.push({ name, pass: false, info: e.message }); }
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'icons.json'), 'utf8'));
const names = Object.keys(data.icons);
const aliases = data.aliases || {};

// ---------- 1. 数据结构 ----------
t('图标数量 = 291', () => { assert(names.length === 291, `实际 ${names.length}`); return `${names.length} 个`; });

t('每个图标都有 body/width/height', () => {
  const bad = names.filter(n => !data.icons[n].body || !data.icons[n].width || !data.icons[n].height);
  assert(bad.length === 0, '缺失: ' + bad.join(','));
  return '全部完整';
});

t('每个图标都有中文或英文关键词', () => {
  const bad = names.filter(n => !(data.icons[n].keywords || []).length);
  assert(bad.length === 0, '无关键词: ' + bad.slice(0, 5).join(','));
  const avg = (names.reduce((s, n) => s + data.icons[n].keywords.length, 0) / names.length).toFixed(2);
  return `0 缺失，平均 ${avg} 个/图标`;
});

t('别名全部指向存在的父图标', () => {
  const bad = Object.entries(aliases).filter(([, v]) => !data.icons[v.parent]);
  assert(bad.length === 0, '断链: ' + bad.map(b => b[0]).join(','));
  return `${Object.keys(aliases).length} 个别名全部有效`;
});

t('别名不与真名冲突', () => {
  const bad = Object.keys(aliases).filter(a => data.icons[a]);
  assert(bad.length === 0, '冲突: ' + bad.join(','));
  return '无冲突';
});

// ---------- 2. SVG 有效性 ----------
t('291 个 SVG body 标签闭合正常', () => {
  const bad = [];
  for (const n of names) {
    const b = data.icons[n].body;
    const open = (b.match(/<(?![\/!])[a-zA-Z]/g) || []).length;
    const close = (b.match(/<\/[a-zA-Z]/g) || []).length + (b.match(/\/>/g) || []).length;
    if (open !== close) bad.push(n);
    if (!/^<[a-zA-Z]/.test(b.trim())) bad.push(n);
  }
  assert(bad.length === 0, '异常: ' + bad.slice(0, 8).join(','));
  return '全部闭合';
});

t('单色图标全部可换色（currentColor）', () => {
  const multi = new Set(['google-chrome', 'excel-spreadsheet-outlined']);
  const bad = names.filter(n => !multi.has(n) && !/currentColor/.test(data.icons[n].body));
  assert(bad.length === 0, '未处理: ' + bad.slice(0, 8).join(','));
  return '289 个可主题化，2 个多色品牌图标保留原色';
});

t('独立 SVG 文件齐全', () => {
  const dir = path.join(ROOT, 'dist', 'svg');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  assert(files.length === 291, `实际 ${files.length} 个`);
  return `${files.length} 个 .svg`;
});

// ---------- 3. MCP 端到端 ----------
const child = spawn(process.execPath, [path.join(ROOT, 'mcp', 'server.mjs')], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, ALVIN_ICON_FILE: path.join(ROOT, 'dist', 'icons.json') }
});
let outBuf = '';
const pending = new Map();
let seq = 0;
child.stdout.setEncoding('utf8');
child.stdout.on('data', c => {
  outBuf += c;
  let i;
  while ((i = outBuf.indexOf('\n')) >= 0) {
    const line = outBuf.slice(0, i).trim(); outBuf = outBuf.slice(i + 1);
    if (!line) continue;
    try {
      const m = JSON.parse(line);
      if (m.id != null && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    } catch { /* ignore */ }
  }
});
let errBuf = '';
child.stderr.setEncoding('utf8');
child.stderr.on('data', c => { errBuf += c; });

const rpc = (method, params, timeout = 8000) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, resolve);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('超时: ' + method)); } }, timeout);
});
const call = async (name, args) => {
  const r = await rpc('tools/call', { name, arguments: args });
  const txt = r?.result?.content?.[0]?.text;
  return txt ? JSON.parse(txt) : r;
};

const asyncTests = [];
const at = (name, fn) => asyncTests.push({ name, fn });

at('MCP initialize 握手', async () => {
  const r = await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'selfcheck', version: '1' } });
  assert(r.result?.serverInfo?.name === 'alvin-icon', 'serverInfo 异常');
  assert(r.result?.capabilities?.tools, 'capabilities 缺 tools');
  return `protocol ${r.result.protocolVersion}`;
});

at('tools/list 返回 4 个工具', async () => {
  const r = await rpc('tools/list', {});
  const n = r.result.tools.map(x => x.name);
  assert(n.length === 4, '工具数 ' + n.length);
  for (const need of ['search_icons', 'get_icon', 'list_icons', 'get_icon_set_info']) assert(n.includes(need), '缺 ' + need);
  return n.join(', ');
});

at('搜「密码」必须命中 lock-outlined', async () => {
  const r = await call('search_icons', { query: '密码', limit: 5 });
  const hit = r.results.map(x => x.name);
  assert(hit.includes('lock-outlined'), '结果: ' + hit.join(','));
  return '命中 lock-outlined';
});

at('搜「删除」命中 delete-outlined', async () => {
  const r = await call('search_icons', { query: '删除', limit: 5 });
  assert(r.results.map(x => x.name).includes('delete-outlined'), '结果: ' + r.results.map(x => x.name).join(','));
  return '命中';
});

at('搜「用户」命中 user 系列', async () => {
  const r = await call('search_icons', { query: '用户', limit: 5 });
  assert(r.results.some(x => x.name.startsWith('user')), '结果: ' + r.results.map(x => x.name).join(','));
  return r.results[0].name;
});

at('用别名 password 取图', async () => {
  const r = await call('get_icon', { name: 'password' });
  assert(r.found === true, '未找到');
  assert(r.name === 'lock-outlined', '解析到 ' + r.name);
  assert(r.svg.startsWith('<svg') && r.svg.includes('</svg>'), 'SVG 不完整');
  return `password → ${r.name} (${r.svg.length} 字节)`;
});

at('编造的名字必须被拒绝并给相近建议', async () => {
  const r = await call('get_icon', { name: 'icon-xyz-not-exist' });
  assert(r.found === false, '竟然找到了');
  assert(typeof r.hint === 'string' && r.hint.length > 0, '没有建议');
  return r.hint.slice(0, 30);
});

at('list_icons 分页正确', async () => {
  const p1 = await call('list_icons', { limit: 10, offset: 0 });
  const p2 = await call('list_icons', { limit: 10, offset: 10 });
  assert(p1.icons.length === 10 && p2.icons.length === 10, '分页数量异常');
  assert(p1.icons[0].name !== p2.icons[0].name, '分页重复');
  assert(p1.total === 291, 'total ' + p1.total);
  return `total ${p1.total}，hasMore ${p1.hasMore}`;
});

at('list_icons 过滤 filled 组', async () => {
  const r = await call('list_icons', { group: 'filled', limit: 200 });
  assert(r.icons.every(x => x.name.endsWith('-filled')), '混入非 filled');
  return r.total + ' 个 filled';
});

at('get_icon_set_info 返回版本信息', async () => {
  const r = await call('get_icon_set_info', {});
  assert(r.total === 291, 'total ' + r.total);
  assert(r.lastModifiedISO, '缺时间戳');
  return `${r.total} 图标 / ${r.aliases} 别名 / ${r.lastModifiedISO.slice(0, 19)}`;
});

// ---------- 3.5 分发配置静态校验（防回归） ----------
t('默认仓库已内置（零配置走公网）', () => {
  const src = fs.readFileSync(path.join(ROOT, 'mcp', 'server.mjs'), 'utf8');
  assert(/ALVIN_ICON_REPO \|\| 'UIDAVW\/alvin-icon'/.test(src), '默认 REPO 未内置，同事装了也只会用旧快照');
  return "ALVIN_ICON_REPO || 'UIDAVW/alvin-icon'";
});

t('四条 CDN 回退地址齐全', () => {
  const src = fs.readFileSync(path.join(ROOT, 'mcp', 'server.mjs'), 'utf8');
  const hosts = ['gcore.jsdelivr.net', 'cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'raw.githubusercontent.com'];
  const miss = hosts.filter(h => !src.includes(h));
  assert(!miss.length, '缺少：' + miss.join(', '));
  return hosts.length + ' 条';
});

t('规则文件地址可用（无占位符）', () => {
  const md = fs.readFileSync(path.join(ROOT, 'rules', 'alvin-icon.mdc'), 'utf8');
  assert(!md.includes('<你的'), '规则里还留着占位符');
  assert(md.includes('UIDAVW/alvin-icon'), '规则里没有真实仓库地址');
  return 'OK';
});

// init 真跑一遍：同事落地时 AI 读到的就是这份
at('init 产出规则带 frontmatter 与公网地址', async () => {
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alvin-init-'));
  await new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'mcp', 'server.mjs'), 'init'], { cwd: dir, stdio: 'ignore' });
    p.on('exit', c => c === 0 ? resolve() : reject(new Error('init 退出码 ' + c)));
  });
  const mdc = fs.readFileSync(path.join(dir, '.cursor', 'rules', 'alvin-icon.mdc'), 'utf8');
  const claude = fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8');
  assert(/^---\r?\ndescription:/.test(mdc), '.mdc 缺 frontmatter，Cursor 不会自动生效');
  assert(mdc.includes('alwaysApply: true'), '.mdc 缺 alwaysApply');
  assert(mdc.includes('jsdelivr.net'), '.mdc 里没有公网清单地址');
  assert(!/^---/.test(claude), 'CLAUDE.md 不该带 frontmatter');
  assert(claude.includes('alvin-icon') || claude.includes('Alvin Icon'), 'CLAUDE.md 内容不对');
  fs.rmSync(dir, { recursive: true, force: true });
  return `.mdc ${mdc.length}B / CLAUDE.md ${claude.length}B`;
});

// ---------- 4. 检索命中率抽样（20 个高频词） ----------
at('20 个高频词检索命中率 ≥ 90%', async () => {
  const cases = [
    ['密码', 'lock-outlined'], ['删除', 'delete-outlined'], ['设置', 'settings-outlined'],
    ['用户', 'user'], ['搜索', 'search-outlined'], ['返回', 'arrow-left-outlined'],
    ['下载', 'download-outlined'], ['上传', 'upload-outlined'], ['警告', 'alert-outlined'],
    ['摄像头', 'camera-outlined'], ['数据库', 'database-filled'], ['服务器', 'server-outlined'],
    ['日历', 'calendar-outlined'], ['收藏', 'favorite-outlined'], ['全屏', 'full-screen'],
    ['刷新', 'refresh-outlined'], ['更多', 'more-outlined'], ['首页', 'home-outlined'],
    ['通知', 'notification-outlined'], ['导出', 'export-outlined']
  ];
  const miss = [];
  for (const [q, want] of cases) {
    const r = await call('search_icons', { query: q, limit: 8 });
    const hit = r.results.some(x => x.name.startsWith(want) || (x.alias || '').startsWith(want));
    if (!hit) miss.push(`${q}→${r.results.map(x => x.name).slice(0, 3).join('|')}`);
  }
  const rate = ((cases.length - miss.length) / cases.length * 100).toFixed(0);
  assert(rate >= 90, `命中率 ${rate}%，未命中: ${miss.join(' ; ')}`);
  return `${rate}%（${cases.length - miss.length}/${cases.length}）`;
});

// ---------- 执行 ----------
await (async () => {
  for (const { name, fn } of asyncTests) {
    try { const info = await fn(); results.push({ name, pass: true, info }); }
    catch (e) { results.push({ name, pass: false, info: e.message }); }
  }
  child.stdin.end();
  child.kill();

  const pass = results.filter(r => r.pass).length;
  const fail = results.length - pass;
  const pad = (s, n) => s + ' '.repeat(Math.max(0, n - [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0)));

  console.log('\n════════ Alvin Icon 自检报告 ════════');
  for (const r of results) {
    console.log(`${r.pass ? '✅' : '❌'}  ${pad(r.name, 34)} ${r.info}`);
  }
  console.log('────────────────────────────────────');
  console.log(`合计 ${results.length} 项：通过 ${pass}，失败 ${fail}`);
  if (errBuf.trim()) console.log('\n[server stderr]\n' + errBuf.trim());

  fs.writeFileSync(path.join(ROOT, 'dist', 'selfcheck.json'),
    JSON.stringify({ at: new Date().toISOString(), pass, fail, results }, null, 2), 'utf8');

  process.exit(fail ? 1 : 0);
})();
