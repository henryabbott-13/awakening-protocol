// 引擎层：把数据节点跑起来，串起 3D 场景、p5 UI、状态与存读档。
import { Stage } from './engine/scene3d.js';
import { UI } from './engine/ui.js';
import { CHAPTERS, SCENES, NODES, FLOWS } from './data/story.js';
import {
  state, setState, blankState, applyEffects, markPath, save, load, hasSave, clearSave,
} from './engine/state.js';

const stage = new Stage(document.getElementById('three'));
const ui = new UI(document.getElementById('ui'), { onAction: handleAction });

let currentScene = null;
let currentNode = null;
let qteTimer = null;
let qteFailTimer = null;
let qteAdvTimer = null;
let qteDeadline = 0;
let qteLock = false;
let qteRunId = 0;      // 每一轮 QTE 的令牌，防止上一轮的延时回调误伤这一轮
const invProgress = {};   // nodeId -> Set(found ids)

// 从节点 id 推章节序号（ch2_xxx -> 1），比依赖 state.chapter 更稳
function chapterFromNode(id) {
  const hit = /^ch(\d+)_/.exec(String(id || ''));
  return hit ? Number(hit[1]) - 1 : state.chapter;
}

// ---------- 节点执行 ----------
function runNode(id, opts = {}) {
  const node = NODES[id];
  if (!node) { console.error('[story] 找不到节点：', id); return; }
  currentNode = id;
  state.node = id;
  if (node.chapter !== undefined && node.type !== 'chapterEnd') {
    state.chapter = node.chapter;
  }
  if (node.scene && node.scene !== currentScene) {
    stage.build(SCENES[node.scene]);
    currentScene = node.scene;
  }
  if (node.camera) stage.setCamera(node.camera, opts.instantCamera !== false);
  save();

  switch (node.type) {
    case 'line':
      stage.setHotspots([]);
      ui.showLine(node, CHAPTERS[state.chapter]?.title);
      break;

    case 'choice':
      stage.setHotspots([]);
      ui.showChoices(node);
      break;

    case 'investigate': {
      if (!invProgress[id]) invProgress[id] = new Set(state.inv?.[id] || []);
      for (const foundId of invProgress[id]) stage.markFound(foundId);
      const ci = chapterFromNode(id);
      markPath(ci, `c${ci + 1}_look`, '调查');
      stage.setHotspots(node.hotspots);
      ui.showInvestigate(node, invProgress[id]);
      break;
    }

    case 'qte':
      stage.setHotspots([]);
      startQte(node);
      break;

    case 'branch': {
      const hit = (node.cases || []).find((c) => c.when(state));
      runNode(hit ? hit.to : node.elseTo);
      break;
    }

    case 'chapterEnd': {
      const ch = node.chapter;
      markPath(ch, `c${ch + 1}_end`, '章节结束');
      state.unlocked = Math.max(state.unlocked ?? 0, Math.min(CHAPTERS.length - 1, ch + 1));
      save();
      const flow = FLOWS[ch];
      ui.showFlow(flow, state, () => {
        const nextChapter = ch + 1;
        state.chapter = nextChapter;
        save();
        showChapterIntro(nextChapter, node.next);
      });
      break;
    }

    case 'end': {
      if (!state.endings.includes(node.id)) state.endings.push(node.id);
      state.unlocked = CHAPTERS.length - 1;
      save();
      ui.endingsSummary = state.endings.map((e) => ({ order: '守序', awake: '觉醒', erase: '净空', shard: '碎片' }[e] || e)).join(' / ');
      ui.showEnding(node);
      break;
    }

    default:
      console.warn('[story] 未知节点类型', node.type);
  }
}

function showChapterIntro(chapterIndex, nextNodeId) {
  const ch = CHAPTERS[chapterIndex];
  currentScene = null;
  stage.setHotspots([]);
  markPath(chapterIndex, `c${chapterIndex + 1}_start`, '开场');
  ui.setChapter(ch.title);
  ui.showChapterCard(ch, () => runNode(nextNodeId, { instantCamera: true }));
}

// ---------- QTE ----------
function startQte(node) {
  qteRunId += 1;
  qteLock = false;
  clearTimeout(qteTimer); clearTimeout(qteFailTimer); clearTimeout(qteAdvTimer);
  ui.showQte(node);
  beginQteStep(node, 0);
}

function beginQteStep(node, index) {
  const q = ui.qte;
  if (!q) return;
  if (index >= node.steps.length) {
    finishQte(true);
    return;
  }
  q.step = index;
  q.phase = 'run';
  q.startedAt = performance.now();
  qteDeadline = q.startedAt + node.window;
  clearTimeout(qteTimer);
  qteTimer = setTimeout(() => {
    if (ui.qte && ui.qte.phase === 'run') failQte();
  }, node.window + 30);
}

function markQteStep(ok) {
  ui.qteStepResult(ok);
  if (ok) qteDeadline = Number.MAX_SAFE_INTEGER;   // 换步间隙别被超时兜底误杀
}

function advanceQteStep() {
  // 直接进下一步，不留定时器空档（之前的延时会让下一键被判成"按错"）
  const node = ui.qte.node;
  beginQteStep(node, ui.qte.step + 1);
}

function finishQte(ok) {
  qteLock = true;
  const runId = qteRunId;
  clearTimeout(qteTimer); clearTimeout(qteFailTimer); clearTimeout(qteAdvTimer);
  const node = ui.qte.node;
  const branch = ok ? node.success : node.fail;
  const qch = chapterFromNode(node.id || currentNode);
  markPath(qch, `ch${qch + 1}_qte_${ok ? 'ok' : 'fail'}`, ok ? 'QTE 成功' : 'QTE 失败');
  applyEffects(branch.effects);
  save();
  setTimeout(() => { if (runId === qteRunId) runNode(branch.next); }, 520);
}

function failQte() {
  if (qteLock) return;
  qteLock = true;
  const runId = qteRunId;
  markQteStep(false);
  qteFailTimer = setTimeout(() => { if (runId === qteRunId) finishQte(false); }, 620);
}

// ---------- 交互 ----------
function handleAction(action) {
  if (action === 'btn-start') {
    clearSave();
    setState(blankState());
    state.started = true;
    state.chapter = 0;
    save();
    showChapterIntro(0, 'ch1_start');
    return;
  }
  if (action === 'btn-continue') {
    const s = load();
    if (!s) return;
    currentScene = null;
    ui.setChapter(CHAPTERS[s.chapter]?.title || '');
    runNode(s.node);
    return;
  }
  if (action === 'btn-chapters') {
    ui.showChapterSelect(CHAPTERS, state.unlocked ?? 0);
    return;
  }
  if (action?.startsWith('chapter:')) {
    const idx = Number(action.split(':')[1]);
    const base = blankState();
    base.started = true;
    base.chapter = idx;
    base.unlocked = Math.max(state.unlocked ?? 0, idx);
    setState(base);
    save();
    showChapterIntro(idx, CHAPTERS[idx].entry);
    return;
  }
  if (action === 'btn-back-title') {
    showTitleScreen();
    ui.setChapter('');
    return;
  }
  if (action?.startsWith('choice:')) {
    const i = Number(action.split(':')[1]);
    pickChoice(i);
    return;
  }
  if (action === 'btn-flow-next') {
    const cb = ui._flowCb;
    ui._flowCb = null;
    if (cb) cb();
    return;
  }
  if (action === 'btn-again') {
    showTitleScreen();
  }
}

function pickChoice(i) {
  if (ui.mode !== 'choice' || !ui.choices) return;
  const opt = ui.choices[i];
  if (!opt) return;
  if (opt.path) markPath(chapterFromNode(currentNode), opt.path, opt.text);
  applyEffects(opt.effects);
  save();
  ui.setMode('line');
  runNode(opt.next);
}

function advanceLine() {
  if (ui.mode !== 'line') return;
  if (ui.revealLine()) return;
  const node = NODES[ui.lineNodeId || currentNode];
  if (node && node.next) runNode(node.next);
}

// 统一指针入口：UI 命中优先，其次 3D 热区
window.addEventListener('pointerdown', (e) => {
  window.__clicks = (window.__clicks || 0) + 1;
  if (ui.mode === 'card') return;
  const hit = ui.hitTest(e.clientX, e.clientY);
  if (hit) { handleAction(hit.action); return; }

  if (ui.mode === 'investigate') {
    const id = stage.pick(e.clientX, e.clientY);
    if (!id) return;
    const node = NODES[currentNode];
    const hs = node.hotspots.find((h) => h.id === id);
    if (!hs || invProgress[currentNode].has(id)) return;
    invProgress[currentNode].add(id);
    state.inv[currentNode] = [...invProgress[currentNode]];
    stage.markFound(id);
    applyEffects(hs.effects);
    ui.updateInvestigageFound(invProgress[currentNode]);
    ui.toast(`${hs.label}：${hs.desc}`, 3600);
    save();
    const all = invProgress[currentNode].size >= node.hotspots.length;
    if (all) {
      ui.toast('线索已收集完整', 1400);
      setTimeout(() => runNode(node.next), 1200);
    }
    return;
  }

  if (ui.mode === 'line') advanceLine();
  if (ui.mode === 'end') { /* 按钮处理 */ }
});

window.addEventListener('keydown', (e) => {
  if (ui.mode === 'qte' && ui.qte && ui.qte.phase === 'run' && !qteLock) {
    const step = ui.qte.node.steps[ui.qte.step];
    const key = e.key.toUpperCase();
    if (key === step.key) {
      markQteStep(true);
      if (ui.qte.step + 1 >= ui.qte.node.steps.length) {
        setTimeout(() => finishQte(true), 260);
      } else {
        advanceQteStep();
      }
    } else if (/^[A-Z]$/.test(key)) {
      failQte();
    }
    e.preventDefault();
    return;
  }
  if (e.key === ' ' || e.key === 'Enter') {
    if (ui.mode === 'line') { e.preventDefault(); advanceLine(); }
  }
  if (/^[1-4]$/.test(e.key) && ui.mode === 'choice') {
    pickChoice(Number(e.key) - 1);
  }
});

// ---------- 主循环 ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  // 关系值给 HUD
  ui.rel = state.rel;

  stage.update(dt, t);

  // 热区标签跟随投影
  if (ui.mode === 'investigate' && currentNode) {
    const node = NODES[currentNode];
    const labels = [];
    for (const hs of node.hotspots) {
      const p = stage.project(hs.id);
      if (p) labels.push({ id: hs.id, label: hs.label, x: p.x, y: p.y, visible: p.visible });
    }
    ui.setHotspotLabels(labels);
  } else {
    ui.setHotspotLabels([]);
  }

  // QTE 超时兜底（防止 setTimeout 被节流）
  if (ui.mode === 'qte' && ui.qte && ui.qte.phase === 'run' && !qteLock) {
    if (performance.now() > qteDeadline + 40) failQte();
  }

  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => stage.resize());

// ---------- 启动 ----------
function showTitleScreen() {
  const canContinue = hasSave() && !String(state.node || '').startsWith('end_');
  ui.showTitle({ title: '觉醒协议', sub: '2038 · 底特律 · 一个家庭护理型仿生人的七十二小时', hasSave: canContinue });
}

ui.setChapter('');
// 标题页也给一点氛围：先把公寓建起来，相机缓慢漂移
stage.build(SCENES.apartment);
currentScene = 'apartment';
stage.setCamera({ pos: [0.2, 2.1, 6.8], look: [0.2, 1.1, -1.2] }, true);
showTitleScreen();

// 供自动化验收使用（不影响正常游玩）
window.__game = {
  get mode() { return ui.mode; },
  get state() { return state; },
  runNode, advance: () => advanceLine(), choose: (i) => pickChoice(i),
  hotspot: (id) => {
    const node = NODES[currentNode];
    const hs = node?.hotspots?.find((h) => h.id === id);
    if (!hs) return false;
    invProgress[currentNode].add(id);
    state.inv[currentNode] = [...invProgress[currentNode]];
    stage.markFound(id);
    applyEffects(hs.effects);
    ui.updateInvestigageFound(invProgress[currentNode]);
    save();
    if (invProgress[currentNode].size >= node.hotspots.length) setTimeout(() => runNode(node.next), 300);
    return true;
  },
  press: (k) => {
    const step = ui.qte?.node?.steps?.[ui.qte.step];
    if (!step) return;
    if (k.toUpperCase() === step.key) {
      markQteStep(true);
      if (ui.qte.step + 1 >= ui.qte.node.steps.length) setTimeout(() => finishQte(true), 200);
      else advanceQteStep();
    } else failQte();
  },
  skipCard: () => ui.skipCard(),
  action: (name) => handleAction(name),
  get ui() { return ui; },
  get stage() { return stage; },
  get qteLock() { return qteLock; },
  get qteStep() { return ui.qte ? ui.qte.step : -1; },
  chapterIntro: showChapterIntro,
};

requestAnimationFrame(frame);
