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

function plot(root: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 400;
  root.append(canvas);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法绘制示例");
  return context;
}

function spring(root: HTMLElement) {
  const ctx = plot(root);
  const damping = slider(root, "阻尼", 2, 36, 8, 1);
  const speed = slider(root, "初速度", -6, 12, 0, 1);
  const caption = document.createElement("p");
  root.append(caption);
  function draw() {
    let x = 0,
      v = speed.valueAsNumber,
      peak = 1;
    ctx.clearRect(0, 0, 1200, 400);
    ctx.fillStyle = "#8493af";
    ctx.fillRect(0, 180, 1200, 3);
    ctx.beginPath();
    // Two seconds at 600 steps/s, matching the integration in the article.
    for (let i = 0; i < 1200; i++) {
      v += (100 * (1 - x) - damping.valueAsNumber * v) / 600;
      x += v / 600;
      peak = Math.max(peak, x);
      ctx.lineTo(i, 330 - 150 * x);
    }
    ctx.strokeStyle = "#4277f2";
    ctx.lineWidth = 6;
    ctx.stroke();
    caption.textContent = `前 2 秒的位移 · 灰线为目标位置，最大超出 ${((peak - 1) * 100).toFixed(1)}%。阻尼为 20 时达到临界阻尼。`;
  }
  damping.oninput = speed.oninput = draw;
  draw();
}

function space(root: HTMLElement) {
  const desk = document.createElement("div");
  desk.className = "perspective";
  const page = document.createElement("span");
  page.textContent = "CSS";
  desk.append(document.createElement("span"), page);
  root.append(desk);
  const distance = slider(root, "透视距离", 240, 2000, 1400, 20, "px");
  const angle = slider(root, "旋转角度", -80, 80, -35, 1, "°");
  function draw() {
    desk.style.perspective = `${distance.value}px`;
    page.style.transform = `rotateY(${angle.value}deg)`;
  }
  distance.oninput = angle.oninput = draw;
  draw();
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
    case "spring":
      return spring(root);
    case "space":
      return space(root);
    case "orbit":
      return orbit(root);
    case "waveform":
      return waveform(root);
    default:
      throw new Error("未知示例");
  }
}

function waveform(root: HTMLElement) {
  const signal = document.createElement("div");
  signal.className = "signal";
  root.append(signal);
  const ctx = plot(signal);
  const cursor = document.createElement("i");
  signal.append(cursor);
  const time = slider(root, "时间轴", 0, 4, 0, 0.01, " 秒");
  const play = document.createElement("button");
  play.textContent = "播放测试信号";
  const caption = document.createElement("p");
  caption.textContent =
    "本地合成的 4 秒测试音。点击波形定位，试着找到最强的脉冲。";
  root.append(play, caption);
  const rate = 24000;
  const samples = new Float32Array(rate * 4);
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const envelope =
      0.03 * (1 - Math.cos(2 * Math.PI * t)) +
      0.19 * Math.exp(-(((t - 2.35) / 0.044) ** 2));
    samples[i] = envelope * Math.sin(2 * Math.PI * 330 * t);
  }
  ctx.fillStyle = "#4277f2";
  for (let i = 0; i < 1200; i++) {
    const block = samples.subarray(i * 80, (i + 1) * 80);
    const high = Math.max(...block),
      low = Math.min(...block);
    ctx.fillRect(i, 200 - high * 800, 1, Math.max(1, (high - low) * 800));
  }
  let context: AudioContext | undefined;
  let source: AudioBufferSourceNode | undefined;
  let frame = 0,
    start = 0;
  function stop() {
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source = undefined;
    }
    play.textContent = "播放测试信号";
  }
  function position(seconds: number) {
    time.valueAsNumber = Math.min(4, Math.max(0, seconds));
    time.dispatchEvent(new Event("input"));
  }
  function run() {
    if (!context) return;
    if (time.valueAsNumber >= 4) position(0);
    const buffer = context.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    start = context.currentTime - time.valueAsNumber;
    source.onended = () => {
      stop();
      position(4);
    };
    source.start(0, time.valueAsNumber);
    play.textContent = "暂停";
    const tick = () => {
      if (!context || !source) return;
      position(context.currentTime - start);
      frame = requestAnimationFrame(tick);
    };
    tick();
  }
  play.onclick = async () => {
    if (source) return stop();
    try {
      context ??= new AudioContext();
      await context.resume();
      run();
    } catch (error) {
      console.error(error);
      caption.textContent = "无法播放测试音，请检查浏览器音频权限。";
    }
  };
  time.oninput = (event) => {
    cursor.style.left = `${time.valueAsNumber * 25}%`;
    if (event.isTrusted) stop();
  };
  signal.onclick = (e) => {
    const playing = !!source;
    stop();
    position(
      (4 * (e.clientX - signal.getBoundingClientRect().left)) /
        signal.clientWidth,
    );
    if (playing) run();
  };
  window.addEventListener("pagehide", () => {
    stop();
    void context?.close();
    context = undefined;
  });
}
