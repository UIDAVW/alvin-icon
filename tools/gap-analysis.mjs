// 语义缺口分析：拿一批真实 UI 意图去撞现有图标库，找出"库里没有"的部分
// 用法：node tools/gap-analysis.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'icons.json'), 'utf8'));
const names = Object.keys(data.icons);
const aliases = data.aliases || {};

// 真实项目里高频出现的图标意图（按场景分组）
const INTENTS = {
  '基础操作': ['新增', '编辑', '删除', '复制', '粘贴', '剪切', '撤销', '重做', '保存', '下载', '上传', '导出', '导入', '打印', '分享', '刷新', '同步', '重置', '搜索', '筛选', '排序', '全选', '清空'],
  '导航': ['返回', '前进', '上一页', '下一页', '首页', '菜单', '展开', '收起', '侧边栏', '面包屑', '跳转', '外链', '回到顶部'],
  '状态与反馈': ['成功', '失败', '警告', '错误', '提示', '加载中', '空状态', '进行中', '已完成', '待处理', '暂停', '进行', '成功率高', '异常'],
  '身份与权限': ['用户', '头像', '团队', '成员', '角色', '权限', '管理员', '访客', '登录', '退出', '注册', '密码', '指纹', '人脸', '二次验证', '单点登录'],
  '数据与图表': ['表格', '图表', '折线图', '柱状图', '饼图', '仪表盘', '看板', '大屏', '趋势', '同比增长', '指标', '报表', '数据源', '数据库', '数据仓库', '埋点', '实时', '监控', '告警'],
  'AI 与智能': ['AI', '智能', '对话', '提示词', '模型', '训练', '推理', '向量', '知识库', 'Agent', '工作流', '自动化', '推理中', '生成', '语音', '翻译', '识别', '推荐'],
  '文件与媒体': ['文件', '文件夹', '文档', '图片', '视频', '音频', '压缩包', 'PDF', 'Excel', 'Word', 'PPT', '代码', '附件', '预览', '截图', '录屏', '播放', '暂停播放', '音量', '字幕'],
  '设备与通讯': ['手机', '电脑', '平板', '摄像头', '麦克风', '扬声器', '耳机', '打印机', '网络', 'WiFi', '蓝牙', '服务器', '云', '部署', '容器', '终端', 'API', '接口', '密钥', '证书'],
  '时间与日程': ['日历', '时间', '时钟', '提醒', '闹钟', '截止日期', '排期', '倒计时', '历史', '自动保存', '定时任务'],
  '商务与金融': ['订单', '购物车', '支付', '钱包', '发票', '优惠券', '会员', '价格', '折扣', '退款', '物流', '库存', '商品', '客户', '合同', '结算'],
  '协作与沟通': ['评论', '点赞', '收藏', '标记', '@提及', '消息', '通知', '邮件', '电话', '群聊', '转发', '回复', '已读', '未读', '置顶', '关注'],
  '设置与系统': ['设置', '偏好', '主题', '深色模式', '语言', '字体', '布局', '快捷键', '帮助', '反馈', '版本', '更新', '日志', '审计', '备份', '恢复'],
};

const norm = s => String(s || '').toLowerCase();
const scored = (q) => {
  const t = norm(q);
  let best = 0, who = null;
  for (const n of names) {
    const nm = norm(n);
    let s = 0;
    if (nm === t) s = 100;
    else if (nm.startsWith(t)) s = 80;
    else if (nm.includes(t)) s = 60;
    for (const k of data.icons[n].keywords || []) {
      const kk = norm(k);
      if (kk === t) s = Math.max(s, 95);
      else if (kk.includes(t) || t.includes(kk)) s = Math.max(s, 50);
    }
    if (s > best) { best = s; who = n; }
  }
  for (const [a, v] of Object.entries(aliases)) {
    const al = norm(a);
    if (al === t) { if (95 > best) { best = 95; who = v.parent + ' (alias:' + a + ')'; } }
    else if (al.includes(t) || t.includes(al)) { if (55 > best) { best = 55; who = v.parent + ' (alias:' + a + ')'; } }
  }
  return { score: best, who };
};

const report = {};
let total = 0, miss = 0, weak = 0;
for (const [group, list] of Object.entries(INTENTS)) {
  const rows = list.map(q => {
    const r = scored(q);
    total++;
    if (r.score === 0) miss++;
    else if (r.score < 60) weak++;
    return { q, ...r, level: r.score === 0 ? '缺' : r.score < 60 ? '弱' : 'OK' };
  });
  report[group] = rows;
}

console.log('════ 语义缺口分析 ════\n');
for (const [group, rows] of Object.entries(report)) {
  const bad = rows.filter(r => r.level !== 'OK');
  const good = rows.filter(r => r.level === 'OK');
  console.log(`【${group}】 ${good.length}/${rows.length} 有对应`);
  for (const r of bad) console.log(`   ${r.level === '缺' ? '❌ 完全没' : '⚠️ 只有弱匹配'}  ${r.q}${r.who ? ' → ' + r.who + ' (' + r.score + ')' : ''}`);
}
console.log(`\n合计 ${total} 个意图：完全缺失 ${miss} 个，弱匹配 ${weak} 个，正常 ${total - miss - weak} 个`);
console.log(`覆盖率 ${((total - miss) / total * 100).toFixed(0)}%（含弱匹配）；严格覆盖率 ${((total - miss - weak) / total * 100).toFixed(0)}%`);

fs.writeFileSync(path.join(ROOT, 'dist', 'gap-report.json'), JSON.stringify({ at: new Date().toISOString(), total, miss, weak, report }, null, 2));
