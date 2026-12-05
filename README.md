# 觉醒协议 · AWAKENING PROTOCOL

一个「底特律：变人」风格的 Web 互动叙事 Demo。three.js 负责 3D 场景与拾取，p5.js 负责全部 2D UI，
纯静态文件、无构建工具、无后端。

## 目录

```
detroit-demo/
├─ index.html              # 入口：importmap、三层容器（3D / UI / 扫描线）、加载遮罩
├─ vendor/
│  └─ p5-shim.js           # 把 p5 官方 UMD 包成 ES module（jsDelivr 的 /+esm 会毁掉 textSize）
└─ src/
   ├─ main.js              # 引擎：节点解释器、输入路由、QTE 计时、存读档挂点、__game 调试口
   ├─ engine/
   │  ├─ state.js          # 状态：flags / 关系值 / 已走路径 / 调查进度 / localStorage 存读档
   │  ├─ scene3d.js        # 3D：数据驱动建场景、光照、人物、雨、热区拾取与投影
   │  └─ ui.js             # p5：对话框、选项、QTE、热区标注、关系条、流程图、结局卡
   └─ data/
      └─ story.js          # 数据层：场景（几何体清单）、剧情节点、分支图 —— 加章节只改这里
```

## 运行

```bash
# 在 detroit-demo 目录下
python -m http.server 8080
# 打开 http://127.0.0.1:8080/
```

需要联网（three / p5 从 CDN 取）。

## 操作

| 操作 | 说明 |
|---|---|
| 点击 / 空格 / 回车 | 推进对话（第一次点补全文字，第二次下一句） |
| 鼠标 1-4 / 数字键 | 选择对话选项 |
| 点击场景里的光环 | 调查热区（标签会跟着 3D 投影走） |
| 屏幕提示的字母键 | QTE：按顺序按对，超时或按错即失败 |
| 标题页按钮 | 开始新游戏 / 继续上次进度 / 章节选择 |

## 设计说明（20 行内）

1. 三章：公寓（异常信号）→ 维修中心（记忆裂痕）→ 天台（雨停之前）。
2. 每章 = 开场 → 调查热区 → 对话抉择 → QTE → 章末分支图。
3. 状态字段：`flags`（clue*、hid/reported、kidSafe/kidHurt、shared/withheld、escaped/captured、stay/leave/erase）、`rel.su / rel.k3`（0-100）、`path[]`（走过的分支键）、`endings[]`。
4. QTE 成败写 `kidSafe|kidHurt`、`escaped|captured`，直接参与结局判定。
5. 结局分支：kidHurt 或 captured → 碎片；erase → 净空；leave 且 k3≥45（或已交备份）→ 觉醒；leave 但信任不足 → 碎片；stay → 守序。
6. 章末流程图用 `FLOWS[chapter]` 的节点/边绘制，`state.path` 里的键点亮已走路径。
7. 引擎只认节点类型（line / choice / investigate / qte / branch / chapterEnd / end），新章节写在 `story.js` 即可。
8. 场景由 `SCENES` 里的几何体清单拼装（box/plane/cyl/sphere/figure/neon/rain），热区用隐形球拾取。
9. 存读档：每次节点切换都写 localStorage（含调查进度），刷新后「继续」回到上次节点。

## 已知限制

- p5 官方只发 UMD，`vendor/p5-shim.js` 用 `import` 把它当 ES module 引进来；直接换成 jsDelivr 的 `/+esm` 会让 `textSize` 失效（字号恒为 12px）。
- 场景全部是程序化几何体，没有贴图与音效。
- `window.__game` 是留给自动化验收的调试口（可读 state、跑节点、模拟按键），不影响正常游玩。
