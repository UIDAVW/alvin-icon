#!/usr/bin/env node
// Alvin Icon MCP Server —— 零依赖，stdio JSON-RPC
// 用法：
//   作为 MCP 服务： node server.mjs            （由客户端拉起）
//   写入项目规则： node server.mjs init         （在目标项目目录执行）
//   命令行搜索：   node server.mjs search 密码
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED = path.resolve(HERE, '..', 'dist', 'icons.json');

const REMOTE_URL = process.env.ALVIN_ICON_URL || '';
// 多源回退：任何一条通道活着就能取到数据（国内 jsDelivr 主域名常不可达，故 gcore 优先）
const REMOTE_URLS = (process.env.ALVIN_ICON_URLS || REMOTE_URL || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const CDN_ORDER = [
  'https://gcore.jsdelivr.net/gh/{repo}@main/dist/icons.json',
  'https://cdn.jsdelivr.net/gh/{repo}@main/dist/icons.json',
  'https://fastly.jsdelivr.net/gh/{repo}@main/dist/icons.json',
  'https://raw.githubusercontent.com/{repo}/main/dist/icons.json'
];
// 默认仓库：零配置也走公网取最新，网络不通才回退包内快照
const REPO = process.env.ALVIN_ICON_REPO || 'UIDAVW/alvin-icon';
const LOCAL_FILE = process.env.ALVIN_ICON_FILE || '';
const TTL = 5 * 60 * 1000;
const SERVER_INFO = { name: 'alvin-icon', version: '1.0.0' };

// ---------- 数据加载（远程优先，失败回退本地内置） ----------
let cache = { data: null, at: 0, source: 'none' };

async function loadData(force = false) {
  const now = Date.now();
  if (!force && cache.data && now - cache.at < TTL) return cache.data;

  const tryFile = (p) => {
    if (!p || !fs.existsSync(p)) return null;
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
  };

  // 1) 显式本地文件
  let d = tryFile(LOCAL_FILE);
  if (d) { cache = { data: d, at: now, source: 'local-file' }; return d; }

  // 2) 远程（多源 ×2 轮，带时间戳绕缓存）
  const urls = REMOTE_URLS.length
    ? REMOTE_URLS
    : (REPO ? CDN_ORDER.map(t => t.replace('{repo}', REPO)) : []);

  for (let round = 0; round < 2; round++) {
    for (const base of urls) {
      try {
        const url = base + (base.includes('?') ? '&' : '?') + 't=' + now + '&r=' + round;
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (res.ok) {
          d = await res.json();
          if (d && d.icons) {
            cache = { data: d, at: now, source: new URL(base).host };
            return d;
          }
        }
      } catch { /* 下一个源 */ }
    }
    if (urls.length) await new Promise(r => setTimeout(r, 500));
  }

  // 3) 内置兜底
  d = tryFile(BUNDLED);
  if (d) { cache = { data: d, at: now, source: 'bundled' }; return d; }
  throw new Error('无法加载图标数据：远程失败且本地内置文件缺失');
}

function aliasMap(data) { return data.aliases || {}; }

function resolveName(data, name) {
  const n = String(name || '').trim();
  if (data.icons[n]) return { name: n, via: 'canonical' };
  const a = aliasMap(data)[n];
  if (a && data.icons[a.parent]) return { name: a.parent, via: 'alias:' + n };
  return null;
}

function iconKeywords(data, name) {
  const r = resolveName(data, name);
  if (!r) return [];
  return data.icons[r.name].keywords || [];
}

// ---------- 工具实现 ----------
function listIcons(data, { limit = 50, offset = 0, group = '', query = '' } = {}) {
  let names = Object.keys(data.icons);
  if (group === 'outlined') names = names.filter(n => n.endsWith('-outlined'));
  else if (group === 'filled') names = names.filter(n => n.endsWith('-filled'));
  else if (group === 'alias') names = Object.keys(aliasMap(data));
  if (query) names = names.filter(n => n.includes(String(query).toLowerCase()));
  const total = names.length;
  const page = names.slice(offset, offset + limit);
  return {
    total,
    offset,
    limit,
    hasMore: offset + limit < total,
    icons: page.map(n => ({
      name: n,
      keywords: data.icons[n]?.keywords?.slice(0, 6) || [],
      aliases: Object.entries(aliasMap(data)).filter(([, v]) => v.parent === n).map(([k]) => k)
    }))
  };
}

function searchIcons(data, { query, limit = 20 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { query: q, total: 0, results: [] };
  const am = aliasMap(data);
  const scored = [];

  for (const [name, icon] of Object.entries(data.icons)) {
    let score = 0;
    const n = name.toLowerCase();
    if (n === q) score = 100;
    else if (n.startsWith(q)) score = 80;
    else if (n.includes(q)) score = 60;
    for (const k of icon.keywords || []) {
      const kk = String(k).toLowerCase();
      if (kk === q) score = Math.max(score, 90);
      else if (kk.includes(q) || q.includes(kk)) score = Math.max(score, 50);
    }
    if (score) scored.push({ name, score, keywords: icon.keywords || [] });
  }
  for (const [alias, v] of Object.entries(am)) {
    const a = alias.toLowerCase();
    let score = 0;
    if (a === q) score = 95;
    else if (a.includes(q) || q.includes(a)) score = 55;
    if (score && data.icons[v.parent]) scored.push({ name: v.parent, alias, score, keywords: data.icons[v.parent].keywords || [] });
  }

  const seen = new Map();
  for (const r of scored) {
    const cur = seen.get(r.name);
    if (!cur || r.score > cur.score) seen.set(r.name, r);
  }
  const results = [...seen.values()].sort((a, b) => b.score - a.score).slice(0, limit)
    .map(r => ({ name: r.name, alias: r.alias || null, score: r.score, keywords: r.keywords.slice(0, 6) }));
  return { query: q, total: results.length, results };
}

function getIcon(data, { name, size = 24, color = 'currentColor' } = {}) {
  const r = resolveName(data, name);
  if (!r) {
    const near = searchIcons(data, { query: name, limit: 5 }).results.map(x => x.name);
    return { found: false, requested: name, hint: near.length ? '你是不是要：' + near.join(', ') : '没有相近图标' };
  }
  const icon = data.icons[r.name];
  const w = icon.width || 1024, h = icon.height || 1024;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" fill="${color}">${icon.body}</svg>`;
  return {
    found: true,
    requested: name,
    name: r.name,
    resolvedVia: r.via,
    width: w,
    height: h,
    svg,
    react: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width={${size}} height={${size}} fill="${color}" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(icon.body)} }} />`,
    keywords: icon.keywords || []
  };
}

function setInfo(data) {
  return {
    prefix: data.prefix,
    total: Object.keys(data.icons).length,
    aliases: Object.keys(aliasMap(data)).length,
    lastModified: data.lastModified,
    lastModifiedISO: data.lastModified ? new Date(data.lastModified * 1000).toISOString() : null,
    loadedFrom: cache.source,
    info: data.info || {}
  };
}

const TOOLS = [
  {
    name: 'search_icons',
    description: '按关键词搜索图标（支持中英文、别名）。例："密码"、"用户"、"delete"、"返回"。返回图标名 + 关键词。',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '搜索词，中英文均可' },
        limit: { type: 'number', description: '返回数量，默认 20' }
      },
      required: ['query']
    }
  },
  {
    name: 'get_icon',
    description: '按名字取单个图标的 SVG 代码。名字必须是 search_icons 或 list_icons 返回过的，禁止自行编造。',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '图标名，如 arrow-left-outlined 或别名 password' },
        size: { type: 'number', description: '尺寸 px，默认 24' },
        color: { type: 'string', description: '颜色，默认 currentColor（跟随文字色）' }
      },
      required: ['name']
    }
  },
  {
    name: 'list_icons',
    description: '分页浏览全部图标清单，可按 outlined / filled / alias 分组过滤。',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: '每页数量，默认 50' },
        offset: { type: 'number', description: '起始偏移，默认 0' },
        group: { type: 'string', enum: ['', 'outlined', 'filled', 'alias'], description: '分组过滤' },
        query: { type: 'string', description: '按名字子串过滤' }
      }
    }
  },
  {
    name: 'get_icon_set_info',
    description: '获取这套图标集的元信息：总数、别名数、最后更新时间、数据来源。',
    inputSchema: { type: 'object', properties: {} }
  }
];

// ---------- MCP 协议 ----------
function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}
function ok(id, result) { send({ jsonrpc: '2.0', id, result }); }
function err(id, code, message) { send({ jsonrpc: '2.0', id, error: { code, message } }); }

async function handle(msg) {
  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;

  if (method === 'initialize') {
    return ok(id, {
      protocolVersion: params?.protocolVersion || '2024-11-05',
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: 'Alvin Icon 图标集。用法：先 search_icons 找名字，再 get_icon 取 SVG；不要自行编造图标名。'
    });
  }
  if (method === 'notifications/initialized' || isNotification) return;
  if (method === 'ping') return ok(id, {});
  if (method === 'tools/list') return ok(id, { tools: TOOLS });

  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    try {
      const data = await loadData();
      let payload;
      if (name === 'search_icons') payload = searchIcons(data, args);
      else if (name === 'get_icon') payload = getIcon(data, args);
      else if (name === 'list_icons') payload = listIcons(data, args);
      else if (name === 'get_icon_set_info') payload = setInfo(data);
      else return err(id, -32601, '未知工具: ' + name);
      return ok(id, { content: [{ type: 'text', text: JSON.stringify(payload) }] });
    } catch (e) {
      return ok(id, { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }], isError: true });
    }
  }
  if (!isNotification) err(id, -32601, '未知方法: ' + method);
}

// ---------- CLI 辅助 ----------
const RULE_BODY = `# 图标使用规则（Alvin Icon）

本项目所有图标统一使用 **Alvin Icon** 图标集，禁止使用 Lucide / Element Plus / Ant Design 等默认图标。

- 图标总数 291，可引用名字 412（含别名），全部为 24px 网格单色图标。
- **禁止自行编造图标名。** 名字必须来自 search_icons / list_icons 的返回结果。

## 工作流

1. 需要图标时，先调用 MCP 工具 \`search_icons\`，用中文或英文关键词搜索（例："密码"、"删除"、"返回"）。
2. 选定后调用 \`get_icon\` 取 SVG，参数 \`color\` 保持默认 \`currentColor\`，让图标跟随文字颜色。
3. 把返回的 SVG 内联进组件。**不要**改成固定色值，**不要**拆掉 viewBox。
4. 搜不到时：换同义词再搜一次（如"密码"→"锁"）；仍然没有就告诉用户缺少该图标，不要用别的库替代。

## 常用别名

\`password\` 等价于 \`lock-outlined\`；\`delete\` 等价于 \`delete-outlined\`；\`back\` 等价于 \`left-outlined\`。

## 尺寸

默认 24px。小号 16px、大号 32px。线条图标请勿低于 16px，否则会糊。
`;

// 规则内容：优先读随包发布的 rules/alvin-icon.mdc（唯一真相源），缺失才用内置兜底
function ruleText() {
  const p = path.resolve(HERE, '..', 'rules', 'alvin-icon.mdc');
  try {
    const s = fs.readFileSync(p, 'utf8').trim();
    if (s.includes('alwaysApply')) return s;
  } catch {}
  return '---\ndescription: Alvin Icon 图标集使用规则\nglobs:\nalwaysApply: true\n---\n\n' + RULE_BODY;
}

// Cursor 的 .mdc 要 frontmatter；CLAUDE.md 不要
const stripFront = (s) => s.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();

async function main() {
  const arg = process.argv[2];

  if (arg === 'init') {
    const rule = ruleText();
    const target = path.resolve(process.cwd(), '.cursor', 'rules');
    fs.mkdirSync(target, { recursive: true });
    const f = path.join(target, 'alvin-icon.mdc');
    fs.writeFileSync(f, rule + '\n', 'utf8');
    fs.writeFileSync(path.resolve(process.cwd(), 'CLAUDE.md'), stripFront(rule) + '\n', 'utf8');
    console.log('已写入规则：\n  ' + f + '\n  ' + path.resolve(process.cwd(), 'CLAUDE.md'));
    return;
  }

  if (arg === 'search') {
    const data = await loadData(true);
    console.log(JSON.stringify(searchIcons(data, { query: process.argv[3] || '', limit: 10 }), null, 2));
    return;
  }
  if (arg === 'info') {
    const data = await loadData(true);
    console.log(JSON.stringify(setInfo(data), null, 2));
    return;
  }

  // stdio server
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      handle(msg).catch(e => { if (msg.id != null) err(msg.id, -32603, e.message); });
    }
  });
  process.stdin.on('end', () => process.exit(0));
}

main().catch(e => { console.error('启动失败:', e.message); process.exit(1); });
