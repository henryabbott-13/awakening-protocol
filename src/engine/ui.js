// 2D 层：p5.js 画所有 UI —— 对话框、选项、QTE、热区标注、关系值、分支流程图。
import p5 from 'p5';

const FONT = (() => {
  const cands = ['Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', 'sans-serif'];
  for (const f of cands) {
    try { if (document.fonts && document.fonts.check(`16px "${f}"`)) return f; } catch (e) {}
  }
  return 'sans-serif';
})();
const C = {
  ink: '#e9f0ff',
  dim: '#8b9ab8',
  cyan: '#5fe1ff',
  amber: '#ffd166',
  pink: '#ff4f7a',
  panel: 'rgba(9,13,20,0.86)',
  panel2: 'rgba(14,20,30,0.92)',
  line: 'rgba(120,160,220,0.28)',
};

export class UI {
  constructor(host, opts = {}) {
    this.host = host;
    this.onAction = opts.onAction || (() => {});
    this.buttons = [];
    this.mode = 'boot';
    this.chapterTitle = '';
    this.hotspotLabels = [];
    this.toastMsg = '';
    this.toastUntil = 0;
    this.t0 = 0;
    this.line = null;
    this.choices = null;
    this.inv = null;
    this.qte = null;
    this.qteFlash = 0;
    this.qteFlashOk = true;
    this.flow = null;
    this.ending = null;
    this.titleData = null;
    this.chapterSelect = null;
    this.letterbox = 0;

    this.sk = new p5((sk) => {
      sk.setup = () => {
        const cv = sk.createCanvas(sk.windowWidth, sk.windowHeight);
        cv.position(0, 0);
        cv.style('pointer-events', 'none');
        cv.style('position', 'absolute');
        sk.pixelDensity(1);
        sk.textFont(FONT);
        sk.frameRate(60);
        this.t0 = sk.millis();
      };
      sk.draw = () => this._draw(sk);
      sk.windowResized = () => sk.resizeCanvas(sk.windowWidth, sk.windowHeight);
    }, host);
  }

  // ---------- 对外接口 ----------
  setChapter(title) { this.chapterTitle = title || ''; }

  showTitle(data) {
    this.mode = 'title';
    this.titleData = data;
    this.letterbox = 1;
  }

  showChapterSelect(chapters, unlocked) {
    this.mode = 'chapters';
    this.chapterSelect = { chapters, unlocked };
  }

  showChapterCard(chapter, cb) {
    this.mode = 'card';
    this.card = { chapter, until: performance.now() + 2600 };
    this._cardCb = cb;
    clearTimeout(this._cardTimer);
    this._cardTimer = setTimeout(() => this.skipCard(), 2600);
  }

  skipCard() {
    if (this.mode !== 'card') return;
    clearTimeout(this._cardTimer);
    const cb = this._cardCb;
    this._cardCb = null;
    if (cb) cb();
  }

  showLine(node, chapterTitle) {
    this.mode = 'line';
    this.chapterTitle = chapterTitle ?? this.chapterTitle;
    this.line = { speaker: node.speaker || '', text: node.text || '', shown: 0, done: false, at: performance.now() };
    this.choices = null;
    this.letterbox = 1;
  }

  revealLine() {
    if (!this.line) return false;
    if (!this.line.done) {
      this.line.shown = this.line.text.length;
      this.line.done = true;
      return true;
    }
    return false;
  }

  showChoices(node) {
    this.mode = 'choice';
    this.line = { speaker: node.speaker || '', text: node.prompt || '', shown: 9999, done: true, at: 0 };
    this.choices = node.options.map((o, i) => ({ ...o, index: i }));
    this.letterbox = 1;
  }

  showInvestigate(node, foundIds) {
    this.mode = 'investigate';
    this.inv = { node, found: new Set(foundIds), total: node.hotspots.length, hint: node.hint || '' };
    this.line = null;
    this.letterbox = 0.35;
  }

  updateInvestigageFound(foundIds) {
    if (this.inv) this.inv.found = new Set(foundIds);
  }

  showQte(node) {
    this.mode = 'qte';
    this.qte = {
      node,
      step: 0,
      startedAt: performance.now(),
      phase: 'run',          // run | ok | fail
      resultAt: 0,
      dots: node.steps.map(() => 'pending'),
    };
    this.letterbox = 0.6;
  }

  qteStepResult(ok) {
    if (!this.qte) return;
    const q = this.qte;
    q.dots[q.step] = ok ? 'ok' : 'fail';
    q.phase = ok ? 'ok' : 'fail';
    q.resultAt = performance.now();
    this.qteFlash = performance.now();
    this.qteFlashOk = ok;
  }

  showFlow(flow, state, cb) {
    this.mode = 'flow';
    this.flow = { data: flow, state, until: performance.now() + 900 };
    this._flowCb = cb;
    this.letterbox = 0;
  }

  showEnding(node) {
    this.mode = 'end';
    this.ending = node;
    this.letterbox = 0;
  }

  toast(text, ms = 2200) {
    this.toastMsg = text;
    this.toastUntil = performance.now() + ms;
  }

  setHotspotLabels(list) { this.hotspotLabels = list; }
  setMode(m) { this.mode = m; }

  hitTest(x, y) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }

  destroy() { if (this.sk) this.sk.remove(); }

  // ---------- 绘制 ----------
  _draw(sk) {
    sk.clear();
    sk.textFont(FONT);
    this.buttons = [];
    const W = sk.width, H = sk.height;
    const t = sk.millis() / 1000;

    this._vignette(sk, W, H);
    this._letterbox(sk, W, H);

    switch (this.mode) {
      case 'title': this._drawTitle(sk, W, H, t); break;
      case 'chapters': this._drawChapters(sk, W, H, t); break;
      case 'card': this._drawCard(sk, W, H, t); break;
      case 'line': this._drawLine(sk, W, H, t); break;
      case 'choice': this._drawChoice(sk, W, H, t); break;
      case 'investigate': this._drawInvestigate(sk, W, H, t); break;
      case 'qte': this._drawQte(sk, W, H, t); break;
      case 'flow': this._drawFlow(sk, W, H, t); break;
      case 'end': this._drawEnding(sk, W, H, t); break;
      default: break;
    }

    this._drawHud(sk, W, H, t);
    this._drawToast(sk, W, H);
    if (this.mode !== 'flow' && this.mode !== 'end') this._drawHotspotLabels(sk);
  }

  _vignette(sk, W, H) {
    const g = sk.drawingContext;
    if (!this._vg || this._vgW !== W || this._vgH !== H) {
      const grad = g.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.25, W / 2, H * 0.5, Math.max(W, H) * 0.78);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.55)');
      this._vg = grad; this._vgW = W; this._vgH = H;
    }
    g.fillStyle = this._vg;
    g.fillRect(0, 0, W, H);
  }

  _letterbox(sk, W, H) {
    const h = Math.max(0, this.letterbox) * Math.min(56, H * 0.06);
    if (h <= 0.5) return;
    sk.noStroke(); sk.fill(3, 5, 9);
    sk.rect(0, 0, W, h);
    sk.rect(0, H - h, W, h);
  }

  _panel(sk, x, y, w, h, alpha = 0.86, r = 10) {
    sk.push();
    sk.noStroke();
    sk.drawingContext.save();
    sk.drawingContext.shadowColor = 'rgba(0,0,0,0.55)';
    sk.drawingContext.shadowBlur = 24;
    sk.fill(9, 13, 20, alpha * 255);
    sk.rect(x, y, w, h, r);
    sk.drawingContext.restore();
    sk.stroke(120, 160, 220, 40);
    sk.noFill();
    sk.rect(x + 0.5, y + 0.5, w - 1, h - 1, r);
    sk.pop();
  }

  _button(sk, id, x, y, w, h, label, opts = {}) {
    const hover = sk.mouseX > x && sk.mouseX < x + w && sk.mouseY > y && sk.mouseY < y + h;
    const accent = opts.accent || C.cyan;
    sk.push();
    sk.noStroke();
    sk.fill(opts.primary ? 24 : 14, opts.primary ? 34 : 20, opts.primary ? 46 : 30, hover ? 245 : 200);
    sk.rect(x, y, w, h, 8);
    sk.stroke(accent + '');
    sk.drawingContext.strokeStyle = hover ? accent : 'rgba(120,160,220,0.35)';
    sk.drawingContext.lineWidth = 1;
    sk.noFill();
    sk.rect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
    if (hover) {
      sk.drawingContext.fillStyle = 'rgba(95,225,255,0.10)';
      sk.drawingContext.fillRect(x, y, 3, h);
    }
    sk.noStroke();
    sk.fill(opts.color || C.ink);
    sk.textSize(opts.size || 15);
    sk.textAlign(sk.LEFT, sk.CENTER);
    sk.text(label, x + 16, y + h / 2 + 0.5);
    sk.pop();
    this.buttons.push({ id, x, y, w, h, action: opts.action || id });
  }

  // ---------- 标题 ----------
  _drawTitle(sk, W, H, t) {
    const d = this.titleData || {};
    // 电影感的暗压，保证标题字在任何场景上都读得清
    sk.push();
    sk.noStroke();
    const g = sk.drawingContext;
    const grad = g.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
    grad.addColorStop(0, 'rgba(4,7,12,0.72)');
    grad.addColorStop(1, 'rgba(4,7,12,0.35)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    sk.pop();
    sk.push();
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.noStroke();
    sk.fill(233, 240, 255, 240);
    sk.textSize(Math.min(58, W * 0.095));
    sk.text(d.title || '觉醒协议', W / 2, H * 0.33);
    sk.fill(139, 154, 184, 230);
    sk.textSize(Math.min(15, W * 0.032));
    sk.text(d.sub || '', W / 2, H * 0.33 + Math.min(58, W * 0.095) * 0.78);
    sk.fill(95, 225, 255, 200);
    sk.textSize(12);
    sk.text('A  DETROIT-STYLE  INTERACTIVE  DEMO', W / 2, H * 0.33 - Math.min(58, W * 0.095) * 0.85);
    sk.pop();

    const bw = Math.min(300, W * 0.62), bh = 46;
    let by = H * 0.56;
    this._button(sk, 'btn-start', W / 2 - bw / 2, by, bw, bh, '开始新游戏', { primary: true });
    if (d.hasSave) {
      by += bh + 12;
      this._button(sk, 'btn-continue', W / 2 - bw / 2, by, bw, bh, '继续上次进度');
    }
    by += bh + 12;
    this._button(sk, 'btn-chapters', W / 2 - bw / 2, by, bw, bh, '章节选择');

    sk.push();
    sk.fill(90, 104, 128, 180);
    sk.textSize(11);
    sk.textAlign(sk.CENTER, sk.BOTTOM);
    sk.text('点击 / 空格 推进对话 · 数字键 1-4 选择 · QTE 按屏幕提示的字母键', W / 2, H - 22);
    sk.pop();
  }

  // ---------- 章节选择 ----------
  _drawChapters(sk, W, H, t) {
    const cs = this.chapterSelect || { chapters: [], unlocked: 0 };
    sk.push();
    sk.noStroke(); sk.fill(233, 240, 255);
    sk.textSize(24); sk.textAlign(sk.LEFT, sk.TOP);
    sk.text('章节选择', 40, 54);
    sk.fill(120, 136, 160); sk.textSize(12);
    sk.text('已解锁的章节可以直接进入（进度会覆盖当前存档）', 40, 90);
    sk.pop();

    let y = 140;
    for (let i = 0; i < cs.chapters.length; i++) {
      const ch = cs.chapters[i];
      const locked = i > cs.unlocked;
      const w = Math.min(560, W - 80), h = 76;
      sk.push();
      sk.noStroke();
      sk.fill(locked ? 12 : 16, locked ? 16 : 22, locked ? 22 : 32, 220);
      sk.rect(40, y, w, h, 10);
      sk.stroke(locked ? 'rgba(90,100,120,0.25)' : 'rgba(95,225,255,0.35)');
      sk.noFill(); sk.rect(40.5, y + 0.5, w - 1, h - 1, 10);
      sk.noStroke();
      sk.fill(locked ? 110 : 233, locked ? 118 : 240, locked ? 132 : 255);
      sk.textSize(16); sk.textAlign(sk.LEFT, sk.TOP);
      sk.text(ch.title, 62, y + 16);
      sk.fill(120, 136, 160); sk.textSize(11.5);
      sk.text(locked ? '未解锁' : ch.sub, 62, y + 44);
      sk.pop();
      if (!locked) this.buttons.push({ id: 'ch-' + i, x: 40, y, w, h, action: 'chapter:' + i });
      y += h + 14;
    }
    this._button(sk, 'btn-back-title', 40, H - 90, 160, 44, '返回标题');
  }

  // ---------- 章节开场卡 ----------
  _drawCard(sk, W, H, t) {
    const c = this.card;
    if (!c) return;
    const left = Math.max(0, (c.until - performance.now()) / 600);
    const a = Math.min(1, left) * 255;
    sk.push();
    sk.noStroke();
    sk.fill(6, 9, 14, Math.min(255, a * 0.9));
    sk.rect(0, 0, W, H);
    sk.fill(233, 240, 255, a);
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.textSize(Math.min(30, W * 0.062));
    sk.text(c.chapter.title, W / 2, H * 0.46);
    sk.fill(120, 200, 255, a);
    sk.textSize(12);
    sk.text(c.chapter.sub, W / 2, H * 0.46 + 40);
    sk.pop();
  }

  // ---------- 对话 ----------
  _drawLine(sk, W, H, t) {
    if (!this.line) return;
    const typeMs = (performance.now() - this.line.at) * 0.055;
    this.line.shown = Math.min(this.line.text.length, Math.floor(typeMs));
    if (this.line.shown >= this.line.text.length) this.line.done = true;

    const pad = Math.max(18, W * 0.045);
    const boxH = Math.min(190, H * 0.30);
    const y = H - boxH - pad - 26;
    this._panel(sk, pad, y, W - pad * 2, boxH, 0.88, 12);

    sk.push();
    sk.noStroke();
    sk.fill(95, 225, 255);
    sk.textSize(12.5); sk.textAlign(sk.LEFT, sk.TOP);
    sk.text((this.line.speaker || '').toUpperCase(), pad + 22, y + 18);

    sk.fill(233, 240, 255);
    sk.textSize(Math.min(17, W * 0.037));
    const txt = this.line.text.slice(0, this.line.shown);
    sk.text(txt, pad + 22, y + 46, W - pad * 2 - 44, boxH - 70);

    if (this.line.done) {
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2));
      sk.fill(140, 200, 255, 255 * blink);
      sk.textSize(11); sk.textAlign(sk.RIGHT, sk.BOTTOM);
      sk.text('点击继续 ▸', W - pad - 22, y + boxH - 16);
    }
    sk.pop();
  }

  _drawChoice(sk, W, H, t) {
    if (!this.line) return;
    const pad = Math.max(18, W * 0.045);

    // 左侧：说话人与提示
    const lw = Math.min(420, W * 0.42);
    const lh = Math.min(200, H * 0.34);
    const ly = H - lh - pad - 40;
    this._panel(sk, pad, ly, lw, lh, 0.86, 12);
    sk.push();
    sk.noStroke(); sk.fill(95, 225, 255); sk.textSize(12.5);
    sk.textAlign(sk.LEFT, sk.TOP);
    sk.text((this.line.speaker || '').toUpperCase(), pad + 20, ly + 18);
    sk.fill(233, 240, 255); sk.textSize(Math.min(16.5, W * 0.034));
    sk.text(this.line.text, pad + 20, ly + 44, lw - 40, lh - 60);
    sk.pop();

    // 右侧：选项
    const bw = Math.min(430, W * 0.46);
    const bh = 62, gap = 10;
    const totalH = this.choices.length * (bh + gap);
    let by = H - totalH - pad - 30;
    const bx = W - bw - pad;
    for (let i = 0; i < this.choices.length; i++) {
      const o = this.choices[i];
      const hover = sk.mouseX > bx && sk.mouseX < bx + bw && sk.mouseY > by && sk.mouseY < by + bh;
      sk.push();
      sk.noStroke();
      sk.fill(hover ? 26 : 14, hover ? 38 : 21, hover ? 52 : 31, 232);
      sk.rect(bx, by, bw, bh, 8);
      sk.drawingContext.strokeStyle = hover ? 'rgba(95,225,255,0.9)' : 'rgba(120,160,220,0.32)';
      sk.drawingContext.lineWidth = 1;
      sk.noFill(); sk.rect(bx + 0.5, by + 0.5, bw - 1, bh - 1, 8);
      sk.noStroke();
      sk.fill(95, 225, 255, 220); sk.textSize(11);
      sk.textAlign(sk.LEFT, sk.TOP);
      sk.text(String(i + 1), bx + 14, by + 12);
      sk.fill(233, 240, 255); sk.textSize(Math.min(15.5, W * 0.032));
      sk.text(o.text, bx + 38, by + 10);
      sk.fill(125, 140, 165); sk.textSize(11.5);
      sk.text(o.sub || '', bx + 38, by + 34);
      sk.pop();
      this.buttons.push({ id: 'opt-' + i, x: bx, y: by, w: bw, h: bh, action: 'choice:' + i });
      by += bh + gap;
    }
  }

  // ---------- 调查 ----------
  _drawInvestigate(sk, W, H, t) {
    if (!this.inv) return;
    const { node, found, total } = this.inv;
    sk.push();
    sk.noStroke(); sk.fill(95, 225, 255, 235);
    sk.textSize(12); sk.textAlign(sk.CENTER, sk.TOP);
    sk.text(this.chapterTitle.toUpperCase(), W / 2, 68);
    sk.fill(233, 240, 255, 210);
    sk.textSize(Math.min(15, W * 0.033));
    sk.text(node.hint || '', W / 2, 92);
    sk.fill(140, 200, 235, 220); sk.textSize(12);
    sk.text(`已找到 ${found.size} / ${total}`, W / 2, 118);
    sk.pop();

    // 进度点
    const cw = 10, gap = 8;
    const startX = W / 2 - (total * (cw + gap) - gap) / 2;
    for (let i = 0; i < node.hotspots.length; i++) {
      const on = found.has(node.hotspots[i].id);
      sk.push();
      sk.noStroke();
      sk.fill(on ? 95 : 40, on ? 225 : 50, on ? 255 : 60, on ? 255 : 200);
      sk.rect(startX + i * (cw + gap), 138, cw, 3, 2);
      sk.pop();
    }
  }

  _drawHotspotLabels(sk) {
    if (!this.hotspotLabels || !this.hotspotLabels.length) return;
    for (const h of this.hotspotLabels) {
      if (!h.visible) continue;
      const x = h.x, y = h.y;
      sk.push();
      sk.noStroke();
      const w = sk.textWidth(h.label) + 26;
      sk.fill(8, 12, 18, 226);
      sk.rect(x - w / 2, y - 40, w, 24, 12);
      sk.drawingContext.strokeStyle = 'rgba(95,225,255,0.7)';
      sk.noFill(); sk.rect(x - w / 2 + 0.5, y - 39.5, w - 1, 23, 12);
      sk.noStroke();
      sk.fill(233, 245, 255);
      sk.textSize(11.5); sk.textAlign(sk.CENTER, sk.CENTER);
      sk.text(h.label, x, y - 27.5);
      // 指示线
      sk.stroke(95, 225, 255, 120);
      sk.line(x, y - 16, x, y - 4);
      sk.pop();
    }
  }

  // ---------- QTE ----------
  _drawQte(sk, W, H, t) {
    const q = this.qte;
    if (!q) return;
    const cx = W / 2, cy = H * 0.52;
    const step = q.node.steps[q.step];
    const now = performance.now();
    const elapsed = now - q.startedAt;
    const phase = q.phase;

    sk.push();
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.noStroke();
    sk.fill(233, 240, 255, 235);
    sk.textSize(Math.min(18, W * 0.042));
    sk.text(q.node.prompt || '', cx, cy - 128);
    sk.fill(150, 168, 195);
    sk.textSize(12);
    sk.text(q.node.sub || '', cx, cy - 100);

    // 环形计时
    const prog = Math.min(1, elapsed / q.node.window);
    sk.noFill();
    sk.strokeWeight(3);
    sk.stroke(40, 52, 70, 210);
    sk.circle(cx, cy, 128);
    sk.stroke(phase === 'fail' ? 255 * 0 : 95, phase === 'fail' ? 79 : 225, phase === 'fail' ? 122 : 255, 235);
    sk.arc(cx, cy, 128, 128, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - prog));
    sk.strokeWeight(1);

    // 按键
    sk.noStroke();
    const flash = now - this.qteFlash < 160;
    const ok = this.qteFlashOk;
    sk.fill(flash ? (ok ? 95 : 255) : 18, flash ? (ok ? 225 : 79) : 26, flash ? (ok ? 255 : 122) : 36, 245);
    sk.rect(cx - 44, cy - 44, 88, 88, 14);
    sk.fill(233, 240, 255);
    sk.textSize(44);
    sk.text(step ? step.label : '—', cx, cy + 2);

    // 步骤点
    const dotW = 34, dgap = 10;
    const sx = cx - (q.node.steps.length * (dotW + dgap) - dgap) / 2;
    for (let i = 0; i < q.node.steps.length; i++) {
      const st = q.dots[i];
      sk.noStroke();
      sk.fill(st === 'ok' ? 95 : st === 'fail' ? 255 : 34,
              st === 'ok' ? 225 : st === 'fail' ? 79 : 44,
              st === 'ok' ? 255 : st === 'fail' ? 122 : 56, 230);
      sk.rect(sx + i * (dotW + dgap), cy + 92, dotW, 4, 2);
    }

    if (phase === 'ok') { sk.fill(95, 225, 255); sk.textSize(13); sk.text('HIT', cx, cy + 126); }
    if (phase === 'fail') { sk.fill(255, 79, 122); sk.textSize(13); sk.text('MISS', cx, cy + 126); }
    sk.pop();
  }

  // ---------- 分支流程图 ----------
  _drawFlow(sk, W, H, t) {
    const f = this.flow;
    if (!f) return;
    sk.push();
    sk.noStroke();
    sk.fill(5, 8, 13, 238);
    sk.rect(0, 0, W, H);
    sk.fill(233, 240, 255); sk.textSize(Math.min(22, W * 0.05));
    sk.textAlign(sk.LEFT, sk.TOP);
    sk.text(f.data.title, 40, 46);
    sk.fill(120, 140, 168); sk.textSize(11.5);
    sk.text('已走过的路径会亮起 · 白色高亮是你这次的选择', 40, 78);
    sk.pop();

    // 计算缩放
    const nodes = f.data.nodes;
    const minX = Math.min(...nodes.map((n) => n.x)), maxX = Math.max(...nodes.map((n) => n.x)) + 130;
    const minY = Math.min(...nodes.map((n) => n.y)), maxY = Math.max(...nodes.map((n) => n.y)) + 70;
    const padX = 40, padTop = 120, padBottom = 110;
    const aw = W - padX * 2, ah = H - padTop - padBottom;
    const s = Math.min(aw / (maxX - minX), ah / (maxY - minY), 1.35);
    const ox = padX + (aw - (maxX - minX) * s) / 2 - minX * s;
    const oy = padTop + (ah - (maxY - minY) * s) / 2 - minY * s;
    const TX = (x) => ox + x * s, TY = (y) => oy + y * s;

    const visited = new Set(f.state.path.map((p) => p.key));

    // 连线
    sk.push();
    sk.noFill();
    for (const [a, b] of f.data.edges) {
      const A = nodes.find((n) => n.id === a), B = nodes.find((n) => n.id === b);
      if (!A || !B) continue;
      const live = visited.has(a) && visited.has(b);
      if (live) sk.stroke(95, 225, 255, 210); else sk.stroke(86, 100, 124, 110);
      sk.strokeWeight(live ? 2 : 1);
      const x1 = TX(A.x + 55), y1 = TY(A.y + 26), x2 = TX(B.x + 55), y2 = TY(B.y);
      const my = (y1 + y2) / 2;
      sk.bezier(x1, y1, x1, my, x2, my, x2, y2);
    }
    sk.pop();

    // 节点
    for (const n of nodes) {
      const on = visited.has(n.id);
      const x = TX(n.x), y = TY(n.y);
      const w = 110 * s, h = 52 * s;
      sk.push();
      sk.noStroke();
      sk.fill(on ? 18 : 10, on ? 26 : 14, on ? 38 : 21, 240);
      sk.rect(x, y, w, h, 8);
      if (on) {
        if (n.kind === 'fail') sk.stroke(255, 79, 122, 240);
        else if (n.kind === 'ok') sk.stroke(95, 225, 255, 240);
        else sk.stroke(255, 209, 102, 240);
        sk.strokeWeight(1.8);
      } else {
        sk.stroke(96, 112, 138, 120);
        sk.strokeWeight(1);
      }
      sk.noFill();
      sk.rect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
      sk.noStroke();
      if (on) sk.fill(233, 240, 255, 255);
      else sk.fill(126, 140, 162, 220);
      sk.textAlign(sk.CENTER, sk.CENTER);
      sk.textSize(Math.max(10, 12.5 * Math.min(1, s)));
      sk.text(n.label, x + w / 2, y + h / 2);
      sk.pop();
    }

    this._button(sk, 'btn-flow-next', W / 2 - 100, H - 78, 200, 44, '继续', { primary: true });
    sk.push(); sk.noStroke(); sk.fill(100, 116, 140); sk.textSize(11); sk.textAlign(sk.CENTER, sk.TOP);
    sk.text('分支节点来自 story.js 的 FLOWS 数据', W / 2, H - 26);
    sk.pop();
  }

  // ---------- 结局 ----------
  _drawEnding(sk, W, H, t) {
    const e = this.ending;
    if (!e) return;
    const accent = '#' + (e.tone ?? 0x5fe1ff).toString(16).padStart(6, '0');
    sk.push();
    sk.noStroke();
    sk.fill(4, 6, 10, 232);
    sk.rect(0, 0, W, H);
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.fill(accent);
    sk.textSize(12);
    sk.text('CHAPTER END / ENDING', W / 2, H * 0.26);
    sk.fill(233, 240, 255);
    sk.textSize(Math.min(40, W * 0.075));
    sk.text(e.title, W / 2, H * 0.34);
    sk.fill(170, 184, 208);
    sk.textSize(Math.min(15, W * 0.033));
    sk.textAlign(sk.CENTER, sk.TOP);
    sk.text(e.text, W * 0.14, H * 0.44, W * 0.72);
    sk.pop();

    this._button(sk, 'btn-again', W / 2 - 110, H - 120, 220, 44, '回到标题');
    sk.push(); sk.noStroke(); sk.fill(110, 126, 150); sk.textSize(11); sk.textAlign(sk.CENTER, sk.BOTTOM);
    sk.text('已解锁结局：' + (this.endingsSummary || ''), W / 2, H - 58);
    sk.pop();
  }

  // ---------- HUD ----------
  _drawHud(sk, W, H, t) {
    if (this.mode === 'title' || this.mode === 'chapters' || this.mode === 'flow' || this.mode === 'end') return;
    sk.push();
    sk.noStroke();
    sk.fill(120, 150, 190, 150);
    sk.textSize(10.5); sk.textAlign(sk.LEFT, sk.TOP);
    sk.text((this.chapterTitle || '').toUpperCase(), 24, 22);

    // 关系值
    const rel = this.rel || { su: 50, k3: 30 };
    const bx = W - 176, by = 22;
    const rows = [['苏女士', rel.su, '#ff9ab0'], ['K-3', rel.k3, '#ffd166']];
    rows.forEach(([label, v, col], i) => {
      const y = by + i * 26;
      sk.fill(120, 136, 160, 190); sk.textSize(9.5); sk.textAlign(sk.LEFT, sk.TOP);
      sk.text(label, bx, y);
      sk.noStroke(); sk.fill(24, 30, 40, 220);
      sk.rect(bx + 46, y + 3, 62, 4, 2);
      sk.fill(col);
      sk.rect(bx + 46, y + 3, 62 * (v / 100), 4, 2);
      sk.fill(150, 165, 190, 200); sk.textSize(9);
      sk.textAlign(sk.RIGHT, sk.TOP);
      sk.text(String(Math.round(v)), bx + 120, y - 1);
    });
    sk.pop();
  }

  _drawToast(sk, W, H) {
    if (!this.toastMsg || performance.now() > this.toastUntil) return;
    const a = Math.min(1, (this.toastUntil - performance.now()) / 400);
    sk.push();
    sk.noStroke();
    const w = Math.min(560, W - 48), h = 40;
    const x = W / 2 - w / 2, y = 46;
    sk.fill(10, 16, 24, 235 * a);
    sk.rect(x, y, w, h, 8);
    sk.drawingContext.strokeStyle = 'rgba(95,225,255,' + (0.75 * a) + ')';
    sk.noFill(); sk.rect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
    sk.noStroke();
    sk.fill(233, 243, 255, 255 * a);
    sk.textSize(12.5); sk.textAlign(sk.LEFT, sk.CENTER);
    sk.text(this.toastMsg, x + 16, y + h / 2);
    sk.pop();
  }
}
