// p5 官方只发布 UMD 构建；用这个薄壳把它包成 ES module，
// 这样 index.html 的 importmap 可以同时给 three 和 p5 用（都走 CDN）。
// 注意：不能直接用 jsDelivr 的 /+esm —— 那份是 esbuild 转的，textSize 等
// 基于 defineProperty 的属性会失效（实测字号永远 12px）。
import 'https://cdn.jsdelivr.net/npm/p5@1.9.4/lib/p5.min.js';

const p5 = window.p5;
if (!p5) throw new Error('p5 未能从 CDN 加载');
export default p5;
