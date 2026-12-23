#!/usr/bin/env node
// 线上实测：真的从公网拉一次，验证同事那边能跑通（不是纸上通）
// 用法：node tools/verify-online.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = process.env.ALVIN_ICON_REPO || 'UIDAVW/alvin-icon';
const LOCAL = path.join(ROOT, 'dist', 'icons.json');

const UNITS = ['gcore.jsdelivr.net', 'cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'raw.githubusercontent.com'];
const urls = UNITS.map(h => h === 'raw.githubusercontent.com'
  ? `https://${h}/${REPO}/main/dist/icons.json`
  : `https://${h}/gh/${REPO}@main/dist/icons.json`);

const results = [];
const rec = (ok, name, detail) => {
  results.push({ ok, name, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  →  ' + detail : ''}`);
};

const local = JSON.parse(fs.readFileSync(LOCAL, 'utf8'));
const localNames = Object.keys(local.icons).length;
const localAliases = Object.keys(local.aliases || {}).length;

// ---------- 1) 四条公网通道逐个实测（每条试 2 次，抵消瞬断噪音） ----------
let reachable = [];
const fetchRetry = async (u, tries = 2) => {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fetch(u, { signal: AbortSignal.timeout(25000) }); }
    catch (e) { last = e; if (i + 1 < tries) await new Promise(r => setTimeout(r, 800)); }
  }
  throw last;
};
for (const u of urls) {
  const t0 = Date.now();
  try {
    const res = await fetchRetry(u);
    const ms = Date.now() - t0;
    if (!res.ok) { rec(false, `公网可达 ${new URL(u).host}`, `HTTP ${res.status}`); continue; }
    const text = await res.text();
    const d = JSON.parse(text);
    const n = Object.keys(d.icons || {}).length;
    const a = Object.keys(d.aliases || {}).length;
    const ok = n === localNames && a === localAliases;
    rec(ok, `公网可达 ${new URL(u).host}`, `HTTP 200, ${(text.length / 1024).toFixed(1)}KB, ${n} icons / ${a} aliases, ${ms}ms`);
    if (ok) reachable.push(u);
  } catch (e) {
    rec(false, `公网可达 ${new URL(u).host}`, String(e.message || e).split('\n')[0]);
  }
}
rec(reachable.length > 0, '至少一条通道可用（容灾底线）', `${reachable.length}/${urls.length} 通`);

// ---------- 2) 线上内容 = 本地内容 ----------
if (reachable[0]) {
  const remote = await (await fetch(reachable[0], { signal: AbortSignal.timeout(25000) })).json();
  const sig = d => crypto.createHash('sha256')
    .update(Object.keys(d.icons).sort().map(k => k + '|' + d.icons[k].body).join(''))
    .digest('hex').slice(0, 16);
  const same = sig(remote) === sig(local);
  rec(same, '线上内容与本地一致', same ? `指纹 ${sig(local)}` : `线上 ${sig(remote)} ≠ 本地 ${sig(local)}`);
}

// ---------- 3) MCP 走公网（不给本地文件，逼它上网） ----------
function startMcp(env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'mcp', 'server.mjs')], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, ...env }
  });
  let buf = '';
  const waiters = new Map();
  p.stdout.on('data', c => {
    buf += c.toString();
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      try {
        const m = JSON.parse(line);
        if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); }
      } catch {}
    }
  });
  let id = 0;
  const rpc = (method, params) => new Promise((resolve, reject) => {
    const myId = ++id;
    waiters.set(myId, resolve);
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: myId, method, params }) + '\n');
    setTimeout(() => { if (waiters.has(myId)) { waiters.delete(myId); reject(new Error(method + ' 超时')); } }, 30000);
  });
  const notify = (method, params) => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  return { p, rpc, notify };
}

const mcpEnv = { ALVIN_ICON_REPO: REPO, ALVIN_ICON_URL: '', ALVIN_ICON_URLS: '', ALVIN_ICON_FILE: '' };
delete mcpEnv.ALVIN_ICON_URL; delete mcpEnv.ALVIN_ICON_URLS; delete mcpEnv.ALVIN_ICON_FILE;
const { p: srv, rpc, notify } = startMcp(mcpEnv);

try {
  const init = await rpc('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'verify-online', version: '1.0.0' }
  });
  rec(!!init.result?.serverInfo, 'MCP 握手（公网数据源）', init.result?.serverInfo?.name + ' v' + init.result?.serverInfo?.version);
  notify('notifications/initialized', {});

  const list = await rpc('tools/list', {});
  const names = (list.result?.tools || []).map(t => t.name).sort();
  rec(names.length === 4, 'MCP 工具齐全', names.join(', '));

  const info = await rpc('tools/call', { name: 'get_icon_set_info', arguments: {} });
  const infoTxt = info.result?.content?.[0]?.text || '{}';
  const infoObj = JSON.parse(infoTxt);
  const remoteLoaded = !['bundled', 'local-file', 'none'].includes(infoObj.loadedFrom);
  rec(remoteLoaded, 'MCP 真的从公网取数（没用本地兜底）', `loadedFrom=${infoObj.loadedFrom}, ${infoObj.total} icons`);

  const s = await rpc('tools/call', { name: 'search_icons', arguments: { query: '密码' } });
  const sObj = JSON.parse(s.result?.content?.[0]?.text || '{}');
  const hit = (sObj.results || []).map(r => r.name);
  rec(hit.includes('lock-outlined'), '「密码」能搜到 lock-outlined', hit.slice(0, 3).join(', ') || '无结果');

  const g = await rpc('tools/call', { name: 'get_icon', arguments: { name: 'password' } });
  const gObj = JSON.parse(g.result?.content?.[0]?.text || '{}');
  rec(gObj.found && gObj.name === 'lock-outlined' && /currentColor/.test(gObj.svg || ''),
    '别名 password 可直接取图', gObj.found ? `${gObj.name} via ${gObj.resolvedVia}` : '未找到');

  const bad = await rpc('tools/call', { name: 'get_icon', arguments: { name: 'totally-fake-icon-9999' } });
  const badObj = JSON.parse(bad.result?.content?.[0]?.text || '{}');
  rec(badObj.found === false, '编造的名字被拒绝', badObj.hint || '');
} catch (e) {
  rec(false, 'MCP 线上链路', String(e.message || e).split('\n')[0]);
} finally {
  srv.kill();
}

// ---------- 汇总 ----------
const pass = results.filter(r => r.ok).length;
console.log('');
console.log(`线上实测：${pass}/${results.length} 通过`);
console.log(`分发地址（首选）：${urls[0]}`);
fs.writeFileSync(path.join(ROOT, 'dist', 'verify-online.json'),
  JSON.stringify({ at: new Date().toISOString(), repo: REPO, urls, pass, total: results.length, results }, null, 2));
if (pass !== results.length) process.exit(1);
