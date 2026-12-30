import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const pi = Math.PI;
function group(parent?: T.Group, p: Point = [0, 0, 0]) {
  const g = new T.Group();
  g.position.set(...p);
  parent?.add(g);
  return g;
}
function add(
  g: T.Group,
  shape: T.BufferGeometry,
  m: T.Material,
  p: Point,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const part = new T.Mesh(shape, m);
  part.position.set(...p);
  part.rotation.set(rx, ry, rz);
  g.add(part);
  return part;
}
function box(g: T.Group, m: T.Material, s: Point, p: Point, r = 0.015) {
  return add(g, new RoundedBoxGeometry(...s, 2, r), m, p);
}
function disc(
  g: T.Group,
  m: T.Material,
  r: number,
  h: number,
  p: Point,
  vertical = false,
) {
  return add(
    g,
    new T.CylinderGeometry(r, r, h, 64),
    m,
    p,
    vertical ? 0 : pi / 2,
  );
}
function surface(color: number, roughness = 0.48, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
function paperNoise() {
  const a = new Uint8Array(256 * 256);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 255;
  const map = new T.DataTexture(a, 256, 256, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
function letters(text: string, color: string, aspect: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round(512 / aspect);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 " + c.height * 0.77 + "px Arial";
  ctx.fillText(text, 256, c.height * 0.54, 508);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}
function mark(g: T.Group, p: Point, size: number, color: number) {
  const logo = group(g, p),
    m = surface(color);
  logo.scale.setScalar(size);
  for (const [x, y, w, h] of [
    [-0.76, 0, 0.32, 1],
    [-0.44, 0, 0.48, 0.25],
    [-0.12, 0, 0.32, 1],
    [0.34, 0, 0.32, 1],
    [0.64, -0.373, 0.84, 0.254],
  ]) {
    box(logo, m, [w, h, 0.022], [x + y * 0.48, y, 0], 0).rotation.z =
      h > w ? -0.45 : 0;
  }
}
function triangle(g: T.Group, m: T.Material, vertices: number[][], z: number) {
  const shape = new T.Shape(vertices.map(([x, y]) => new T.Vector2(x, y)));
  return add(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelSize: 0.007,
      bevelThickness: 0.007,
      bevelSegments: 3,
    }),
    m,
    [0, 0, z],
  );
}
// Static details sharing a material (rings, ridges, binding) draw in one batch.
function batch(g: T.Group, shapes: T.Mesh[]) {
  const result = mergeGeometries(
    shapes.map((s) => {
      s.updateMatrix();
      return s.geometry.applyMatrix4(s.matrix);
    }),
  );
  add(g, result, shapes[0].material as T.Material, [0, 0, 0]);
  for (const s of shapes) {
    g.remove(s);
    s.geometry.dispose();
  }
}
export async function buildObjects() {
  const noise = paperNoise();
  const paper = surface(0xd4cbb9, 0.88),
    ink = surface(0x111318, 0.42, 0.24),
    steel = surface(0xcacacb, 0.27, 0.88),
    black = surface(0x101013, 0.72, 0.1);
  paper.bumpMap = noise;
  paper.bumpScale = 0.21;
  black.bumpMap = noise;
  black.bumpScale = 0.17;
  const blue = surface(0x0622dc, 0.21, 0.52),
    edge = surface(0x030e80, 0.35, 0.48);
  const pages = surface(0xe1ded9, 0.94),
    glass = surface(0x06112a, 0.1, 0.74);
  function folder() {
    const root = group(),
      acrylic = blue.clone();
    acrylic.transparent = true;
    acrylic.opacity = 0.89;
    box(root, edge, [2, 1.35, 0.085], [0, -0.09, -0.084], 0.04);
    box(root, blue, [0.79, 0.25, 0.07], [-0.6, 0.57, -0.086], 0.035);
    const sheets: T.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const leaf = group(root, [
        -0.04 + i * 0.04,
        0.067 + i * 0.04,
        -0.017 + i * 0.027,
      ]);
      box(leaf, i === 1 ? paper : pages, [1.79, 1.295, 0.023], [0, 0, 0]);
      add(
        leaf,
        new T.PlaneGeometry(0.677, 0.112),
        letters(["CITYMAP", "KINETIC", "WAVEFORM"][i], "#091221", 6),
        [-0.456, 0.485, 0.016],
      );
      box(
        leaf,
        surface([0xa5afc4, 0xacafba, 0x555968][i]),
        [0.52, 0.46, 0.003],
        [0.44, 0.32, 0.013],
      );
      for (let j = 0; j < 5; j++)
        box(leaf, steel, [0.73, 0.01, 0.003], [-0.398, 0.36 - j * 0.05, 0.013]);
      sheets.push(leaf);
    }
    box(root, blue, [2.016, 0.09, 0.21], [0, -0.726, 0], 0.04);
    for (const side of [-1, 1])
      box(root, blue, [0.046, 1.15, 0.19], [side * 0.988, -0.147, 0]);
    const front = group(root, [0, -0.717, 0.102]);
    box(front, acrylic, [2, 1.155, 0.046], [0, 0.559, 0], 0.022);
    box(front, blue, [1.98, 0.018, 0.02], [0, 1.13, 0.03]);
    mark(front, [0.793, 0.149, 0.03], 0.097, 0xffffff);
    for (const y of [0.5, 0.939]) {
      disc(front, ink, 0.103, 0.033, [0, y, 0.05]);
      disc(front, steel, 0.099, 0.042, [0, y, 0.076]);
      disc(front, black, 0.018, 0.002, [0, y, 0.099]);
    }
    for (const side of [-1, 1])
      box(front, pages, [0.009, 0.46, 0.009], [0, 0.72, 0.105]).rotation.z =
        side * 0.34;
    return {
      root,
      move: (v: number) => {
        front.rotation.x = v * 0.99;
        sheets.forEach((s, i) => {
          s.position.y = 0.067 + 0.04 * i + v * (0.12 + i * 0.11);
          s.rotation.z = (1 - i) * (0.032 + v * 0.13);
        });
      },
    };
  }
  function book() {
    const root = group();
    box(root, paper, [1.47, 1.89, 0.073], [0, 0, -0.128], 0.035);
    box(root, pages, [1.43, 1.83, 0.195], [0.005, 0, 0], 0.035);
    const ridges = [];
    for (let i = 0; i < 9; i++)
      ridges.push(
        box(root, paper, [1.43, 1.831, 0.006], [0.006, 0, -0.09 + i * 0.02]),
      );
    batch(root, ridges);
    for (let j = 0; j < 14; j++)
      box(root, steel, [1.04, 0.005, 0.002], [0.04, 0.69 - j * 0.106, 0.099]);
    const cover = group(root, [-0.702, 0, 0.134]);
    box(cover, paper, [1.465, 1.9, 0.065], [0.702, 0, 0], 0.032);
    mark(cover, [0.98, -0.7, 0.034], 0.101, 0x0c0c10);
    box(cover, blue, [0.096, 1.92, 0.089], [1.21, 0, 0], 0.016);
    const sketch = group(root, [0.03, 0.08, 0.107]);
    const pen = surface(0x233fcb, 0.8);
    for (let j = 0; j < 3; j++) {
      const curve = add(
        sketch,
        new T.TorusGeometry(0.43, 0.0035, 5, 70),
        pen,
        [0, 0, 0.001 * j],
        0,
        0,
        -0.4 + j * 0.39,
      );
      curve.scale.y = 0.43;
      disc(sketch, pen, 0.024, 0.005, [
        0.428 * Math.cos(-0.4 + j * 0.39),
        0.428 * Math.sin(-0.4 + j * 0.39),
        0.002,
      ]);
    }
    add(
      sketch,
      new T.PlaneGeometry(0.86, 0.136),
      letters("ORBIT    /    01", "#253396", 6.5),
      [0, 0.49, 0.005],
    );
    const rings = [];
    for (let j = 0; j < 13; j++) {
      const y = -0.827 + j * 0.138;
      rings.push(
        add(
          root,
          new T.TorusGeometry(0.166, 0.016, 9, 36),
          ink,
          [-0.719, y, 0],
          pi / 2,
        ),
      );
      disc(cover, black, 0.031, 0.005, [0.112, y, 0.033]);
    }
    batch(root, rings);
    return { root, move: (v: number) => (cover.rotation.y = -v * 2.72) };
  }
  function camera() {
    const root = group();
    box(root, steel, [2, 1.29, 0.59], [0, 0, 0], 0.108);
    box(root, black, [2.01, 0.853, 0.606], [0, -0.115, 0], 0.072);
    box(root, ink, [1.52, 0.927, 0.04], [0.055, 0, -0.304]);
    box(root, glass, [1.37, 0.79, 0.035], [0.055, 0, -0.328]);
    for (const [x, r] of [
      [-0.662, 0.184],
      [0.481, 0.12],
      [0.775, 0.134],
    ]) {
      disc(root, ink, r, 0.032, [x, 0.659, 0], true);
      disc(root, steel, r, 0.092, [x, 0.718, 0], true);
      disc(root, black, r * 0.66, 0.01, [x, 0.767, 0], true);
    }
    mark(root, [-0.671, 0.477, 0.3], 0.146, 0x080808);
    box(root, ink, [0.39, 0.218, 0.05], [0.661, 0.475, 0.306]);
    box(root, glass, [0.32, 0.159, 0.052], [0.663, 0.472, 0.316]);
    disc(root, glass, 0.048, 0.026, [-0.206, 0.471, 0.306]);
    disc(root, steel, 0.063, 0.038, [-0.714, -0.321, 0.31]);
    const lens = group(root, [0.2, -0.085, 0.303]);
    for (const [i, [r, h, z, m]] of (
      [
        [0.549, 0.11, 0.051, steel],
        [0.519, 0.097, 0.142, ink],
        [0.495, 0.18, 0.257, steel],
        [0.48, 0.18, 0.367, ink],
        [0.476, 0.018, 0.463, steel],
        [0.452, 0.022, 0.477, black],
        [0.316, 0.015, 0.492, ink],
        [0.278, 0.017, 0.5, glass],
      ] as const
    ).entries()) {
      disc(lens, m, r, h, [0, 0, z]);
      if (i === 2 || i === 3) {
        const teeth = [];
        for (let k = 0; k < 96; k++) {
          const a = (2 * pi * k) / 96;
          teeth.push(
            box(
              lens,
              m,
              [0.011, 0.019, h * 0.89],
              [r * Math.cos(a), r * Math.sin(a), z],
              0,
            ),
          );
          teeth[k].rotation.z = a;
        }
        batch(lens, teeth);
      }
    }
    for (const r of [0.299, 0.321, 0.442])
      add(lens, new T.TorusGeometry(r, 0.004, 6, 64), steel, [0, 0, 0.503]);
    add(
      lens,
      new T.SphereGeometry(0.249, 40, 24).scale(1, 1, 0.39),
      glass,
      [0, 0, 0.51],
    );
    const type = letters("1 : 2.8   /   35 mm", "#ffffff", 5);
    add(lens, new T.PlaneGeometry(0.34, 0.068), type, [0, 0.38, 0.502]);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.122 - 0.55;
      box(
        lens,
        paper,
        [0.007, 0.025, 0.002],
        [Math.sin(a) * 0.381, -Math.cos(a) * 0.381, 0.501],
      ).rotation.z = a;
    }
    return {
      root,
      move: (v: number) => {
        lens.position.z = 0.303 + v * 0.255;
        lens.rotation.z = v * 0.39;
      },
    };
  }
  function mail() {
    const root = group(),
      face = surface(0x071cd4, 0.33, 0.53);
    face.bumpMap = noise;
    face.bumpScale = 0.09;
    box(root, edge, [2, 1.312, 0.08], [0, 0, -0.058]);
    const letter = group(root);
    box(letter, paper, [1.842, 1.171, 0.027], [0, 0, 0]);
    mark(letter, [-0.722, 0.386, 0.016], 0.092, 0x1229dd);
    for (let j = 0; j < 3; j++)
      box(
        letter,
        steel,
        [0.96, 0.013, 0.003],
        [-0.149, 0.21 - j * 0.094, 0.015],
      );
    box(letter, blue, [0.26, 0.313, 0.008], [0.715, 0.343, 0.02]);
    triangle(
      root,
      blue,
      [
        [-0.993, -0.646],
        [-0.993, 0.65],
        [0.012, -0.04],
      ],
      0.052,
    );
    triangle(
      root,
      surface(0x081391, 0.28, 0.53),
      [
        [0.993, -0.646],
        [0.993, 0.65],
        [-0.012, -0.04],
      ],
      0.055,
    );
    triangle(
      root,
      edge,
      [
        [-0.992, -0.65],
        [0.992, -0.65],
        [0, 0.137],
      ],
      0.075,
    );
    triangle(
      root,
      surface(0x0b27d2, 0.3, 0.47),
      [
        [-0.986, -0.65],
        [0.986, -0.65],
        [0, 0.127],
      ],
      0.088,
    );
    const flap = group(root, [0, 0.65, 0.119]);
    triangle(
      flap,
      edge,
      [
        [-0.996, 0],
        [0.996, 0],
        [0, -0.873],
      ],
      0,
    );
    triangle(
      flap,
      face,
      [
        [-0.996, 0],
        [0.996, 0],
        [0, -0.852],
      ],
      0.023,
    );
    mark(flap, [0, -0.469, 0.049], 0.105, 0xffffff);
    return {
      root,
      move: (v: number) => {
        flap.rotation.x = -v * 3.48;
        flap.position.z = 0.119 - 0.22 * v;
        letter.position.y = 0.837 * v * v;
      },
    };
  }
  const objects = [];
  for (const build of [folder, book, camera, mail]) {
    // Yield between geometry batches so poster links and scrolling stay responsive.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    objects.push(build());
  }
  return objects;
}
