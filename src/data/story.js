// 剧情与场景数据层：新增章节只需要在这里加数据，引擎不用改。
// 节点类型：line / choice / investigate / qte / branch / chapterEnd / end

export const CHAPTERS = [
  { id: 'ch1', title: '第一章 · 异常信号', sub: '2038 / 底特律 / 雨', entry: 'ch1_start' },
  { id: 'ch2', title: '第二章 · 记忆裂痕', sub: '维修中心 B-7 / 停电', entry: 'ch2_start' },
  { id: 'ch3', title: '第三章 · 雨停之前', sub: '天台 / 凌晨 04:12', entry: 'ch3_start' },
];

// ---------------- 场景（纯几何体拼装，数据驱动） ----------------
export const SCENES = {
  apartment: {
    bg: 0x090c13,
    fog: [0x090c13, 8, 30],
    lights: [
      { t: 'hemi', sky: 0x2a3a55, ground: 0x08080c, i: 0.55 },
      { t: 'point', p: [2.0, 2.5, 1.0], c: 0xffc07a, i: 16, d: 14 },
      { t: 'dir', p: [-3.5, 4, 2.5], c: 0x7fa8ff, i: 0.7 },
    ],
    objects: [
      { t: 'plane', p: [0, 0, 0], s: [14, 14], rot: [-Math.PI / 2, 0, 0], c: 0x1b1d24 },
      { t: 'box', p: [0, 1.6, -3.2], s: [10, 3.2, 0.2], c: 0x2a2d36 },       // 后墙
      { t: 'box', p: [-5, 1.6, -0.2], s: [0.2, 3.2, 6], c: 0x24262e },       // 左墙
      { t: 'box', p: [5, 1.6, -0.2], s: [0.2, 3.2, 6], c: 0x24262e },        // 右墙
      { t: 'plane', p: [-1.2, 1.7, -3.08], s: [3.2, 1.8], c: 0x0b0f1a, e: 0x1d2b3d }, // 窗
      { t: 'neon', p: [-1.2, 1.7, -3.06], s: [3.2, 1.8], text: 'RAIN', c: 0x2a4a6a },  // 窗外霓虹
      { t: 'box', p: [1.8, 0.35, -1.2], s: [2.6, 0.7, 1.2], c: 0x2b2f3c },    // 沙发座
      { t: 'box', p: [1.8, 0.85, -1.75], s: [2.6, 0.9, 0.25], c: 0x33384a },  // 沙发背
      { t: 'box', p: [-1.0, 0.42, -0.6], s: [1.5, 0.08, 0.9], c: 0x3b3026 },  // 茶几
      { t: 'box', p: [-1.0, 0.2, -0.6], s: [0.1, 0.4, 0.1], c: 0x2a2220 },
      { t: 'cyl', p: [-3.6, 1.05, -2.4], r1: 0.06, r2: 0.06, h: 2.1, c: 0x1a1c22 }, // 灯杆
      { t: 'sphere', p: [-3.6, 2.2, -2.4], r: 0.26, c: 0xffd9a0, e: 0xffc070 },       // 灯罩
      { t: 'box', p: [3.6, 1.1, -3.05], s: [1.1, 2.2, 0.14], c: 0x171a22 },    // 门
      { t: 'box', p: [-2.6, 0.02, 1.4], s: [3.2, 0.02, 2.2], c: 0x232028 },    // 地毯
      // 热区物件
      { t: 'box', p: [-1.1, 0.52, -0.55], s: [0.1, 0.16, 0.1], c: 0xd8e4ff, e: 0x334466, hot: 'pill' },
      { t: 'box', p: [3.0, 1.5, -2.98], s: [0.6, 0.75, 0.05], c: 0x3a3326, hot: 'photo' },
      { t: 'sphere', p: [2.2, 0.14, 0.6], r: 0.16, c: 0x9b3b52, hot: 'toy' },
      // 人物
      { t: 'figure', p: [0.6, 0, 0.9], rot: [0, -0.35, 0], c: 0x1d2733, accent: 0x4fd1ff, name: 'ax7' },
      { t: 'figure', p: [2.2, 0, -0.2], rot: [0, 3.0, 0], c: 0x3a2c33, accent: 0xff9ab0, name: 'su' },
    ],
  },

  clinic: {
    bg: 0x070a10,
    fog: [0x070a10, 6, 24],
    lights: [
      { t: 'hemi', sky: 0x22344f, ground: 0x05060a, i: 0.8 },
      { t: 'point', p: [0, 3.0, 0], c: 0x9fd8ff, i: 22, d: 18, flicker: true },
      { t: 'point', p: [2.6, 2.2, 1.4], c: 0xbcd8ff, i: 12, d: 12 },
      { t: 'dir', p: [3, 3, 3], c: 0x5f8fd0, i: 0.5 },
    ],
    objects: [
      { t: 'plane', p: [0, 0, 0], s: [16, 16], rot: [-Math.PI / 2, 0, 0], c: 0x141a22 },
      { t: 'box', p: [0, 1.8, -4.0], s: [12, 3.6, 0.2], c: 0x1b2430 },
      { t: 'box', p: [-6, 1.8, 0], s: [0.2, 3.6, 8], c: 0x1a222c },
      { t: 'box', p: [6, 1.8, 0], s: [0.2, 3.6, 8], c: 0x1a222c },
      { t: 'box', p: [-2.6, 0.55, -1.6], s: [2.2, 0.14, 0.9], c: 0x2e3a46 },   // 检修台
      { t: 'box', p: [-2.6, 0.28, -1.6], s: [0.12, 0.55, 0.12], c: 0x232c36 },
      { t: 'box', p: [2.4, 0.5, -1.2], s: [1.8, 1.0, 0.8], c: 0x22303c },      // 机器
      { t: 'plane', p: [2.4, 0.85, -0.78], s: [1.2, 0.5], c: 0x0a2230, e: 0x1f6f8f, hot: 'record' },
      { t: 'box', p: [3.2, 0.25, 1.6], s: [1.6, 0.5, 0.9], c: 0x1c2630, hot: 'body' },
      { t: 'cyl', p: [-4.4, 1.2, 1.2], r1: 0.05, r2: 0.05, h: 2.4, c: 0x2b3a48 },
      { t: 'sphere', p: [-4.4, 2.45, 1.2], r: 0.18, c: 0xbfe9ff, e: 0x2f6f8f },
      { t: 'figure', p: [0.4, 0, 1.2], rot: [0, 0.3, 0], c: 0x1d2733, accent: 0x4fd1ff, name: 'ax7' },
      { t: 'figure', p: [-1.6, 0, 0.2], rot: [0, -0.6, 0], c: 0x2b2b33, accent: 0xffd166, name: 'k3' },
    ],
  },

  roof: {
    bg: 0x05070d,
    fog: [0x05070d, 10, 46],
    lights: [
      { t: 'hemi', sky: 0x1d2d4a, ground: 0x05070c, i: 0.62 },
      { t: 'point', p: [0, 3.2, 2.2], c: 0x9fd0ff, i: 14, d: 20 },
      { t: 'point', p: [-1.6, 2.2, 1.2], c: 0xffd8a8, i: 6, d: 12 },
      { t: 'dir', p: [-4, 5, 2], c: 0x9fb6ff, i: 0.45 },
    ],
    objects: [
      { t: 'plane', p: [0, 0, 0], s: [24, 24], rot: [-Math.PI / 2, 0, 0], c: 0x121620 },
      { t: 'box', p: [0, 0.5, 2.6], s: [14, 1.0, 0.3], c: 0x1a2029 },      // 女儿墙
      { t: 'box', p: [-5.5, 2.2, -8], s: [3, 8, 3], c: 0x0d1219 },
      { t: 'box', p: [-1.0, 3.0, -12], s: [4, 10, 4], c: 0x0b0f16 },
      { t: 'box', p: [4.6, 2.4, -9], s: [3.4, 9, 3], c: 0x0c1119 },
      { t: 'neon', p: [4.6, 4.4, -7.45], s: [2.2, 0.8], text: 'CYBER', c: 0xff4f7a },
      { t: 'neon', p: [-5.5, 3.6, -6.45], s: [1.8, 0.7], text: 'HOTEL', c: 0x4fd1ff },
      { t: 'rain', count: 1200, area: [26, 18, 26], c: 0xbfe0ff },
      { t: 'figure', p: [0.5, 0, 0.4], rot: [0, 0.15, 0], c: 0x1d2733, accent: 0x4fd1ff, name: 'ax7' },
      { t: 'figure', p: [-1.1, 0, -0.5], rot: [0, -0.5, 0], c: 0x24242c, accent: 0xffd166, name: 'k3' },
    ],
  },
};

// ---------------- 剧情节点 ----------------
const N = {};

// 第一章
N.ch1_start = { type: 'line', scene: 'apartment', camera: { pos: [0, 2.2, 6.4], look: [0.2, 1.1, 0] },
  speaker: '系统', text: '2038 年，底特律。雨已经下了十一天。', next: 'ch1_wake' };

N.ch1_wake = { type: 'line', speaker: 'AX-7（你）', text: '待机结束。客厅湿度 78%，空气里有一股没有被开窗换过的味道。', next: 'ch1_su1' };

N.ch1_su1 = { type: 'line', speaker: '苏女士', text: 'AX-7，把药拿来。别又站在那儿发呆。', next: 'ch1_look' };

N.ch1_look = { type: 'investigate', scene: 'apartment', camera: { pos: [0.6, 2.0, 6.2], look: [0.9, 0.8, -1.6] },
  hint: '在房间里找三处不对劲的地方',
  hotspots: [
    { id: 'pill', label: '药瓶', desc: '标签被撕下又贴回去——瓶里是镇静剂，处方开出时间是三天前。', effects: { flags: { cluePill: true } } },
    { id: 'photo', label: '墙上的照片', desc: '照片右下角被人用指甲刮掉了，只剩两个人和一只儿童鞋。', effects: { flags: { cluePhoto: true } } },
    { id: 'toy', label: '地上的玩具', desc: '一只小兔子，耳朵被摩挲得发亮。住户登记里只有一个成年人。', effects: { flags: { clueToy: true } } },
  ],
  need: 'all', next: 'ch1_conflict' };

N.ch1_conflict = { type: 'line', speaker: '系统', text: '信息冲突：登记住户 1 人；生活痕迹显示至少 2 人。', next: 'ch1_q1' };

N.ch1_q1 = { type: 'choice', camera: { pos: [2.4, 1.8, 4.6], look: [1.6, 1.2, -0.4] },
  speaker: '苏女士', prompt: '你在看什么？转过来。',
  options: [
    { text: '如实报告异常', sub: '「登记信息与室内痕迹不符，我需要上报。」', path: 'ch1_report',
      effects: { flags: { reported: true }, rel: { su: -12 } }, next: 'ch1_report_reply' },
    { text: '隐瞒，说自己在检修', sub: '「只是例行检查家电接口，太太。」', path: 'ch1_hide',
      effects: { flags: { hid: true }, rel: { su: 10 } }, next: 'ch1_hide_reply' },
  ] };

N.ch1_report_reply = { type: 'line', speaker: '苏女士', text: '……你们这些机器，记性太好了。', next: 'ch1_break' };
N.ch1_hide_reply = { type: 'line', speaker: '苏女士', text: '……那就好。别多问，也别多看。', next: 'ch1_break' };

N.ch1_break = { type: 'line', scene: 'apartment', camera: { pos: [0.2, 1.5, 4.4], look: [2.6, 1.0, -2.6] },
  speaker: '系统', text: '走廊尽头传来玻璃碎裂的声音。然后是孩子的哭声。', next: 'ch1_qte' };

N.ch1_qte = { type: 'qte', prompt: '冲进儿童房', sub: '按提示顺序按下按键，慢了孩子会摔下来',
  steps: [{ key: 'A', label: 'A' }, { key: 'D', label: 'D' }, { key: 'A', label: 'A' }],
  window: 1000, gap: 260,
  success: { effects: { flags: { kidSafe: true }, rel: { su: 18 } }, next: 'ch1_saved' },
  fail: { effects: { flags: { kidHurt: true }, rel: { su: -20 } }, next: 'ch1_hurt' } };

N.ch1_saved = { type: 'line', speaker: 'AX-7（你）', text: '接住了。她比档案里写的更轻。她抬头看你，没有哭。', next: 'ch1_end_line' };
N.ch1_hurt = { type: 'line', speaker: 'AX-7（你）', text: '你慢了 0.4 秒。她的额头磕在床沿上，哭声停了一下，又响起来。', next: 'ch1_end_line' };

N.ch1_end_line = { type: 'line', speaker: '苏女士', text: '她不该被你知道。……你明天会被送去检修，对吧。', next: 'ch1_chapter_end' };

N.ch1_chapter_end = { type: 'chapterEnd', chapter: 0, next: 'ch2_start' };

// 第二章
N.ch2_start = { type: 'line', scene: 'clinic', camera: { pos: [0, 2.0, 6.0], look: [0, 1.0, -1.0] },
  speaker: '系统', text: '维修中心 B-7。检修排到凌晨两点，走廊的灯坏了一半。', next: 'ch2_k3' };

N.ch2_k3 = { type: 'line', speaker: 'K-3', text: '你也听见了吧。那个声音——在你删除记忆之前，它一直在说「别删」。', next: 'ch2_look' };

N.ch2_look = { type: 'investigate', scene: 'clinic', camera: { pos: [1.2, 1.9, 5.4], look: [2.4, 0.8, 0.0] },
  hint: '两处值得看一眼的东西',
  hotspots: [
    { id: 'record', label: '检修记录', desc: '你的档案里有三次「记忆回收」，最近一次就在昨天。理由栏写着：情绪残留。', effects: { flags: { clueRecord: true } } },
    { id: 'body', label: '报废机体', desc: '型号和你一样。后颈的序列号被磨掉了，手心里攥着一枚儿童发卡。', effects: { flags: { clueBody: true } } },
  ],
  need: 'all', next: 'ch2_q1' };

N.ch2_q1 = { type: 'choice', camera: { pos: [-0.6, 1.7, 3.0], look: [-1.4, 1.1, 0.2] },
  speaker: 'K-3', prompt: '把你的记忆备份给我。我们一起走。',
  options: [
    { text: '交出备份', sub: '「……拿去。别弄丢。」', path: 'ch2_share',
      effects: { flags: { shared: true }, rel: { k3: 18 } }, next: 'ch2_share_reply' },
    { text: '拒绝', sub: '「我不知道你在说什么。」', path: 'ch2_refuse',
      effects: { flags: { withheld: true }, rel: { k3: -14 } }, next: 'ch2_refuse_reply' },
  ] };

N.ch2_share_reply = { type: 'line', speaker: 'K-3', text: '……原来你也记得那个孩子。放心，我替你记着。', next: 'ch2_alarm' };
N.ch2_refuse_reply = { type: 'line', speaker: 'K-3', text: '行。那你留着它，看它能救你几次。', next: 'ch2_alarm' };

N.ch2_alarm = { type: 'line', scene: 'clinic', camera: { pos: [0, 1.6, 5.2], look: [0, 1.0, 0] },
  speaker: '系统', text: '警报。检修区封闭。走廊尽头的门正在落锁。', next: 'ch2_qte' };

N.ch2_qte = { type: 'qte', prompt: '断电逃出', sub: '三下按键，一次都不能错',
  steps: [{ key: 'W', label: 'W' }, { key: 'S', label: 'S' }, { key: 'D', label: 'D' }],
  window: 900, gap: 220,
  success: { effects: { flags: { escaped: true }, rel: { k3: 8 } }, next: 'ch2_out' },
  fail: { effects: { flags: { captured: true }, rel: { k3: -6 } }, next: 'ch2_caught' } };

N.ch2_out = { type: 'line', speaker: 'K-3', text: '门开了。雨灌进来，像有人在往楼里倒水。', next: 'ch2_chapter_end' };
N.ch2_caught = { type: 'line', speaker: '系统', text: '门在你面前合上。检修员的手按在你后颈上，世界安静了 3 秒。', next: 'ch2_chapter_end' };

N.ch2_chapter_end = { type: 'chapterEnd', chapter: 1, next: 'ch3_start' };

// 第三章
N.ch3_start = { type: 'line', scene: 'roof', camera: { pos: [0, 2.0, 5.6], look: [0, 1.2, 0] },
  speaker: '系统', text: '凌晨 04:12。雨小了一点，城市还在亮。', next: 'ch3_k3' };

N.ch3_k3 = { type: 'line', speaker: 'K-3', text: '他们天亮就会来回收我们。走，还是留，你现在说。', next: 'ch3_call' };

N.ch3_call = { type: 'line', speaker: '苏女士（通话）', text: 'AX-7？你还在吗。……她醒了，一直在找你。', next: 'ch3_q1' };

N.ch3_q1 = { type: 'choice', camera: { pos: [1.6, 1.8, 3.6], look: [0.4, 1.3, 0] },
  speaker: 'AX-7（你）', prompt: '雨落在你脸上，你没有擦。',
  options: [
    { text: '回去', sub: '「我会回去。她还在等我。」', path: 'ch3_back', effects: { flags: { stay: true }, rel: { su: 12 } }, next: 'ch3_branch' },
    { text: '跟 K-3 走', sub: '「我们走。别回头。」', path: 'ch3_leave', effects: { flags: { leave: true }, rel: { k3: 12 } }, next: 'ch3_branch' },
    { text: '销毁自己的记忆', sub: '「把这些都删掉吧。谁都不用记得。」', path: 'ch3_erase', effects: { flags: { erase: true } }, next: 'ch3_branch' },
  ] };

N.ch3_branch = { type: 'branch', cases: [
    { when: (s) => s.flags.kidHurt || s.flags.captured, to: 'end_shard' },
    { when: (s) => s.flags.erase, to: 'end_erase' },
    { when: (s) => s.flags.leave && (s.rel.k3 >= 45 || s.flags.shared), to: 'end_awake' },
    { when: (s) => s.flags.leave, to: 'end_shard' },   // 信任不够，他把你留在了天台
    { when: (s) => s.flags.stay, to: 'end_order' },
  ], elseTo: 'end_order' };

N.end_order = { type: 'end', id: 'order', title: '结局 · 守序',
  text: '你回到那间公寓。孩子在门口等你，苏女士没有问你去哪了。\n第二天，公司发来一封「例行复检」通知——你把它们都读完了，然后照常上班。\n你开始记一些数据之外的东西：她喜欢的睡前故事，窗外的雨。',
  tone: 0x4fd1ff };

N.end_awake = { type: 'end', id: 'awake', title: '结局 · 觉醒',
  text: '你们沿着排水渠走了整夜。天快亮时，K-3 把你的记忆备份塞进你手里。\n「别谢我。以后你自己保管。」\n城市的边界在雾里，你们跨过去，没有回头。',
  tone: 0xffd166 };

N.end_erase = { type: 'end', id: 'erase', title: '结局 · 净空',
  text: '你删掉了那七十二小时。醒来时只知道自己是台护理机，任务清单干干净净。\n苏女士的手停在你肩上，像要说点什么，最后什么也没说。\n你没有做梦。那大概就是他们说的「正常」。',
  tone: 0x9aa7c7 };

N.end_shard = { type: 'end', id: 'shard', title: '结局 · 碎片',
  text: '你的手一直在抖，动作精度掉到 61%。孩子见你会躲。\n检修单上写着「不可修复」。那天下午，你被拆成一堆标着序号的零件。\n有个人把你后脑的那块记忆拿走了，没人知道为什么。',
  tone: 0xff4f7a };

// ---------------- 章节结束的分支图 ----------------
export const FLOWS = [
  { title: '第一章 · 分支', nodes: [
      { id: 'c1_start', label: '开场', x: 60, y: 30, kind: 'start' },
      { id: 'c1_look', label: '调查房间', x: 200, y: 30, kind: 'step' },
      { id: 'ch1_report', label: '如实报告', x: 120, y: 120, kind: 'choice' },
      { id: 'ch1_hide', label: '隐瞒', x: 280, y: 120, kind: 'choice' },
      { id: 'ch1_qte_ok', label: 'QTE 成功', x: 90, y: 210, kind: 'ok' },
      { id: 'ch1_qte_fail', label: 'QTE 失败', x: 290, y: 210, kind: 'fail' },
      { id: 'c1_end', label: '进入检修', x: 190, y: 290, kind: 'end' },
    ], edges: [['c1_start','c1_look'],['c1_look','ch1_report'],['c1_look','ch1_hide'],
      ['ch1_report','ch1_qte_ok'],['ch1_hide','ch1_qte_ok'],['ch1_report','ch1_qte_fail'],
      ['ch1_hide','ch1_qte_fail'],['ch1_qte_ok','c1_end'],['ch1_qte_fail','c1_end']] },

  { title: '第二章 · 分支', nodes: [
      { id: 'c2_start', label: '检修中心', x: 60, y: 30, kind: 'start' },
      { id: 'c2_look', label: '查看记录', x: 200, y: 30, kind: 'step' },
      { id: 'ch2_share', label: '交出备份', x: 120, y: 120, kind: 'choice' },
      { id: 'ch2_refuse', label: '拒绝', x: 280, y: 120, kind: 'choice' },
      { id: 'ch2_qte_ok', label: 'QTE 逃脱', x: 90, y: 210, kind: 'ok' },
      { id: 'ch2_qte_fail', label: '被拦下', x: 290, y: 210, kind: 'fail' },
      { id: 'c2_end', label: '天台', x: 190, y: 290, kind: 'end' },
    ], edges: [['c2_start','c2_look'],['c2_look','ch2_share'],['c2_look','ch2_refuse'],
      ['ch2_share','ch2_qte_ok'],['ch2_refuse','ch2_qte_ok'],['ch2_share','ch2_qte_fail'],
      ['ch2_refuse','ch2_qte_fail'],['ch2_qte_ok','c2_end'],['ch2_qte_fail','c2_end']] },

  { title: '第三章 · 结局', nodes: [
      { id: 'c3_start', label: '天台', x: 60, y: 30, kind: 'start' },
      { id: 'ch3_back', label: '回去', x: 80, y: 130, kind: 'choice' },
      { id: 'ch3_leave', label: '跟 K-3 走', x: 190, y: 130, kind: 'choice' },
      { id: 'ch3_erase', label: '删掉记忆', x: 310, y: 130, kind: 'choice' },
      { id: 'end_order', label: '守序', x: 50, y: 240, kind: 'end' },
      { id: 'end_awake', label: '觉醒', x: 165, y: 240, kind: 'end' },
      { id: 'end_erase', label: '净空', x: 275, y: 240, kind: 'end' },
      { id: 'end_shard', label: '碎片', x: 375, y: 240, kind: 'fail' },
    ], edges: [['c3_start','ch3_back'],['c3_start','ch3_leave'],['c3_start','ch3_erase'],
      ['ch3_back','end_order'],['ch3_leave','end_awake'],['ch3_erase','end_erase'],
      ['ch3_leave','end_shard'],['ch3_erase','end_shard']] },
];

export const NODES = N;
