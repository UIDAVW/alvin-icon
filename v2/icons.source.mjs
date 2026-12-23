// alvin-icon v2 图标源文件（唯一真相源）
// 规则：24 网格 / stroke 形态 / linecap round / linejoin bevel / 只用 0-45-90 度
// 改图标 = 改这里，然后 npm run v2:build
// 署名记号：detection = 识别框四角 / ripple = 双波纹 / bevel = 45° 切角（属性自动生效）

export const VIEWBOX = '0 0 24 24';
export const STROKE = 1.5;

export const CATEGORIES = {
  basic: '基础',
  device: '设备与物联网',
  ai: '算法与智能',
  surveillance: '监控与安防',
  media: '图像与媒体',
  data: '数据与报表'
};

export const ICONS = [
  // ─────────── basic 基础 ───────────
  { name: 'search', category: 'basic', zh: ['搜索', '查找', '检索', '放大镜'], en: ['search', 'find', 'lookup'],
    aliases: ['find', 'query'],
    body: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>' },

  { name: 'add', category: 'basic', zh: ['新增', '添加', '加号', '创建'], en: ['add', 'plus', 'new', 'create'],
    aliases: ['plus', 'new'],
    body: '<path d="M12 5v14M5 12h14"/>' },

  { name: 'delete', category: 'basic', zh: ['删除', '移除', '垃圾桶', '清空'], en: ['delete', 'remove', 'trash', 'bin'],
    aliases: ['trash', 'remove'],
    body: '<path d="M4.5 7h15"/><path d="M9.5 4.5h5"/><path d="M6.5 7l1 12.5h9L17.5 7"/><path d="M10 10.5v6"/><path d="M14 10.5v6"/>' },

  { name: 'edit', category: 'basic', zh: ['编辑', '修改', '铅笔', '书写'], en: ['edit', 'pencil', 'write', 'modify'],
    aliases: ['pencil', 'modify'],
    body: '<path d="M4 20l1.3-4.3L16.2 4.8l2.9 2.9L8.4 18.7z"/><path d="M14.5 6.5l3 3"/>' },

  { name: 'filter', category: 'basic', zh: ['筛选', '过滤', '漏斗', '条件'], en: ['filter', 'funnel'],
    aliases: ['funnel'],
    body: '<path d="M3.5 5h17l-6.5 8.2v5.3l-4 2v-7.3z"/>' },

  { name: 'refresh', category: 'basic', zh: ['刷新', '重载', '同步', '重新加载'], en: ['refresh', 'reload', 'sync'],
    aliases: ['reload', 'sync'],
    body: '<path d="M5 12a7 7 0 0 1 11.9-5"/><path d="M17.4 3.4v3.9h-3.9"/><path d="M19 12a7 7 0 0 1-11.9 5"/><path d="M6.6 16.7v3.9h3.9"/>' },

  { name: 'settings', category: 'basic', zh: ['设置', '配置', '齿轮', '偏好'], en: ['settings', 'config', 'gear', 'preferences'],
    aliases: ['config', 'gear', 'preferences'],
    body: '<circle cx="12" cy="12" r="3"/><path d="M14.9 12H16.8M12 9.1V7.2M9.1 12H7.2M12 14.9V16.8M14 9.9L15.4 8.6M9.9 9.9L8.6 8.6M9.9 14.1L8.6 15.4M14.1 14.1L15.4 15.4"/>' },

  { name: 'menu', category: 'basic', zh: ['菜单', '汉堡菜单', '列表', '三条线'], en: ['menu', 'hamburger', 'list'],
    aliases: ['hamburger'],
    body: '<path d="M4 7h16M4 12h16M4 17h16"/>' },

  { name: 'lock', category: 'basic', zh: ['锁定', '锁', '密码', '安全', '隐私', '上锁'], en: ['lock', 'password', 'secure', 'privacy'],
    aliases: ['password', 'passcode', 'security', 'privacy'],
    body: '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M6 10.5h12v9H6z"/><circle cx="12" cy="14" r="1"/><path d="M12 15v2"/>' },

  // ─────────── device 设备与物联网 ───────────
  { name: 'cctv-camera', category: 'device', zh: ['监控摄像头', '摄像机', '摄像头', '安防', '枪机'], en: ['cctv', 'camera', 'surveillance', 'security-camera'],
    aliases: ['camera-cctv', 'surveillance-camera'],
    body: '<path d="M3.5 8h10.5l2.5 2.5-2.5 2.5H3.5z"/><circle cx="13.2" cy="10.5" r="1.3"/><path d="M8 13v4"/><path d="M5.5 17h7"/><path d="M17.4 9.6a2 2 0 0 1 0 3.8"/><path d="M18.8 8.2a3 3 0 0 1 0 6.6"/>' },

  { name: 'cctv-camera-off', category: 'device', zh: ['摄像头关闭', '离线', '停用监控', '未连接'], en: ['camera-off', 'offline', 'cctv-off'],
    aliases: ['camera-off'],
    body: '<path d="M3.5 8h10.5l2.5 2.5-2.5 2.5H3.5z"/><path d="M8 13v4"/><path d="M5.5 17h7"/><path d="M4 4l16 16"/>' },

  { name: 'iot-gateway', category: 'device', zh: ['网关', '物联网网关', '设备盒子', '边缘设备'], en: ['gateway', 'iot', 'edge-device', 'hub'],
    aliases: ['gateway', 'iot'],
    body: '<path d="M4 10l8-3 8 3-8 3z"/><path d="M4 10v5.5l8 3 8-3V10"/><path d="M12 7V3.2"/><path d="M8 14.2h.01"/>' },

  { name: 'sensor', category: 'device', zh: ['传感器', '探测', '感知', '信号源'], en: ['sensor', 'detect', 'signal'],
    aliases: ['detector'],
    body: '<circle cx="9.5" cy="12" r="2.2"/><path d="M12.4 9.6a3.4 3.4 0 0 1 0 4.8"/><path d="M14.6 7.4a6.6 6.6 0 0 1 0 9.2"/>' },

  { name: 'cloud', category: 'device', zh: ['云', '云端', '云服务', '云计算'], en: ['cloud', 'cloud-service'],
    aliases: ['cloud-service'],
    body: '<path d="M6.5 18.5h10a3.75 3.75 0 0 0 1.1-7.3 5.75 5.75 0 0 0-11-1.2A3.9 3.9 0 0 0 6.5 18.5z"/>' },

  { name: 'cloud-upload', category: 'device', zh: ['上传云端', '云同步', '备份到云'], en: ['cloud-upload', 'upload-cloud', 'sync'],
    aliases: ['upload-cloud'],
    body: '<path d="M6.5 16.5h10a3.75 3.75 0 0 0 1.1-7.3 5.75 5.75 0 0 0-11-1.2A3.9 3.9 0 0 0 6.5 16.5z"/><path d="M12 21V17.8"/><path d="M9.9 19.7L12 17.6l2.1 2.1"/>' },

  { name: 'server', category: 'device', zh: ['服务器', '主机', '机房', '存储'], en: ['server', 'host', 'datacenter'],
    aliases: ['host', 'datacenter'],
    body: '<path d="M4 5h16v5.5H4z"/><path d="M4 13.5h16v5.5H4z"/><path d="M7.2 7.8h.01"/><path d="M7.2 16.3h.01"/><path d="M15.8 7.8h2"/><path d="M15.8 16.3h2"/>' },

  { name: 'router', category: 'device', zh: ['路由器', '网络', 'WiFi', '无线'], en: ['router', 'network', 'wifi', 'wireless'],
    aliases: ['wifi', 'network'],
    body: '<path d="M4 15.5h16v4.5H4z"/><path d="M12 15.5v-3.5"/><path d="M8.4 9.6a5.4 5.4 0 0 1 7.2 0"/><path d="M5.8 6.8a9.2 9.2 0 0 1 12.4 0"/>' },

  // ─────────── ai 算法与智能 ───────────
  { name: 'detection-box', category: 'ai', zh: ['检测框', '识别框', '目标检测', '框选', 'AI识别'], en: ['detection', 'bounding-box', 'object-detection', 'roi'],
    aliases: ['bbox', 'object-detection'],
    body: '<path d="M4 8.5V4h4.5"/><path d="M20 8.5V4h-4.5"/><path d="M4 15.5V20h4.5"/><path d="M20 15.5V20h-4.5"/><circle cx="12" cy="12" r="3.2"/>' },

  { name: 'detection-model', category: 'ai', zh: ['检测模型', '模型', '神经网络', '训练网络'], en: ['model', 'neural-network', 'detection-model'],
    aliases: ['model', 'neural-network'],
    body: '<path d="M4 8.5V4h4.5M20 8.5V4h-4.5M4 15.5V20h4.5M20 15.5V20h-4.5"/><circle cx="12" cy="7.6" r="1.6"/><circle cx="8.4" cy="15.4" r="1.6"/><circle cx="15.6" cy="15.4" r="1.6"/><path d="M10.9 8.9l-1.7 4.9M13.1 8.9l1.7 4.9M10 15.4h4"/>' },

  { name: 'face-scan', category: 'ai', zh: ['人脸识别', '人脸扫描', '刷脸', '身份核验'], en: ['face-scan', 'face-recognition', 'biometric'],
    aliases: ['face-id', 'face-recognition'],
    body: '<path d="M4 8.5V4h4.5"/><path d="M20 8.5V4h-4.5"/><path d="M4 15.5V20h4.5"/><path d="M20 15.5V20h-4.5"/><circle cx="12" cy="10.5" r="2.8"/><path d="M7.6 18a4.8 4.8 0 0 1 8.8 0"/>' },

  { name: 'algorithm', category: 'ai', zh: ['算法', '流程', '决策树', '分支'], en: ['algorithm', 'flow', 'decision-tree'],
    aliases: ['decision-tree'],
    body: '<circle cx="6.5" cy="6.5" r="2.4"/><circle cx="6.5" cy="17.5" r="2.4"/><circle cx="17.5" cy="12" r="2.4"/><path d="M6.5 9v6"/><path d="M8.9 7.4l6.2 3.4"/><path d="M8.9 16.6l6.2-3.4"/>' },

  { name: 'vector', category: 'ai', zh: ['向量', '向量库', '嵌入', '特征'], en: ['vector', 'embedding', 'feature'],
    aliases: ['embedding'],
    body: '<circle cx="4.5" cy="19.5" r="1.6"/><path d="M6 18L16 8"/><path d="M11.2 8h4.8v4.8"/>' },

  { name: 'training', category: 'ai', zh: ['训练', '模型层', '迭代', '堆叠'], en: ['training', 'layers', 'iterate'],
    aliases: ['layers'],
    body: '<path d="M12 3.5l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16.5l8 4 8-4"/>' },

  { name: 'inference', category: 'ai', zh: ['推理', '加速', '实时计算', '智能'], en: ['inference', 'compute', 'real-time'],
    aliases: ['compute'],
    body: '<circle cx="12" cy="12" r="8.5"/><path d="M13.2 6.8L8.9 13h2.9l-1 4.2 4.3-6.2h-2.9z"/>' },

  // ─────────── surveillance 监控与安防 ───────────
  { name: 'alert-triangle', category: 'surveillance', zh: ['告警', '警告', '异常', '注意'], en: ['alert', 'warning', 'caution'],
    aliases: ['warning', 'caution'],
    body: '<path d="M12 3.5l9 16.5H3z"/><path d="M12 9v5"/><path d="M12 17h.01"/>' },

  { name: 'alarm-bell', category: 'surveillance', zh: ['告警铃', '通知', '提醒', '报警'], en: ['alarm', 'bell', 'notification'],
    aliases: ['bell', 'notification'],
    body: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5"/><path d="M4 16.5h16"/><path d="M10 19.5a2 2 0 0 0 4 0"/><path d="M12 3.2v1.8"/>' },

  { name: 'playback', category: 'surveillance', zh: ['回放', '录像回放', '播放'], en: ['playback', 'replay', 'play'],
    aliases: ['replay', 'play'],
    body: '<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.6l6 3.4-6 3.4z"/>' },

  { name: 'patrol', category: 'surveillance', zh: ['巡逻', '巡更', '路线', '巡检'], en: ['patrol', 'route', 'inspection'],
    aliases: ['route'],
    body: '<circle cx="4.5" cy="19" r="1.7"/><path d="M6.2 18.4l4.6-4.9h4.4l3.4-5"/><circle cx="19.6" cy="6.6" r="1.7"/>' },

  { name: 'shield-check', category: 'surveillance', zh: ['布防', '安全', '防护', '已开启'], en: ['shield', 'secure', 'protection', 'armed'],
    aliases: ['shield', 'armed'],
    body: '<path d="M12 3.5l7 2.6V12c0 4.4-3.1 7.4-7 8.5-3.9-1.1-7-4.1-7-8.5V6.1z"/><path d="M8.9 11.8l2.3 2.3 4-4.6"/>' },

  // ─────────── media 图像与媒体 ───────────
  { name: 'gallery', category: 'media', zh: ['图库', '相册', '图片库', '照片'], en: ['gallery', 'photo', 'image-library', 'album'],
    aliases: ['album', 'photos'],
    body: '<path d="M3.5 5.5H20.5V18.5H3.5Z"/><circle cx="8.4" cy="10" r="1.6"/><path d="M3.5 15.5L8.1 11.3L11.5 14.7L14.7 12.1L20 16.7"/>' },

  { name: 'video', category: 'media', zh: ['视频', '录像', '拍摄'], en: ['video', 'record', 'movie'],
    aliases: ['record'],
    body: '<path d="M3.5 7.5h11v9h-11z"/><path d="M14.5 12.2l5.5-3.6v8.8l-5.5-3.6z"/>' },

  { name: 'screenshot', category: 'media', zh: ['截图', '截屏', '抓拍'], en: ['screenshot', 'capture'],
    aliases: ['capture'],
    body: '<path d="M3.5 4.5H20.5V16.5H3.5Z"/><path d="M9 20.5H15"/><path d="M12 16.5V20.5"/><circle cx="8" cy="9" r="1.4"/><path d="M3.5 13.2L7.5 9.8L10.7 13"/>' },

  // ─────────── data 数据与报表 ───────────
  { name: 'chart-line', category: 'data', zh: ['折线图', '趋势', '曲线', '走势'], en: ['line-chart', 'trend', 'graph'],
    aliases: ['line-chart', 'trend'],
    body: '<path d="M3.5 20H20.5"/><path d="M3.5 16.5L7.8 12.5L11 14.6L15.2 8.8L20 5.5"/>' },

  { name: 'chart-bar', category: 'data', zh: ['柱状图', '条形图', '统计', '对比'], en: ['bar-chart', 'statistics', 'compare'],
    aliases: ['bar-chart', 'statistics'],
    body: '<path d="M3.5 20h17"/><path d="M7 20v-6.5"/><path d="M12 20v-10"/><path d="M17 20v-4"/>' },

  { name: 'dashboard', category: 'data', zh: ['看板', '仪表盘', '大屏', '面板'], en: ['dashboard', 'board', 'panel', 'screen'],
    aliases: ['board', 'panel'],
    body: '<path d="M3.5 4.5h7v7h-7z"/><path d="M13.5 4.5h7v4.5h-7z"/><path d="M3.5 14.5h7v5h-7z"/><path d="M13.5 11.5h7v8h-7z"/>' },

  { name: 'trend-up', category: 'data', zh: ['上升', '增长', '同比', '提升', '指标上涨'], en: ['trend-up', 'growth', 'increase', 'up'],
    aliases: ['growth', 'increase'],
    body: '<path d="M3.5 17l5.5-5.5 3.5 3.5L19.5 7.5"/><path d="M14.5 7.5h5v5"/>' }
];
