function slider(
  root: HTMLElement,
  name: string,
  min: number,
  max: number,
  value: number,
  step: number,
  unit = "",
) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const output = document.createElement("output");
  input.type = "range";
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.valueAsNumber = value;
  const sync = () => (output.value = input.value + unit);
  input.addEventListener("input", sync);
  sync();
  label.append(name, input, output);
  root.append(label);
  return input;
}

async function orbit(root: HTMLElement) {
  const [T, { SVGRenderer }] = await Promise.all([
    import("three"),
    import("three/addons/renderers/SVGRenderer.js"),
  ]);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 3, 0.1, 30);
  camera.position.z = 7;
  const renderer = new SVGRenderer();
  renderer.setSize(900, 300);
  const center = new T.Mesh(
    new T.BoxGeometry(1.5, 2.7, 0.4),
    new T.MeshBasicMaterial({ color: 0x8998b7 }),
  );
  scene.add(center);
  const geometry = new T.BoxGeometry(0.64, 0.64, 0.64);
  const objects = [0x2f68eb, 0xf18a39, 0x287b7c, 0xb45988].map((color) => {
    const cube = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    cube.rotation.set(0.4, 0.45, 0);
    scene.add(cube);
    return cube;
  });
  root.append(renderer.domElement);
  const angle = slider(root, "轨道角度", 0, 360, 25, 1, "°");
  const depth = slider(root, "纵深", 0, 2, 1.1, 0.1);
  function draw() {
    objects.forEach((cube, i) => {
      const t = (angle.valueAsNumber / 360 + i / 4) * Math.PI * 2;
      cube.position.set(
        3 * Math.cos(t),
        1.4 * Math.sin(t),
        -depth.valueAsNumber * Math.sin(t),
      );
    });
    renderer.render(scene, camera);
    renderer.domElement.style.backgroundColor = "var(--paper)";
  }
  angle.oninput = depth.oninput = draw;
  draw();
}

export async function mount(root: HTMLElement, name: string) {
  switch (name) {
    case "orbit":
      return orbit(root);
    default:
      throw new Error("未知示例");
  }
}
