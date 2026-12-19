// The 3D scene: a twisting cube of rounded glossy blocks over a night runway.
// At the end of the runway a giant copy of the cube waits; you fly into it. Scrolling flies the camera
// from the hero down the runway, past one screen per project.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ACCENT = 0xa88bff;
const ACCENT_CSS = '#a88bff';
const SPACING = 9.5; // distance between screens along the runway
const Z0 = -4; // first screen
const PANEL_W = 5.2;
const PANEL_H = 3.25; // 16:10
const PANEL_Y = 2.45;
const SIDE_X = 4.6;
const EDGE_X = 5.4;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export async function start({ projects, setActive, setProgress }) {
  await Promise.all([
    document.fonts.load('italic 110px "Instrument Serif"'),
    document.fonts.load('500 40px "Inter Tight"'),
    document.fonts.load('400 24px "JetBrains Mono"'),
  ]).catch(() => {});

  const root = document.documentElement;
  const canvas = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x050505, 1);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050505, 26, 105);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(darkStudio(), 0.02).texture;

  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 260);
  // keep at least ~70 degrees of view across, so side screens stay on screen in narrow windows
  function fitFov() {
    const v = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) / camera.aspect));
    camera.fov = Math.min(80, Math.max(52, v));
    camera.updateProjectionMatrix();
  }
  fitFov();

  // ---------- runway ----------
  // The ground stops a little after the last screen; the giant cube floats beyond it.
  const EDGE_Z = Z0 - (projects.length - 1) * SPACING - 51;
  const BIG_Z = EDGE_Z - 14; // the giant cube at the end
  const GROUND_L = 70 - EDGE_Z;
  const GROUND_C = (70 + EDGE_Z) / 2;
  const groundTex = gridTexture();
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(40, GROUND_L / 4);
  groundTex.anisotropy = maxAniso;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, GROUND_L),
    new THREE.MeshBasicMaterial({ map: groundTex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = GROUND_C;
  scene.add(ground);

  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(EDGE_X * 2, GROUND_L),
    new THREE.MeshBasicMaterial({ color: 0x0c0c0e }),
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.004, GROUND_C);
  scene.add(strip);

  // orange edge lines, plus two faint outer lanes
  const lineGeo = new THREE.PlaneGeometry(1, GROUND_L);
  for (const [x, w, o, c] of [[-EDGE_X, 0.035, 0.4, 0xd6dcff], [EDGE_X, 0.035, 0.4, 0xd6dcff], [-13, 0.02, 0.1, 0xffffff], [13, 0.02, 0.1, 0xffffff]]) {
    const m = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false }));
    m.scale.x = w;
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.01, GROUND_C);
    scene.add(m);
  }

  const paint = new THREE.MeshBasicMaterial({ color: 0xe6e9ff, transparent: true, opacity: 0.28 });

  // centre-line dashes
  const dashGeo = new THREE.PlaneGeometry(0.16, 2.2);
  dashGeo.rotateX(-Math.PI / 2);
  const dashCount = Math.floor((4 - EDGE_Z) / 5);
  const dashes = new THREE.InstancedMesh(dashGeo, paint, dashCount);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    tmp.position.set(0, 0.012, 4 - i * 5);
    tmp.updateMatrix();
    dashes.setMatrixAt(i, tmp.matrix);
  }
  scene.add(dashes);

  // threshold "piano keys"
  const keyGeo = new THREE.PlaneGeometry(0.42, 3.4);
  keyGeo.rotateX(-Math.PI / 2);
  const keys = new THREE.InstancedMesh(keyGeo, paint, 12);
  for (let k = 0; k < 12; k++) {
    const side = k < 6 ? -1 : 1;
    tmp.position.set(side * (1.0 + (k % 6) * 0.72), 0.012, 9.2);
    tmp.updateMatrix();
    keys.setMatrixAt(k, tmp.matrix);
  }
  scene.add(keys);

  // edge lights and approach lights
  const glow = glowTexture();
  const edgePos = [];
  for (let z = 12; z > -120; z -= 3) edgePos.push(-EDGE_X - 0.25, 0.14, z, EDGE_X + 0.25, 0.14, z);
  scene.add(points(edgePos, glow, 0xeae6ff, 0.62));
  // approach lights in four colour rows
  ['#ffffff', '#c9d2ff', '#8c9dff', '#5b6dff'].forEach((col, r) => {
    const appPos = [];
    for (let rr = r; rr < 8; rr += 4) for (let c = -3; c <= 3; c++) appPos.push(c * 0.9, 0.16, -SPACING * (projects.length - 1) - 30 - rr * 3.2);
    scene.add(points(appPos, glow, new THREE.Color(col), 0.95));
  });

  // stars
  const starPos = [];
  for (let i = 0; i < 700; i++) starPos.push((Math.random() - 0.5) * 170, 7 + Math.random() * 46, 30 - Math.random() * 200);
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.6, fog: false }),
  );
  scene.add(stars);

  // light trails: long curves along both sides with streaks of light running down them
  const trailTex = trailTexture();
  trailTex.wrapS = THREE.RepeatWrapping;
  const trails = [];
  [[-1, 7.2, 0.6, 0xffffff], [-1, 8.6, 1.5, 0x8c9dff], [-1, 10.4, 0.9, 0xff8ad8],
    [1, 7.2, 0.6, 0xffffff], [1, 8.8, 1.7, 0x6ad7ff], [1, 10.6, 1.0, 0x8c9dff]].forEach(([side, x, h, col], k) => {
    const pts = [];
    for (let j = 0; j <= 12; j++) {
      const zz = 16 - (j / 12) * (16 - EDGE_Z);
      pts.push(new THREE.Vector3(side * (x + Math.sin(j * 0.9 + k) * 0.8), h + Math.sin(j * 0.6 + k * 2) * 0.5, zz));
    }
    const tex = trailTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(3 + (k % 3), 1);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.028, 5), mat));
    trails.push({ tex, speed: 0.05 + (k % 3) * 0.02 });
  });

  // horizon glow
  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 60),
    new THREE.MeshBasicMaterial({ map: horizonTexture(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
  );
  horizon.position.set(0, 24, -170); // bottom edge (the bright part) sits on the horizon
  scene.add(horizon);

  // ---------- cube of cubes ----------
  // 27 rounded, glossy blocks; every couple of seconds one layer twists.
  const STEP = 1.0;
  const cubeMat = new THREE.MeshPhysicalMaterial({
    color: 0x2338b8,
    metalness: 0.92,
    roughness: 0.14,
    iridescence: 1,
    iridescenceIOR: 1.85,
    iridescenceThicknessRange: [140, 820],
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.8,
  });
  const cubeGeo = new RoundedBoxGeometry(0.93, 0.93, 0.93, 5, 0.16);
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  function makeCube() {
    const group = new THREE.Group();
    const cubies = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const c = new THREE.Mesh(cubeGeo, cubeMat);
      c.position.set(x * STEP, y * STEP, z * STEP);
      group.add(c);
      cubies.push(c);
    }
    const pivot = new THREE.Object3D();
    group.add(pivot);
    let twist = null;
    let nextTwist = 1.2 + Math.random();
    function update(t) {
      if (!twist) {
        if (t < nextTwist) return;
        const axis = ['x', 'y', 'z'][Math.floor(Math.random() * 3)];
        const layer = Math.floor(Math.random() * 3) - 1;
        pivot.rotation.set(0, 0, 0);
        pivot.updateMatrixWorld();
        const moving = cubies.filter((c) => Math.round(c.position[axis] / STEP) === layer);
        moving.forEach((c) => pivot.attach(c));
        twist = { axis, moving, start: t, dir: Math.random() < 0.5 ? -1 : 1 };
        return;
      }
      const p = clamp01((t - twist.start) / 0.85);
      pivot.rotation[twist.axis] = ease(p) * (Math.PI / 2) * twist.dir;
      if (p >= 1) {
        pivot.updateMatrixWorld();
        for (const c of twist.moving) {
          group.attach(c);
          c.position.set(Math.round(c.position.x / STEP) * STEP, Math.round(c.position.y / STEP) * STEP, Math.round(c.position.z / STEP) * STEP);
        }
        twist = null;
        nextTwist = t + 1.6 + Math.random() * 1.4;
      }
    }
    return { group, update };
  }
  const heroCube = makeCube();
  const glass = heroCube.group;
  glass.scale.setScalar(0.74);
  scene.add(glass);
  const finale = makeCube();
  finale.group.scale.setScalar(4.2);
  finale.group.position.set(0, 7.5, BIG_Z);
  scene.add(finale.group);
  const bigRim = new THREE.PointLight(0xff8ad8, 900, 90);
  bigRim.position.set(-14, 20, BIG_Z + 14);
  const bigRim2 = new THREE.PointLight(0x6ad7ff, 700, 90);
  bigRim2.position.set(16, -2, BIG_Z + 12);
  scene.add(bigRim, bigRim2);
  const rim = new THREE.PointLight(0xff8ad8, 34, 12);
  const rim2 = new THREE.PointLight(0x6ad7ff, 26, 12);
  scene.add(rim, rim2);

  // ---------- project screens ----------
  const n = projects.length;
  const haloTex = haloTexture();
  const panels = projects.map((p, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const group = new THREE.Group();
    const tex = screenTexture(p, i, n);
    tex.anisotropy = maxAniso;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(PANEL_W, PANEL_H),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
    );
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x26262b });
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W + 0.035, PANEL_H + 0.035), frameMat);
    frame.position.z = -0.01;
    const barMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false });
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, 0.018), barMat);
    bar.position.y = -PANEL_H / 2 - 0.16;
    // faint deep-blue glow behind the screen, matching the cube
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W * 1.55, PANEL_H * 1.8), haloMat);
    halo.position.z = -0.06;
    const poleH = PANEL_Y - PANEL_H / 2;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.05, poleH, 0.05), new THREE.MeshBasicMaterial({ color: 0x1c1c20 }));
    pole.position.y = -PANEL_H / 2 - poleH / 2;
    group.add(halo, frame, screen, bar, pole);
    group.position.set(side * SIDE_X, PANEL_Y, Z0 - i * SPACING);
    group.rotation.y = -side * 0.5;
    screen.userData.index = i;
    scene.add(group);
    return { group, screen, frameMat, barMat, haloMat, side, z: Z0 - i * SPACING, scale: 1, zoom: 0 };
  });
  const screens = panels.map((p) => p.screen);

  // ---------- scroll + pointer ----------
  const heroEl = document.getElementById('hero');
  const workEl = document.getElementById('work');
  let workTop = 0;
  let workRun = 1;
  let fadeStart = 0;
  let RUN = 0.87; // share of the work scroll spent on the runway; the rest is the dive
  function measure() {
    workTop = workEl.offsetTop;
    workRun = Math.max(1, workEl.offsetHeight - innerHeight);
    // keep the 3D (the spinning cube) behind the statement that rises over it; fade once it's read
    const statementEl = document.getElementById('statement');
    fadeStart = statementEl ? statementEl.offsetTop + statementEl.offsetHeight - innerHeight : workTop + workRun;
    RUN = Math.min(0.95, Math.max(0.5, 1 - (innerHeight * 1.3) / workRun));
  }
  measure();

  const target = { a: 0, b: 0 };
  const cur = { a: 0, b: 0, px: 0, py: 0, roll: 0 };
  const pointer = new THREE.Vector2(2, 2);
  let pointerSeen = false;
  function readScroll() {
    const y = scrollY;
    target.a = clamp01(y / Math.max(1, workTop));
    target.b = clamp01((y - workTop) / workRun);
  }
  readScroll();
  cur.a = target.a;
  cur.b = target.b;
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    fitFov();
    measure();
    readScroll();
  });
  addEventListener('load', () => { measure(); readScroll(); });
  addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    pointerSeen = true;
  }, { passive: true });

  const ray = new THREE.Raycaster();
  let hovered = -1;
  addEventListener('click', (e) => {
    if (hovered < 0 || e.target.closest('a, button, .hud, .nav')) return;
    const link = projects[hovered].links[0];
    if (link) window.open(link.href, '_blank', 'noopener');
  });

  // ---------- camera path ----------
  const heroPos = new THREE.Vector3();
  const heroLook = new THREE.Vector3();
  const runPos = new THREE.Vector3(0, 2.05, 13);
  const runLook = new THREE.Vector3(0, 1.75, -30);
  const endZ = Z0 - (n - 1) * SPACING - 6;
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const accent = new THREE.Color(0xdfe4ff);
  const frameBase = new THREE.Color(0x26262b);

  const clock = new THREE.Clock();
  let active = -1;
  let lastVisible = null;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const k = 1 - Math.exp(-dt * 5.5);

    // the close-up cube stays behind the whole rest of the page, turning slowly as you scroll
    const rest = Math.max(0, (scrollY - fadeStart) / innerHeight);
    if (document.hidden) return;

    const prevB = cur.b;
    cur.a = lerp(cur.a, target.a, k);
    cur.b = lerp(cur.b, target.b, k);
    if (pointerSeen) {
      cur.px = lerp(cur.px, pointer.x, k * 0.6);
      cur.py = lerp(cur.py, pointer.y, k * 0.6);
    }

    // hero -> runway
    const wide = camera.aspect > 1.15;
    heroPos.set(0, 3.0, 13.5);
    heroLook.set(wide ? 0.9 : 0, 2.7, 6.5);
    const a = smooth(cur.a);
    pos.lerpVectors(heroPos, runPos, a);
    look.lerpVectors(heroLook, runLook, a);

    // runway flight, then the dive off the end
    const fly = clamp01(cur.b / RUN);
    const d = clamp01((cur.b - RUN) / (1 - RUN));
    pos.z = lerp(pos.z, endZ, fly);
    look.z = pos.z - 40;
    if (d > 0) {
      // rise and fly straight at the giant cube until it fills the screen
      const p = smooth(clamp01(d / 0.82));
      pos.z = lerp(endZ, BIG_Z + 12.5, p);
      pos.y = lerp(pos.y, 7.5, p);
      const turn = smooth(clamp01(d / 0.45));
      look.set(0, lerp(1.75, 7.5, turn), lerp(pos.z - 40, BIG_Z, turn));
    }
    // the giant cube rises out of the dark and grows as you near the end, instead of popping in
    const appear = smooth(clamp01((fly - 0.62) / 0.36));
    finale.group.visible = appear > 0.001;
    if (finale.group.visible) {
      finale.group.scale.setScalar(4.2 * (0.25 + 0.75 * appear));
      finale.group.position.y = lerp(-14, 7.5, appear);
      finale.update(t);
    }
    finale.group.rotation.y = t * 0.12 + d * 2.4 + (1 - appear) * 3 + rest * 0.35;
    finale.group.rotation.x = 0.45 + d * 0.9 + Math.sin(t * 0.17) * 0.12 + rest * 0.12;
    root.classList.toggle('diving', d > 0.03);
    pos.x += cur.px * 0.35;
    pos.y += cur.py * 0.18;
    camera.position.copy(pos);
    camera.lookAt(look);
    const vel = (cur.b - prevB) / Math.max(dt, 1e-3);
    for (const tr of trails) tr.tex.offset.x -= dt * (tr.speed + Math.abs(vel) * 0.6);
    cur.roll = lerp(cur.roll, THREE.MathUtils.clamp(-cur.px * 0.04 - vel * 0.02, -0.06, 0.06), k);
    camera.rotateZ(cur.roll);

    // cube rises away as you leave the hero
    glass.visible = cur.a < 0.995;
    if (glass.visible) {
      glass.position.set(wide ? 1.9 : 0, 2.7 + a * a * 7, 6.5);
      glass.rotation.x = 0.55 + Math.sin(t * 0.21) * 0.25 + cur.a * 2.4 + cur.py * 0.25;
      glass.rotation.y = t * 0.22 + cur.a * 3.1 + cur.px * 0.35;
      heroCube.update(t);
      rim.position.set(glass.position.x - 2.2, glass.position.y + 1.6, glass.position.z + 1.5);
      rim2.position.set(glass.position.x + 2.4, glass.position.y - 1.2, glass.position.z + 1.2);
    }

    // which screen is "current"
    let idx = n - 1;
    for (let i = 0; i < n; i++) {
      if (camera.position.z - (Z0 - i * SPACING) > 5.2) { idx = i; break; }
    }
    if (idx !== active) {
      active = idx;
      setActive(idx);
    }
    const visible = cur.a > 0.9 && target.b < RUN - 0.004;
    if (visible !== lastVisible || visible) setProgress(fly, visible);
    lastVisible = visible;

    // hover
    hovered = -1;
    if (visible && pointerSeen) {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(screens, false)[0];
      if (hit && hit.distance < 26) hovered = hit.object.userData.index;
    }
    const canOpen = hovered >= 0 && projects[hovered].links.length > 0;
    document.body.style.cursor = canOpen ? 'pointer' : '';
    document.documentElement.classList.toggle('hover-screen', canOpen);

    for (let i = 0; i < n; i++) {
      const p = panels[i];
      const on = i === active && visible;
      p.barMat.opacity = lerp(p.barMat.opacity, on ? 1 : 0, k);
      p.frameMat.color.lerpColors(frameBase, accent, p.barMat.opacity * 0.6);
      p.haloMat.opacity = 0.08 + p.barMat.opacity * 0.22 + (i === hovered ? 0.1 : 0);
      p.scale = lerp(p.scale, i === hovered ? 1.05 : 1, k);
      // zoom: when a screen becomes the current one it swings in toward the middle, grows and faces you,
      // then slides back out to the side as you pass
      const ahead = camera.position.z - p.z;
      p.zoom = lerp(p.zoom, i === active && visible ? 1 : 0, k * 1.2); // the current project's screen (same one the card shows)
      p.group.scale.setScalar(p.scale * (1 + 0.38 * p.zoom));
      p.group.position.x = p.side * SIDE_X * (1 - 0.4 * p.zoom * clamp01((ahead - 3) / 5));
      p.group.position.z = p.z + 1.2 * p.zoom;
      // screens turn to face you as you approach, then swing away as you pass
      p.group.rotation.y = -p.side * Math.min(1.05, Math.atan2(SIDE_X, Math.max(ahead, 1.5)) * 0.9 + 0.08) * (1 - 0.55 * p.zoom);
      p.group.position.y = PANEL_Y + 0.55 * p.zoom + Math.sin(t * 0.7 + i * 1.3) * 0.05 - (1 - a) * 6; // rise up out of the ground as you leave the hero
    }

    renderer.render(scene, camera);
  });
}

// A black room with a few coloured light strips. The glass reflects this,
// which gives dark facets with bright, rainbow-like edges.
function darkStudio() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x020203);
  const strips = [
    [0xffffff, [0, 6, -6], [12, 1.6], 4],
    [0xff3d9a, [-7, 2, 0], [1.6, 10], 3],
    [0x2ad1ff, [7, 1, 2], [1.6, 10], 3],
    [0xff8ad8, [0, -5, 4], [12, 1.8], 2.6],
    [0x8a5cff, [3, 4, 7], [7, 1.4], 3],
    [0x6dff9d, [-4, -2, -7], [5, 1.2], 2],
    [0xffffff, [-5, 5, 6], [3, 3], 2.2],
  ];
  for (const [color, p, [w, h], power] of strips) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    env.add(m);
  }
  return env;
}

// ---------- textures ----------

function points(arr, map, color, size) {
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    map, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  return new THREE.Points(geo, mat);
}

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function glowTexture() {
  const [c, g] = canvas2d(64, 64);
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function haloTexture() {
  const [c, g] = canvas2d(256, 192);
  g.filter = 'blur(22px)';
  g.fillStyle = '#3d55e6';
  roundRect(g, 52, 44, 152, 104, 18);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function trailTexture() {
  // mostly empty, with one bright streak that fades out behind it
  const [c, g] = canvas2d(512, 4);
  const lg = g.createLinearGradient(0, 0, 512, 0);
  lg.addColorStop(0, 'rgba(255,255,255,0)');
  lg.addColorStop(0.55, 'rgba(255,255,255,0)');
  lg.addColorStop(0.9, 'rgba(255,255,255,0.55)');
  lg.addColorStop(0.97, 'rgba(255,255,255,1)');
  lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, 512, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function gridTexture() {
  const [c, g] = canvas2d(256, 256);
  g.fillStyle = '#070707';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.055)';
  g.fillRect(0, 0, 256, 2);
  g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function horizonTexture() {
  // radial glow centred on the bottom edge; reaches zero before every edge
  const [c, g] = canvas2d(512, 256);
  const r = g.createRadialGradient(256, 256, 0, 256, 256, 250);
  r.addColorStop(0, 'rgba(110,128,255,0.45)');
  r.addColorStop(0.2, 'rgba(70,90,230,0.2)');
  r.addColorStop(0.5, 'rgba(40,55,180,0.06)');
  r.addColorStop(1, 'rgba(40,55,180,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const W = 1280;
const H = 800;
const BAR = 48;

function screenTexture(p, i, n) {
  const [c, g] = canvas2d(W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  drawCard(g, p, i, n);
  if (p.shot) {
    const img = new Image();
    img.onload = () => {
      drawShot(g, img, p, i, n);
      tex.needsUpdate = true;
    };
    img.src = p.shot;
  }
  return tex;
}

function hostOf(p) {
  const l = p.links[0];
  if (!l) return 'private · course project';
  try {
    const u = new URL(l.href);
    return (u.host + u.pathname).replace(/\/$/, '');
  } catch {
    return l.href;
  }
}

function drawChrome(g, p) {
  g.fillStyle = '#131316';
  g.fillRect(0, 0, W, BAR);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => {
    g.fillStyle = col;
    g.globalAlpha = 0.75;
    g.beginPath();
    g.arc(26 + k * 22, BAR / 2, 6.5, 0, Math.PI * 2);
    g.fill();
  });
  g.globalAlpha = 1;
  g.fillStyle = '#1e1e22';
  roundRect(g, 120, 10, 560, 28, 14);
  g.fill();
  g.fillStyle = '#8d8a84';
  g.font = '400 16px "JetBrains Mono", monospace';
  g.textBaseline = 'middle';
  g.fillText(hostOf(p), 138, BAR / 2 + 1);
}

function drawCard(g, p, i, n) {
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#121216');
  bg.addColorStop(1, '#060607');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // fine grid
  g.strokeStyle = 'rgba(255,255,255,0.04)';
  g.lineWidth = 1;
  for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x + 0.5, BAR); g.lineTo(x + 0.5, H); g.stroke(); }
  for (let y = BAR; y < H; y += 40) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
  // accent glow
  const gl = g.createRadialGradient(W * 0.78, H * 0.34, 0, W * 0.78, H * 0.34, 520);
  gl.addColorStop(0, 'rgba(168,139,255,0.20)');
  gl.addColorStop(1, 'rgba(168,139,255,0)');
  g.fillStyle = gl;
  g.fillRect(0, 0, W, H);

  g.save();
  MOTIFS[p.motif]?.(g);
  g.restore();

  drawChrome(g, p);
  drawLabel(g, p, i, n, false);
}

function drawShot(g, img, p, i, n) {
  g.fillStyle = '#0b0b0c';
  g.fillRect(0, BAR, W, H - BAR);
  const areaH = H - BAR;
  const s = Math.max(W / img.width, areaH / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  g.drawImage(img, (W - dw) / 2, BAR, dw, dh); // top-aligned
  const fadeH = 300;
  const f = g.createLinearGradient(0, H - fadeH, 0, H);
  f.addColorStop(0, 'rgba(5,5,5,0)');
  f.addColorStop(1, 'rgba(5,5,5,0.92)');
  g.fillStyle = f;
  g.fillRect(0, H - fadeH, W, fadeH);
  drawChrome(g, p);
  drawLabel(g, p, i, n, true);
}

function drawLabel(g, p, i, n, compact) {
  const x = 56;
  g.textBaseline = 'alphabetic';
  g.fillStyle = ACCENT_CSS;
  g.font = '400 22px "JetBrains Mono", monospace';
  const num = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  if (compact) {
    g.fillText(num, x, H - 92);
    g.fillStyle = '#f1ede6';
    g.font = 'italic 64px "Instrument Serif", serif';
    g.fillText(p.title, x, H - 40);
    return;
  }
  g.fillText(num, x, H - 250);
  // title: shrink to fit, wrap to two lines if needed
  let size = 124;
  g.font = `italic ${size}px "Instrument Serif", serif`;
  while (g.measureText(p.title).width > W - 120 && size > 84) {
    size -= 4;
    g.font = `italic ${size}px "Instrument Serif", serif`;
  }
  g.fillStyle = '#f1ede6';
  const words = p.title.split(' ');
  if (g.measureText(p.title).width > W - 120 && words.length > 1) {
    const mid = Math.ceil(words.length / 2);
    g.fillText(words.slice(0, mid).join(' '), x, H - 150);
    g.fillText(words.slice(mid).join(' '), x, H - 150 + size * 0.88);
  } else {
    g.fillText(p.title, x, H - 120);
  }
  g.fillStyle = '#8d8a84';
  g.font = '400 30px "Inter Tight", sans-serif';
  g.fillText(p.kind, x, H - 196);
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Simple line drawings, one per kind of project (used when there's no screenshot).
// All draw in the upper area of the card, above the title.
const MOTIFS = {
  wave(g) {
    g.strokeStyle = ACCENT_CSS;
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 1160; x += 4) {
      const t = x / 1160;
      const y = 200 + Math.sin(t * 38) * 46 * Math.sin(t * Math.PI) + Math.sin(t * 131) * 12;
      x === 0 ? g.moveTo(60 + x, y) : g.lineTo(60 + x, y);
    }
    g.stroke();
    for (let b = 0; b < 48; b++) {
      const h = 18 + Math.abs(Math.sin(b * 0.55) * 120) * (b === 11 || b === 23 ? 1.6 : 1);
      g.fillStyle = b === 11 || b === 23 ? ACCENT_CSS : 'rgba(241,237,230,0.22)';
      g.fillRect(60 + b * 24, 460 - h, 14, h);
    }
  },
  graph(g) {
    const nodes = [];
    const clusters = [[300, 230], [640, 330], [980, 220]];
    clusters.forEach(([cx, cy], ci) => {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + ci;
        nodes.push([cx + Math.cos(a) * 110, cy + Math.sin(a) * 80, ci]);
      }
      nodes.push([cx, cy, ci, true]);
    });
    g.lineWidth = 1.5;
    nodes.forEach((a, ia) => nodes.forEach((b, ib) => {
      if (ib <= ia) return;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if ((a[2] === b[2] && d < 170) || ((a[3] && b[3]) && d < 420)) {
        g.strokeStyle = a[3] && b[3] ? 'rgba(168,139,255,0.55)' : 'rgba(241,237,230,0.16)';
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      }
    }));
    nodes.forEach(([x, y, , hub], k) => {
      g.fillStyle = hub ? ACCENT_CSS : k % 5 === 0 ? '#ff8ad8' : 'rgba(241,237,230,0.7)';
      g.beginPath(); g.arc(x, y, hub ? 11 : 6, 0, Math.PI * 2); g.fill();
    });
  },
  hand(g) {
    // 21 hand landmarks, MediaPipe order
    const P = [[0, 0], [-60, -40], [-100, -95], [-125, -145], [-140, -190], [-45, -160], [-50, -235], [-52, -280], [-54, -320],
      [0, -170], [2, -255], [3, -305], [4, -350], [42, -160], [52, -240], [58, -288], [62, -330], [80, -135], [98, -195], [108, -235], [116, -272]];
    const E = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
    const ox = 900;
    const oy = 470;
    g.strokeStyle = 'rgba(241,237,230,0.45)';
    g.lineWidth = 3;
    E.forEach(([a, b]) => { g.beginPath(); g.moveTo(ox + P[a][0], oy + P[a][1]); g.lineTo(ox + P[b][0], oy + P[b][1]); g.stroke(); });
    P.forEach(([x, y], k) => {
      g.fillStyle = k % 4 === 0 ? ACCENT_CSS : '#f1ede6';
      g.beginPath(); g.arc(ox + x, oy + y, 7, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = 'rgba(241,237,230,0.85)';
    g.font = '400 26px "JetBrains Mono", monospace';
    g.fillText('"hello" · conf 0.93', 120, 170);
  },
  radar(g) {
    const cx = 640;
    const cy = 500;
    g.strokeStyle = 'rgba(241,237,230,0.18)';
    g.lineWidth = 2;
    for (let r = 90; r <= 400; r += 78) { g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke(); }
    for (let d = 0; d <= 180; d += 30) {
      const a = Math.PI + (d / 180) * Math.PI;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400); g.stroke();
    }
    const sweep = Math.PI + 0.7 * Math.PI;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, 400);
    grad.addColorStop(0, 'rgba(168,139,255,0.5)');
    grad.addColorStop(1, 'rgba(168,139,255,0.05)');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 400, sweep - 0.45, sweep); g.closePath(); g.fill();
    g.strokeStyle = ACCENT_CSS; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(sweep) * 400, cy + Math.sin(sweep) * 400); g.stroke();
    g.fillStyle = ACCENT_CSS;
    g.beginPath(); g.arc(cx + Math.cos(sweep - 0.2) * 250, cy + Math.sin(sweep - 0.2) * 250, 10, 0, Math.PI * 2); g.fill();
  },
  hull(g) {
    const cx = 880;
    const cy = 280;
    g.strokeStyle = 'rgba(241,237,230,0.55)';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, 180, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 140, 0, Math.PI * 2); g.stroke();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => g.strokeRect(cx + sx * 90 - 12, cy + sy * 90 - 12, 24, 24));
    g.strokeStyle = ACCENT_CSS;
    g.setLineDash([14, 8]);
    g.beginPath(); g.moveTo(cx - 230, cy); g.lineTo(cx + 230, cy); g.moveTo(cx, cy - 230); g.lineTo(cx, cy + 230); g.stroke();
    g.setLineDash([]);
    g.fillStyle = ACCENT_CSS;
    g.font = '400 24px "JetBrains Mono", monospace';
    g.fillText('Ø300', cx + 196, cy - 150);
    g.fillText('R40', cx - 250, cy + 170);
  },
  pulse(g) {
    const cx = 880;
    const cy = 290;
    for (let r = 40; r < 330; r += 36) {
      g.strokeStyle = `rgba(168,139,255,${0.75 - r / 480})`;
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = 'rgba(241,237,230,0.85)';
    g.font = 'italic 54px "Instrument Serif", serif';
    g.textAlign = 'center';
    g.fillText('breathe in', cx, cy + 16);
    g.textAlign = 'left';
  },
  grid(g) {
    g.fillStyle = 'rgba(241,237,230,0.06)';
    g.fillRect(60, 90, 220, 400);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      g.fillStyle = r === 0 && c === 0 ? 'rgba(168,139,255,0.35)' : 'rgba(241,237,230,0.08)';
      g.fillRect(310 + c * 300, 90 + r * 210, 270, 180);
    }
  },
};
