// Original articulated figure. Model space is Y-up with +Z facing the viewer.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { writeFile } from "node:fs/promises";
const V = (p) => new T.Vector3(...p);
function mat(color, roughness = 0.65, metalness = 0, emissive = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, emissive });
}
const shell = mat(0x191b24, 0.74),
  black = mat(0x101118),
  fabric = mat(0x343644),
  trim = mat(0x515566),
  blue = mat(0x0933ef, 0.47, 0.1),
  navy = mat(0x091d98),
  sky = mat(0x5375ff),
  silver = mat(0xe2e7fd, 0.28, 0.35),
  glass = mat(0x050815, 0.14, 0.6),
  led = mat(0xe3ffff, 0.2, 0, 0x6adaff);
function joint(parent, name, p = [0, 0, 0]) {
  const g = new T.Group();
  g.position.copy(V(p));
  g.name = name;
  parent?.add(g);
  return g;
}
function mesh(g, geo, m, p, rot = [0, 0, 0]) {
  const obj = new T.Mesh(geo, m);
  obj.position.copy(V(p));
  obj.rotation.set(...rot);
  g.add(obj);
  return obj;
}
function oval(g, m, p, s, r, n = 20) {
  return mesh(
    g,
    new T.SphereGeometry(1, n, (n * 0.7) | 0).scale(...s),
    m,
    p,
    r,
  );
}
function box(g, m, p, s, r, bevel = 0.02) {
  return mesh(g, new RoundedBoxGeometry(...s, 1, bevel), m, p, r);
}
function line(g, m, points, r = 0.01) {
  mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(V)),
      Math.max(points.length * 2, 8),
      r,
      6,
      false,
    ),
    m,
    [0, 0, 0],
  );
}
// Tapered fabric panels with nonuniform gathers along each cross-section.
function puff(g, m, a, b, r, depth = 1, wrinkle = 0.045) {
  const d = V(b).sub(V(a)),
    q = new T.Quaternion().setFromUnitVectors(
      V([0, 1, 0]),
      d.clone().normalize(),
    );
  const N = 28,
    H = 36,
    geo = new T.CylinderGeometry(1, 1, 1, N, H);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5,
      x = pos.getX(i),
      z = pos.getZ(i),
      phi = Math.atan2(z, x);
    const fold =
      Math.sin(42 * t + 3 * Math.cos(2 * phi + 7 * t)) +
      Math.sin(27 * t + 4 * Math.sin(phi * 3)) * 0.63;
    const width =
      r *
      (0.65 + 0.37 * Math.pow(Math.sin(t * Math.PI), 0.33) + wrinkle * fold);
    pos.setXYZ(i, width * x, t * d.length(), width * z * depth);
  }
  geo.computeVertexNormals();
  geo.applyQuaternion(q);
  mesh(g, geo, m, a);
}
const root = joint(null, "Pilot"),
  jacket = joint(root, "Jacket", [0, 0, 0]);
puff(jacket, shell, [0, -0.06, 0], [0, 0.92, 0], 0.471, 0.78);
oval(jacket, black, [0, 0.045, 0], [0.405, 0.13, 0.325]);
box(jacket, black, [0, 0.53, -0.34], [0.77, 0.97, 0.38], undefined, 0.16);
box(jacket, fabric, [0, 0.52, -0.53], [0.63, 0.71, 0.1], undefined, 0.08);
line(
  jacket,
  black,
  [
    [0, 0.08, 0.32],
    [0, 0.42, 0.388],
    [0, 0.91, 0.31],
  ],
  0.019,
);
line(
  jacket,
  trim,
  [
    [0, 0.08, 0.34],
    [0, 0.42, 0.398],
    [0, 0.91, 0.33],
  ],
  0.006,
);
box(jacket, silver, [0, 0.68, 0.38], [0.035, 0.085, 0.015]);
for (const s of [-1, 1]) {
  oval(
    jacket,
    shell,
    [s * 0.19, 0.89, -0.14],
    [0.37, 0.22, 0.39],
    [0, 0, 0.18 * s],
  );
  line(
    jacket,
    black,
    [
      [s * 0.33, 0.97, 0.04],
      [s * 0.236, 0.87, 0.295],
      [s * 0.131, 0.6, 0.395],
    ],
    0.012,
  );
  box(jacket, trim, [s * 0.13, 0.6, 0.398], [0.02, 0.07, 0.02]);
  line(
    jacket,
    black,
    [
      [s * 0.33, 0.362, 0.26],
      [s * 0.28, 0.25, 0.284],
      [s * 0.215, 0.14, 0.28],
    ],
    0.021,
  );
}
function logo(g, p, scale, ry = 0) {
  const mark = joint(g, "Mark", p);
  mark.scale.setScalar(scale);
  mark.rotation.y = ry;
  for (const [x, y, w, h] of [
    [-1, 0, 0.46, 1.5],
    [-0.2, 0, 0.46, 1.5],
    [-0.6, 0, 0.8, 0.38],
    [0.55, 0, 0.46, 1.5],
    [0.94, -0.55, 1, 0.4],
  ])
    box(
      mark,
      silver,
      [x + y * 0.4, y, 0],
      [w, h, 0.1],
      [0, 0, h > w ? -0.35 : 0],
    );
}
logo(jacket, [0, 0.603, -0.59], 0.12, Math.PI);
for (const s of [-1, 1]) {
  box(jacket, black, [s * 0.291, 0.536, -0.568], [0.04, 0.63, 0.06]);
  box(jacket, blue, [s * 0.288, 0.725, -0.602], [0.041, 0.109, 0.022]);
}
for (let k = 0; k < 3; k++)
  box(jacket, black, [0, 0.283 + k * 0.048, -0.585], [0.38, 0.021, 0.021]);
logo(jacket, [0.273, 0.663, 0.314], 0.061, 0.55);
oval(jacket, black, [0, 0.99, 0], [0.29, 0.17, 0.29]);
const head = joint(jacket, "Helmet", [0, 0.98, 0]);
oval(head, black, [0, 0.32, 0], [0.49, 0.474, 0.459], undefined, 44);
oval(head, glass, [0, 0.325, 0.125], [0.476, 0.404, 0.426], undefined, 48);
for (const s of [-1, 1]) {
  oval(
    head,
    led,
    [s * 0.142, 0.335, 0.526],
    [0.033, 0.092, 0.012],
    [0, s * 0.28, 0],
  );
  oval(head, black, [s * 0.462, 0.304, 0], [0.103, 0.225, 0.208]);
  oval(head, blue, [s * 0.525, 0.31, 0], [0.09, 0.21, 0.19]);
  oval(head, navy, [s * 0.592, 0.31, 0], [0.032, 0.155, 0.145]);
  oval(head, blue, [s * 0.605, 0.31, 0], [0.027, 0.145, 0.135]);
  logo(head, [s * 0.633, 0.31, 0], 0.065, (s * Math.PI) / 2);
}
line(
  head,
  blue,
  [
    [-0.53, 0.32, 0],
    [-0.46, 0.631, 0],
    [-0.262, 0.785, 0],
    [0, 0.85, 0],
    [0.262, 0.785, 0],
    [0.46, 0.631, 0],
    [0.53, 0.32, 0],
  ],
  0.039,
);
for (const s of [-1, 1]) {
  const arm = joint(jacket, "Arm" + s, [s * 0.366, 0.756, 0]);
  const elbow = [s * 0.47, -0.304, 0.075];
  puff(arm, shell, [-s * 0.085, 0.066, -0.02], elbow, 0.224);
  oval(arm, shell, [0, 0, 0], [0.21, 0.204, 0.193]);
  box(
    arm,
    black,
    [s * 0.266, -0.145, 0.212],
    [0.18, 0.145, 0.059],
    [0, 0, -s * 0.5],
  );
  box(
    arm,
    blue,
    [s * 0.266, -0.145, 0.247],
    [0.115, 0.035, 0.009],
    [0, 0, -s * 0.5],
  );
  const lower = joint(arm, "Elbow" + s, elbow);
  const end = [s * 0.425, 0.021, 0.279];
  puff(lower, shell, [-s * 0.095, 0.014, -0.077], end, 0.208);
  oval(lower, black, end, [0.097, 0.144, 0.139], [0, -s * 0.5, 0]);
  const hand = joint(lower, "Hand" + s, end);
  oval(
    hand,
    black,
    [s * 0.13, 0, 0.078],
    [0.145, 0.117, 0.065],
    [0, -s * 0.48, 0],
  );
  for (let k = 0; k < 4; k++) {
    const y = (k - 1.5) * 0.051,
      l = 0.325 + 0.036 * Math.sin(k * 1.6);
    line(
      hand,
      black,
      [
        [s * 0.18, y, 0.108],
        [s * 0.274, y * 1.21, 0.153],
        [s * l, y * 1.56, 0.133 + k * 0.018],
      ],
      0.026,
    );
  }
  line(
    hand,
    black,
    [
      [s * 0.1, 0.066, 0.09],
      [s * 0.123, 0.143, 0.132],
      [s * 0.185, 0.184, 0.155],
    ],
    0.036,
  );
  // Asymmetric bent legs. Each knee is an independent local pivot.
  const thigh = joint(root, "Hip" + s, [s * 0.2, 0, 0]);
  const knee = s < 0 ? [-0.239, -0.255, 0.684] : [0.359, -0.505, 0.22];
  puff(thigh, shell, [0, 0.032, -0.118], knee, 0.256, 1, 0.035);
  oval(thigh, shell, knee, [0.218, 0.225, 0.224]);
  box(
    thigh,
    black,
    [s * 0.344, -0.18, 0.207],
    [0.132, 0.293, 0.35],
    [0, -0.1, s * 0.49],
    0.048,
  );
  box(
    thigh,
    fabric,
    [s * 0.381, -0.143, 0.22],
    [0.105, 0.112, 0.34],
    [0, -0.1, s * 0.49],
  );
  const shin = joint(thigh, "Knee" + s, knee);
  const ankle = s < 0 ? [0.088, -0.702, 0.105] : [-0.156, -0.516, -0.498];
  puff(shin, shell, [0, 0.083, 0], ankle, 0.228, 1, 0.06);
  oval(shin, black, ankle, [0.167, 0.118, 0.168]);
  const shoe = joint(shin, "Shoe" + s, ankle);
  shoe.scale.set(1.13, 1.13, 1.14);
  oval(shoe, blue, [0, -0.14, 0.103], [0.174, 0.195, 0.337]);
  box(shoe, navy, [0, -0.25, 0.107], [0.356, 0.142, 0.664], undefined, 0.069);
  box(shoe, blue, [0, -0.23, 0.113], [0.365, 0.115, 0.68], undefined, 0.055);
  oval(shoe, sky, [0, -0.179, 0.289], [0.165, 0.091, 0.168]);
  oval(shoe, blue, [0, -0.166, 0.259], [0.164, 0.098, 0.173]);
  for (const side of [-1, 1]) {
    line(
      shoe,
      sky,
      [
        [side * 0.143, -0.09, -0.095],
        [side * 0.164, -0.162, 0.04],
        [side * 0.154, -0.096, 0.228],
      ],
      0.016,
    );
    line(
      shoe,
      navy,
      [
        [side * 0.139, -0.07, -0.09],
        [side * 0.165, -0.132, 0.04],
        [side * 0.144, -0.066, 0.21],
      ],
      0.016,
    );
  }
  for (let k = 0; k < 5; k++) {
    const h = 0.031 - k * 0.024,
      z = 0.056 + 0.044 * k;
    line(
      shoe,
      sky,
      [
        [-0.097, h - 0.028, z],
        [0, h + 0.01, z + 0.012],
        [0.097, h - 0.028, z],
      ],
      0.014,
    );
  }
  for (let k = 0; k < 9; k++)
    box(
      shoe,
      k % 3 ? blue : navy,
      [0, -0.325, -0.153 + 0.067 * k],
      [0.307, 0.036, 0.036],
      [0, 0.1 * Math.cos(k), 0],
    );
}
// Batch static pieces by joint and material, leaving the motion pivots intact.
root.traverse((g) => {
  if (!g.isGroup) return;
  const batches = new Map();
  for (const obj of [...g.children]) {
    if (!obj.isMesh) continue;
    obj.updateMatrix();
    const geo = obj.geometry.applyMatrix4(obj.matrix);
    geo.deleteAttribute("uv");
    if (!batches.has(obj.material)) batches.set(obj.material, []);
    batches.get(obj.material).push(geo.index ? geo : mergeVertices(geo));
    g.remove(obj);
  }
  for (const [material, parts] of batches)
    mesh(g, mergeGeometries(parts), material, [0, 0, 0]);
});
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const data = await new GLTFExporter().parseAsync(root, {
  binary: true,
  trs: true,
});
await writeFile("design/experiments/pilot.glb", new Uint8Array(data));
