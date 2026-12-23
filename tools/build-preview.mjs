// 生成图标浏览页：注入 icons.json 与 logo，输出单文件 index.html
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const data = fs.readFileSync(path.join(ROOT, 'dist', 'icons.json'), 'utf8');
let logo = fs.readFileSync(path.join(ROOT, '_src', 'alvin-logo.svg'), 'utf8');

// 剥掉 XML 声明 / DOCTYPE，只留 <svg>...</svg>，并去掉尺寸让 CSS 控制
logo = logo
  .replace(/<\?xml[\s\S]*?\?>/g, '')
  .replace(/<!DOCTYPE[\s\S]*?>/g, '')
  .trim();
const m = logo.match(/<svg[^>]*>/);
if (!m) throw new Error('logo 解析失败');
const openTag = m[0]
  .replace(/\swidth="[^"]*"/g, '')
  .replace(/\sheight="[^"]*"/g, '')
  .replace(/<svg/, '<svg preserveAspectRatio="xMidYMid meet"');
logo = logo.replace(m[0], openTag);

const tpl = fs.readFileSync(path.join(ROOT, 'preview', 'template.html'), 'utf8');

// 防止 JSON 里的 </script> 截断脚本
const safe = data.replace(/<\/script/gi, '<\\/script');
const html = tpl
  .replace('__ICONS__', safe)
  .replace('__LOGO__', logo);

fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
const out = path.join(ROOT, 'preview', 'index.html');
fs.writeFileSync(out, html, 'utf8');

console.log(JSON.stringify({
  out,
  kb: Math.round(Buffer.byteLength(html) / 1024),
  icons: Object.keys(JSON.parse(data).icons).length,
  logoKb: Math.round(Buffer.byteLength(logo) / 1024),
  placeholdersLeft: (html.match(/__ICONS__|__LOGO__/g) || []).length
}, null, 2));
