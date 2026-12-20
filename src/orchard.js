import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  MeshStandardMaterial,
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Vector3,
  Quaternion,
  Matrix4,
  IcosahedronGeometry,
  CylinderGeometry,
  Raycaster,
  PCFShadowMap,
} from "three";
const up = new Vector3(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function seedFor(name) {
  let n = 2166136261;
  for (const c of name) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
function height(x, z) {
  const fringe = clamp((Math.hypot(x, z) - 6) / 6, 0, 1);
  return (
    0.16 * Math.sin(0.63 * x + 0.56 * z) +
    0.115 * Math.sin(z * 1.35 - 0.28 * x) +
    0.12 * Math.cos(x * 1.32) +
    fringe *
      (1.15 + 0.72 * Math.cos(0.59 * z + 0.27 * x) + 0.28 * Math.sin(x * 1.1))
  );
}
const pathX = (z) => 0.41 * Math.sin(z * 0.8) + 0.22 * Math.cos(z * 0.44);
function positions(count) {
  const cols = Math.ceil(Math.sqrt(count)),
    rows = Math.ceil(count / cols);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols),
      width = Math.min(count - row * cols, cols);
    const j = i % cols,
      offset = j - (width - 1) / 2;
    const z = (row - (rows - 1) / 2) * 2.65 + 0.21 * Math.cos(i * 2.7);
    const x =
      offset * 2.65 +
      (offset === 0 ? 1.24 : Math.sign(offset) * 0.52) +
      0.15 * Math.sin(i * 1.9) +
      pathX(z) * 0.5;
    return [x, height(x, z), z];
  });
}
// Bake flat-shaded triangles into one draw call per tree and one for the meadow.
function batch() {
  const xyz = [],
    rgb = [],
    m = new Matrix4(),
    v = new Vector3(),
    q = new Quaternion();
  function point(x, y, z, c) {
    xyz.push(x, y, z);
    rgb.push(c.r, c.g, c.b);
  }
  function shape(geo, center, scale, color, rotation, rand) {
    const a = geo.attributes.position,
      base = new Color(color);
    m.compose(center, rotation, new Vector3(...scale));
    for (let i = 0; i < a.count; i += 3) {
      const c = base.clone().multiplyScalar(0.89 + 0.2 * rand());
      for (let j = 0; j < 3; j++) {
        v.fromBufferAttribute(a, i + j).applyMatrix4(m);
        point(v.x, v.y, v.z, c);
      }
    }
  }
  function ball(center, scale, color, rand, geo) {
    q.setFromAxisAngle(up, rand() * 6.28);
    shape(geo, center, scale, color, q, rand);
  }
  function branch(a, b, r, color, rand, geo) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    q.setFromUnitVectors(up, dir.normalize());
    shape(geo, a.clone().lerp(b, 0.5), [r, len, r], color, q, rand);
  }
  function bake(mat) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    geo.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }
  return { point, ball, branch, bake };
}
function makeLandscape(scene, items, season) {
  const rand = rng(9812),
    ground = batch();
  const rock = new IcosahedronGeometry(1, 0),
    leaf = new IcosahedronGeometry(1, 1);
  const trunk = new CylinderGeometry(0.63, 1, 1, 7).toNonIndexed(),
    cone = new CylinderGeometry(0.04, 1, 1, 9).toNonIndexed();
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const meadow = ["#87ab82", "#94c46c", "#87b965", "#b9ac59"][season];
  const sand = new Color("#e5c28a"),
    grass = new Color(meadow),
    edge = new Color("#397961");
  const side = 72,
    step = 0.52;
  function corner(i, j) {
    const x = (i - side / 2) * step + (rand() - 0.5) * 0.24,
      z = (j - side / 2) * step + (rand() - 0.5) * 0.24;
    const dist = Math.abs(x - pathX(z)),
      far = clamp((Math.hypot(x, z) - 5) / 6, 0, 1);
    const c = grass
      .clone()
      .lerp(edge, far)
      .lerp(sand, clamp((0.81 - dist) * 3.1, 0, 1))
      .multiplyScalar(0.88 + 0.21 * rand());
    return [x, height(x, z), z, c];
  }
  const net = Array.from({ length: side + 1 }, (_, i) =>
    Array.from({ length: side + 1 }, (_, j) => corner(i, j)),
  );
  for (let i = 0; i < side; i++)
    for (let j = 0; j < side; j++) {
      const a = net[i][j],
        b = net[i][j + 1],
        c = net[i + 1][j + 1],
        d = net[i + 1][j];
      for (const p of [a, b, c, a, c, d]) ground.point(...p);
    }
  for (let i = 0; i < 1600; i++) {
    const x = (rand() - 0.5) * 21,
      z = (rand() - 0.5) * 21,
      dist = Math.abs(x - pathX(z)),
      y = height(x, z);
    if (dist < 0.64) continue;
    if (dist < 0.93 && rand() < 0.52) {
      const r = 0.035 + rand() * 0.1;
      ground.ball(
        new Vector3(x, y, z),
        [r, 0.58 * r, r * 0.83],
        "#b29a72",
        rand,
        rock,
      );
      continue;
    }
    const color = new Color(rand() < 0.4 ? "#528944" : "#bbcd68");
    for (let j = 0; j < 3; j++) {
      const dx = (j - 1) * 0.055;
      ground.point(x + dx - 0.034, y - 0.04, z, color);
      ground.point(x + dx + 0.034, y - 0.04, z, color);
      ground.point(x + dx * 2, y + 0.07 + rand() * 0.13, z - 0.03, color);
    }
  }
  // The low outer hedge connects the terrain to the edge of the viewport.
  for (let i = 0; i < 180; i++) {
    const a = rand() * 6.283,
      r = 7.6 + rand() * 5,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    if (Math.abs(x - pathX(z)) < 1) continue;
    const s = 0.45 + rand() * 0.69;
    ground.ball(
      new Vector3(x, height(x, z), z),
      [s, s * 0.72, s],
      ["#235a48", "#337752", "#437e50"][i % 3],
      rand,
      rock,
    );
  }
  const land = ground.bake(mat);
  scene.add(land);
  const trees = [],
    sites = positions(items.length);
  const palettes = [
    ["#247961", "#559e73", "#bcce77", "#337e71"],
    ["#6caa48", "#98c955", "#ee9d9c", "#57af77"],
    ["#43894e", "#82af36", "#389f70", "#66a640"],
    ["#d76f32", "#e8a335", "#b94328", "#76913b"],
  ];
  items.forEach(({ path, count, target }, i) => {
    const [x, y, z] = sites[i],
      seed = seedFor(path),
      random = rng(seed);
    const tree = batch(),
      scale = 0.58 + 0.52 * (count / (count + 500));
    const base = new Vector3(x, y, z),
      pos = (a, b, c) =>
        base.clone().add(new Vector3(a, b, c).multiplyScalar(scale));
    const reached = target > 0 && count >= target;
    const bark = "#805436",
      tint = reached ? "#f5c46e" : palettes[season][seed % 4];
    tree.branch(pos(0, -0.17, 0), pos(0, 1.71, 0), 0.145, bark, random, trunk);
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + seed;
      tree.branch(
        pos(0, 0.27, 0),
        pos(0.35 * Math.cos(a), -0.063, 0.35 * Math.sin(a)),
        0.088,
        bark,
        random,
        trunk,
      );
    }
    if (seed % 4 === 3) {
      for (let j = 0; j < 4; j++) {
        const w = 0.92 - 0.166 * j;
        tree.branch(
          pos(0, 0.6 + j * 0.43, 0),
          pos(0, 1.94 + j * 0.39, 0),
          w,
          (reached ? ["#b4742c", "#ce9441", "#e7ae54", "#f7cb76"] : ["#145746", "#206953", "#318263", "#63a874"])[j],
          random,
          cone,
        );
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + random() * 0.43,
          h = 1.38 + random() * 0.54,
          dx = 0.57 * Math.cos(a),
          dz = 0.57 * Math.sin(a);
        tree.branch(
          pos(0, 0.63 + random() * 0.44, 0),
          pos(dx, h, dz),
          0.079,
          bark,
          random,
          trunk,
        );
        const r = 0.49 + random() * 0.22;
        tree.ball(
          pos(dx, h + 0.08, dz),
          [r, r * 0.94, r],
          new Color(tint).multiplyScalar(0.64 + 0.36 * random()),
          random,
          leaf,
        );
      }
      tree.ball(pos(0.04, 2.1, 0), [0.82, 0.79, 0.78], tint, random, leaf);
      tree.ball(
        pos(-0.24, 2.52, 0.07),
        [0.53, 0.48, 0.53],
        new Color(tint).lerp(new Color("#ffdf78"), 0.14),
        random,
        leaf,
      );
    }
    const mesh = tree.bake(mat);
    mesh.castShadow = true;
    mesh.userData.index = i;
    scene.add(mesh);
    trees.push(mesh);
  });
  for (const g of [rock, leaf, trunk, cone]) g.dispose();
  return {
    trees,
    dispose() {
      for (const mesh of [land, ...trees]) mesh.geometry.dispose();
      mat.dispose();
    },
  };
}
function mount(canvas, items, view, { focus, open, fallback }) {
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
  });
  if (!context) throw Error("WebGL 2");
  const renderer = new WebGLRenderer({ canvas, context, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const season = Math.floor(((new Date().getMonth() + 1) % 12) / 3);
  const { trees, dispose } = makeLandscape(scene, items, season);
  const ray = new Raycaster(),
    sky = new HemisphereLight("#fff8e4", "#95ada0", 1.64);
  const sun = new DirectionalLight("#fff1cf", 2.28);
  sun.position.set(-7, 12, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    bottom: -10,
    top: 10,
    near: 0.1,
    far: 40,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 3;
  scene.add(sky, sun);
  const normal = trees[0].material,
    highlight = normal.clone();
  highlight.emissive.setHex(0x484619);
  const state = (view.cameraState ??= { angle: 0.43, zoom: 1 });
  const [centerX, , centerZ] = items.length === 1 ? positions(1)[0] : [0, 0, 0];
  const win = canvas.ownerDocument.defaultView;
  let frame = 0,
    previousWidth = 0,
    previousHeight = 0;
  function schedule() {
    if (stopped || frame) return;
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }
  let active = -1,
    drag = null,
    stopped = false;
  function render() {
    if (stopped) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const aspect = w / h,
      span =
        items.length > 9
          ? 16
          : items.length > 4
            ? 13
            : items.length > 1
              ? 10
              : 6;
    const height = Math.max(span / aspect, span * 0.78) / state.zoom;
    if (w !== previousWidth || h !== previousHeight) {
      renderer.setPixelRatio(Math.min(1.75, win.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      previousWidth = w;
      previousHeight = h;
    }
    Object.assign(camera, {
      left: (-height * aspect) / 2,
      right: (height * aspect) / 2,
      top: height / 2,
      bottom: -height / 2,
    });
    camera.position.set(
      centerX + 17 * Math.sin(state.angle),
      20,
      centerZ + 17 * Math.cos(state.angle),
    );
    camera.lookAt(centerX, 1.05, centerZ);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function pick(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - b.left)) / b.width - 1,
        y: 1 - (2 * (e.clientY - b.top)) / b.height,
      },
      camera,
    );
    return ray.intersectObjects(trees, false)[0]?.object.userData.index ?? -1;
  }
  function select(i) {
    if (active === i) return;
    if (active >= 0) trees[active].material = normal;
    active = i;
    if (i >= 0) trees[i].material = highlight;
    canvas.style.cursor = i < 0 ? "grab" : "pointer";
    focus(i);
    schedule();
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      a: state.angle,
      moved: false,
    };
  };
  canvas.onpointermove = (e) => {
    if (!drag) {
      select(pick(e));
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5)
      drag.moved = true;
    if (drag.moved) {
      state.angle = drag.a - (e.clientX - drag.x) * 0.009;
      schedule();
    }
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const click = !drag.moved;
    drag = null;
    if (click) {
      const i = pick(e);
      select(i);
      if (i >= 0) open(i);
    }
  };
  canvas.onpointercancel = canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onpointerleave = () => {
    if (!drag) select(-1);
  };
  const observer = new ResizeObserver(schedule);
  const lost = () => {
    if (!stopped) fallback();
  };
  canvas.addEventListener("webglcontextlost", lost);
  observer.observe(canvas);
  render();
  return {
    select,
    move(angle, zoom) {
      if (!angle && !zoom) {
        state.angle = 0.43;
        state.zoom = 1;
      } else {
        state.angle += angle;
        state.zoom = clamp(state.zoom * zoom, 0.84, 1.65);
      }
      render();
    },
    destroy() {
      if (stopped) return;
      stopped = true;
      if (frame) win.cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      dispose();
      highlight.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export { mount, positions, height, makeLandscape };
