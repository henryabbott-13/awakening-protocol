// 3D 层：场景拼装、光照、相机、热区拾取。所有内容都由 story.js 的 objects 数据驱动。
import * as THREE from 'three';

const V = (arr) => new THREE.Vector3(arr[0], arr[1], arr[2]);

export class Stage {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 220);
    this.camera.position.set(0, 2, 6);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.camPos = this.camera.position.clone();
    this.camLook = new THREE.Vector3(0, 1.2, 0);
    this.camPosTarget = this.camPos.clone();
    this.camLookTarget = this.camLook.clone();

    this.hotspots = new Map();   // id -> {ring, mesh, found, label}
    this.enabled = new Set();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.rain = null;
    this.lights = [];
    this.clock = 0;
    this._buildSceneryBackdrop();
  }

  _buildSceneryBackdrop() {
    const g = new THREE.Group();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.2;
    g.add(floor);
    this.backdrop = g;
    this.scene.add(g);
  }

  // ---- 场景构建 ----
  build(data) {
    this._dispose(this.root);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.hotspots.clear();
    this.enabled.clear();
    this.rain = null;
    this.lights = [];

    this.scene.background = new THREE.Color(data.bg ?? 0x0a0c12);
    this.scene.fog = data.fog
      ? new THREE.Fog(new THREE.Color(data.fog[0]), data.fog[1], data.fog[2])
      : null;

    for (const L of data.lights || []) {
      let light;
      if (L.t === 'hemi') light = new THREE.HemisphereLight(L.sky, L.ground, L.i);
      else if (L.t === 'dir') { light = new THREE.DirectionalLight(L.c, L.i); light.position.copy(V(L.p)); }
      else { light = new THREE.PointLight(L.c, L.i, L.d ?? 20, 2); light.position.copy(V(L.p)); }
      light.userData.flicker = !!L.flicker;
      this.lights.push(light);
      this.root.add(light);
    }

    for (const o of data.objects || []) this._addObject(o);
  }

  _addObject(o) {
    let mesh = null;
    switch (o.t) {
      case 'box':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(o.s[0], o.s[1], o.s[2]),
          new THREE.MeshStandardMaterial({ color: o.c ?? 0x888888, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.1,
            emissive: new THREE.Color(o.e ?? 0x000000), emissiveIntensity: o.e ? 0.9 : 0 }));
        break;
      case 'plane':
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.s[0], o.s[1]),
          new THREE.MeshStandardMaterial({ color: o.c ?? 0x999999, roughness: 0.9, side: THREE.DoubleSide,
            emissive: new THREE.Color(o.e ?? 0x000000), emissiveIntensity: o.e ? 0.9 : 0 }));
        break;
      case 'cyl':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.r1, o.r2 ?? o.r1, o.h, 16),
          new THREE.MeshStandardMaterial({ color: o.c ?? 0x777777, roughness: 0.7 }));
        break;
      case 'sphere': {
        const mat = new THREE.MeshStandardMaterial({ color: o.c ?? 0xffffff, roughness: 0.35,
          emissive: new THREE.Color(o.e ?? 0x000000), emissiveIntensity: o.e ? 1.4 : 0 });
        mesh = new THREE.Mesh(new THREE.SphereGeometry(o.r, 24, 18), mat);
        break;
      }
      case 'figure':
        mesh = this._figure(o);
        break;
      case 'neon':
        mesh = this._neonSign(o);
        break;
      case 'rain':
        this._rain(o);
        return;
      default:
        return;
    }
    if (!mesh) return;
    mesh.position.copy(V(o.p || [0, 0, 0]));
    if (o.rot) mesh.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.name) mesh.userData.figure = o.name;
    this.root.add(mesh);

    if (o.hot) {
      // 拾取用的大号隐形球（小物件也能点中），ring 只负责好看
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 12, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.copy(mesh.position);
      hit.userData.hotspot = o.hot;
      this.root.add(hit);
      mesh.userData.hotspot = o.hot;

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.012, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x5fe1ff, transparent: true, opacity: 0.85 })
      );
      ring.position.copy(mesh.position).add(new THREE.Vector3(0, o.t === 'plane' ? 0 : 0.14, o.t === 'plane' ? 0.06 : 0));
      ring.visible = false;
      this.root.add(ring);
      this.hotspots.set(o.hot, { ring, mesh, hit, found: false, label: o.hot });
    }
  }

  _figure(o) {
    const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: o.c ?? 0x1d2733, roughness: 0.55, metalness: 0.35 });
    const accent = new THREE.MeshStandardMaterial({ color: o.accent ?? 0x4fd1ff, emissive: new THREE.Color(o.accent ?? 0x4fd1ff), emissiveIntensity: 1.6 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.22), body);
    torso.position.y = 1.06; g.add(torso);

    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.2), body);
    hip.position.y = 0.72; g.add(hip);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), body);
    head.position.y = 1.46; g.add(head);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.02), accent);
    strip.position.set(0, 1.22, 0.112); g.add(strip);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), accent);
    led.position.set(0.055, 1.47, 0.12); g.add(led);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.66, 0.14), body);
      leg.position.set(0.09 * s, 0.33, 0); g.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.5, 0.1), body);
      arm.position.set(0.225 * s, 1.05, 0); g.add(arm);
    }
    g.userData.idleBase = 0;
    return g;
  }

  _neonSign(o) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 192;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = 'bold 120px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#' + new THREE.Color(o.c).getHexString();
    ctx.shadowBlur = 40;
    ctx.fillStyle = '#' + new THREE.Color(o.c).getHexString();
    ctx.fillText(o.text || 'NEON', cv.width / 2, cv.height / 2);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(o.s[0], o.s[1]), mat);
    m.userData.neon = true;
    return m;
  }

  _rain(o) {
    const count = o.count ?? 600;
    const pos = new Float32Array(count * 3);
    const [w, h, d] = o.area || [20, 14, 20];
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * w;
      pos[i * 3 + 1] = Math.random() * h;
      pos[i * 3 + 2] = (Math.random() - 0.5) * d;
      speed[i] = 6 + Math.random() * 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: o.c ?? 0x9fc7ff, size: 0.055, transparent: true, opacity: 0.7, depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.speed = speed;
    pts.userData.area = o.area || [20, 14, 20];
    this.root.add(pts);
    this.rain = pts;
  }

  _dispose(group) {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
    this.scene.remove(group);
  }

  // ---- 相机 ----
  setCamera(cam, instant = false) {
    if (!cam) return;
    if (cam.pos) this.camPosTarget.copy(V(cam.pos));
    if (cam.look) this.camLookTarget.copy(V(cam.look));
    if (instant) {
      this.camPos.copy(this.camPosTarget);
      this.camLook.copy(this.camLookTarget);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }
  }

  // ---- 热区 ----
  setHotspots(list) {
    this.enabled = new Set((list || []).map((h) => h.id));
    for (const [id, h] of this.hotspots) h.ring.visible = this.enabled.has(id) && !h.found;
  }

  markFound(id) {
    const h = this.hotspots.get(id);
    if (!h) return;
    h.found = true;
    h.ring.visible = false;
    h.mesh.traverse((o) => {
      if (o.material && o.material.color) o.material.color.offsetHSL(0, -0.2, 0.1);
    });
  }

  resetFound() {
    for (const [, h] of this.hotspots) { h.found = false; h.ring.visible = true; }
  }

  pick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [];
    for (const [id, h] of this.hotspots) if (this.enabled.has(id) && !h.found) targets.push(h.hit || h.mesh);
    if (!targets.length) return null;
    const hits = this.raycaster.intersectObjects(targets, true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj && !obj.userData.hotspot) obj = obj.parent;
    return obj ? obj.userData.hotspot : null;
  }

  project(id) {
    const h = this.hotspots.get(id);
    if (!h) return null;
    const v = h.mesh.position.clone();
    v.y += 0.16;
    v.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      visible: v.z < 1 && this.enabled.has(id) && !h.found,
      found: h.found,
    };
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ---- 每帧 ----
  update(dt, t) {
    this.clock = t;

    // 相机平滑
    const k = 1 - Math.pow(0.0015, dt);
    this.camPos.lerp(this.camPosTarget, k);
    this.camLook.lerp(this.camLookTarget, k);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // 热区光环：面向相机 + 呼吸
    for (const [id, h] of this.hotspots) {
      if (!h.ring.visible) continue;
      h.ring.lookAt(this.camera.position);
      const s = 1 + Math.sin(t * 2.2 + id.length) * 0.12;
      h.ring.scale.setScalar(s);
      h.ring.material.opacity = 0.5 + Math.sin(t * 2.6) * 0.25;
    }

    // 人物待机微动
    this.root.children.forEach((child) => {
      if (child.userData.figure) {
        child.position.y = Math.sin(t * 1.1 + child.position.x) * 0.008;
        const head = child.children.find((c) => c.geometry && c.geometry.type === 'SphereGeometry');
        if (head) head.rotation.y = Math.sin(t * 0.4) * 0.12;
      }
    });

    // 灯闪
    for (const L of this.lights) {
      if (L.userData.flicker) {
        const f = Math.sin(t * 13.1) * Math.sin(t * 3.7);
        L.intensity = (L.userData.base ?? (L.userData.base = L.intensity)) * (0.75 + 0.35 * (f > 0.4 ? 1 : 0.6));
      }
    }

    // 雨
    if (this.rain) {
      const pos = this.rain.geometry.attributes.position;
      const speeds = this.rain.userData.speed;
      const h = this.rain.userData.area[1];
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - speeds[i] * dt;
        if (y < 0) { y += h; }
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
