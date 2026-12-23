# alvin-icon

Alvin 的设计系统图标库。**291 个图标，412 个可引用名字（含别名），单色可换色，带中英关键词。**

不是让你下载文件的——是让 AI 能直接调用的。同事配一次，以后你改图标，他们那边自动就是最新的。

> **想自己从 iconfont 的 zip 包开始，一步步搭出这套东西？** 看 **[搭建手册](docs/搭建手册.md)**——含全部踩坑记录和验收标准。

---

## 同事怎么用（三选一）

### ① 最轻：给 AI 一个网址

在 Cursor / Trae 的 Rules 里贴一句：

```
图标统一使用 Alvin Icon。清单地址（哪个通用哪个，依次回退）：
https://gcore.jsdelivr.net/gh/UIDAVW/alvin-icon@main/dist/icons.json
https://cdn.jsdelivr.net/gh/UIDAVW/alvin-icon@main/dist/icons.json
https://raw.githubusercontent.com/UIDAVW/alvin-icon/main/dist/icons.json
需要图标时先读该文件按 name 匹配，body 内联进组件，颜色用 currentColor。
禁止编造图标名。
```

### ② 推荐：配一个 MCP

**Cursor** → Settings → MCP → 添加：

```json
{
  "mcpServers": {
    "alvin-icon": {
      "command": "npx",
      "args": ["-y", "github:UIDAVW/alvin-icon"],
      "env": {
        "ALVIN_ICON_REPO": "UIDAVW/alvin-icon",
        "ALVIN_ICON_URLS": "https://gcore.jsdelivr.net/gh/UIDAVW/alvin-icon@main/dist/icons.json,https://cdn.jsdelivr.net/gh/UIDAVW/alvin-icon@main/dist/icons.json,https://raw.githubusercontent.com/UIDAVW/alvin-icon/main/dist/icons.json"
      }
    }
  }
}
```

**Trae** → 设置 → MCP → 新建，配置同上。

配好后 AI 就有四个工具：`search_icons` / `get_icon` / `list_icons` / `get_icon_set_info`。

### ③ 项目里自动带规则

```bash
npx alvin-icon init
```

会在当前项目写入 `.cursor/rules/alvin-icon.mdc` 和 `CLAUDE.md`，AI 每次开工自动读。

---

## 我想看图标长什么样

**直接开这个网址，不用下载任何东西：**
https://uidavw.github.io/alvin-icon/

搜索、分组、点开看 16/24/32/48 四种尺寸、一键复制名字和 SVG、明暗两套背景检查。
也可以本地双击 `index.html`，效果一样，无依赖无外链。

---

## 我怎么更新（我 = 设计师）

1. iconfont 项目里改完图标 → 下载压缩包
2. 把压缩包解压后覆盖到 `_src/unzipped/<font_目录>/`（或重新解压到 `_src/`）
3. 跑：

```bash
npm run build     # 抽 SVG → 建 icons.json → 补关键词 → 重生成网页
npm run check     # 23 项离线自检，必须全绿
npm run verify    # 12 项线上实测，必须全绿（真的从公网拉一次）
git add -A && git commit -m "update icons" && git push
```

推上去约 5 分钟后，同事的 AI 拿到的就是新版。**他们不需要做任何操作。**

---

## 目录

```
dist/icons.json        291 个图标 + 121 个别名（IconifyJSON 格式，345KB）
dist/keywords.json     每个图标的中英关键词表
dist/svg/*.svg         291 个独立 SVG（可单独下载/拖进 Figma）
mcp/server.mjs         MCP 服务，零依赖
rules/alvin-icon.mdc   Cursor 规则文件
index.html             图标浏览器（单文件）
tools/                 构建与自检脚本
src/curated.json       人工维护的别名和关键词（**要改语义就改这里**）
tools/verify-online.mjs 线上实测：真的从公网拉一次，验证同事那边能跑通
```

**三个地址记一下：**

| 用途 | 地址 |
|---|---|
| 看图标 | https://uidavw.github.io/alvin-icon/ |
| AI 读清单 | https://gcore.jsdelivr.net/gh/UIDAVW/alvin-icon@main/dist/icons.json |
| 源码 | https://github.com/UIDAVW/alvin-icon |

---

## 加别名 / 关键词

想让某个图标多几个叫法，改 `tools/curated.json`：

```json
"aliases": {
  "password": "lock-outlined"        // 别名 → 真名，别名可以直接被引用
},
"keywords": {
  "lock-outlined": ["密码", "锁", "安全"]   // 只用于搜索，不占名字
}
```

**别名**会变成真名（AI 说 `password` 直接出图标）；
**关键词**只帮搜索命中，不新增名字。

改完 `npm run build && npm run check`。

---

## 已知事项

- **10 个图标画板不是正方形**：`motor-vehicle` 1097、`jt-filled` 2034、`triangle-down-filled` 1228、`attachment` 1088、`picture-library` 1111、`caution` 1086、`smart-image-search` 1045、`send` 1033、`DSUP` 1029、`http-cloud-access` 1028。渲染不失真，但视觉大小略大于其他图标。
- **2 个多色品牌图标**：`google-chrome`、`excel-spreadsheet-outlined`，保留原色，不参与换色。
- **21 个名字待规范**：拼音混入（`cubemofang`、`hexagonliubianxing`）和拼写错误（`picutre-*`、`infomation-*`、`filte-`、`full-scren-`、`split-sreen-16`、`currenct-`）。目前全部用别名兜住，等 iconfont 那边改名后同步。
