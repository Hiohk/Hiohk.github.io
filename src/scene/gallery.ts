import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { orbitStep } from "./motion";
import { studio, portraitMaterial } from "./lighting";
import { buildObjects } from "./objects";
import { renderRatio } from "./quality";
const desktop = [
    [0.218, 0.274, -0.09, 0.209],
    [0.506, 0.173, -0.36, 0.125],
    [0.821, 0.276, -0.08, 0.146],
    [0.858, 0.462, 0.035, 0.155],
    [0.742, 0.677, 0.122, 0.207],
    [0.503, 0.731, 0.29, 0.212],
    [0.197, 0.605, 0.064, 0.175],
    [0.155, 0.42, -0.015, 0.149],
  ],
  mobile = [
    [0.233, 0.19, -0.12, 0.318],
    [0.5, 0.16, -0.24, 0.21],
    [0.787, 0.191, -0.14, 0.231],
    [0.785, 0.51, 0.14, 0.28],
    [0.782, 0.767, 0.125, 0.322],
    [0.495, 0.738, 0.23, 0.346],
    [0.214, 0.765, 0.105, 0.298],
    [0.155, 0.455, 0.02, 0.245],
  ],
  slots = [0, 1, 3, 2],
  poses = [
    [-0.12, -0.55, -0.265],
    [0.39, -0.48, 0.28],
    [0.21, -0.4, 0.255],
    [-0.31, -0.42, 0.18],
  ],
  mod = (i: number, t: number) => ((i % t) + t) % t;
// Closed Catmull–Rom path through the eight orbit positions.
function sample(i: number[][], t: number) {
  const e = Math.floor(t),
    n = t - e,
    r = (s: number) => i[mod(e + s, 8)];
  return r(0).map((s, o) => {
    const a = r(-1)[o],
      c = r(1)[o],
      l = r(2)[o];
    return (
      s +
      0.5 *
        n *
        (c - a + n * (2 * a - 5 * s + 4 * c - l + n * (3 * s - a - 3 * c + l)))
    );
  });
}
export async function gallery(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  mouse: { x: number; y: number; active: boolean },
  invalidate: () => void,
) {
  const avatar = canvas.parentElement!.querySelector<HTMLImageElement>(".person")!;
  // A srcset image reports density-corrected dimensions, not the GPU upload size.
  const portrait = await new T.TextureLoader().loadAsync(avatar.currentSrc || avatar.src);
  const renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 1, 3e4),
    room = new RoomEnvironment(),
    generator = new T.PMREMGenerator(renderer),
    environment = generator.fromScene(room, 0.025);
  room.dispose();
  generator.dispose();
  scene.environment = environment.texture;
  const lighting = studio(scene),
    objects = (await buildObjects()).map((object, index) => {
      object.root.userData.index = index;
      scene.add(object.root);
      return {
        ...object,
        heat: 0,
        lag: 0,
        tilt: 0,
        inertia: [0.76, 0.58, 1, 0.4][index],
      };
    }),
    stage = canvas.parentElement!;
  portrait.colorSpace = T.SRGBColorSpace;
  const body = new T.Mesh(
    new T.PlaneGeometry(),
    portraitMaterial(portrait, lighting.night, lighting.sway),
  );
  scene.add(body);
  await renderer.compileAsync(scene, camera);
  const mask = document.createElement("canvas");
  mask.width = mask.height = 192;
  const ctx = mask.getContext("2d")!;
  ctx.drawImage(portrait.image, 0, 0, 192, 192);
  const pixels = ctx.getImageData(0, 0, 192, 192).data,
    tags = Array.from(document.querySelectorAll<HTMLElement>(".tag")),
    shadows = Array.from(
      document.querySelectorAll<HTMLElement>(".object-shadow"),
    ),
    ground = document.querySelector<HTMLElement>(".ground")!;
  let width = 1,
    height = 1,
    distance = 1,
    compact = false;
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    compact = width <= 800;
    renderer.setPixelRatio(renderRatio(width, height, devicePixelRatio, compact ? 1.6 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    distance = height / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
    camera.position.z = distance;
    camera.far = distance * 4;
    camera.updateProjectionMatrix();
    invalidate();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    hits = [body, ...objects.map((object) => object.root)];
  function pick() {
    ray.setFromCamera(pointer.set(mouse.x, mouse.y), camera);
    for (const object of ray.intersectObjects(hits, true)) {
      if (!object.object.visible) continue;
      if (object.object === body && object.uv) {
        const pixel =
          Math.floor(object.uv.x * 192) +
          192 * Math.floor((1 - object.uv.y) * 192);
        if (pixels[pixel * 4 + 3] > 32) return 4;
        continue;
      }
      let index = object.object;
      for (; index.parent && index.parent !== scene;) index = index.parent;
      if (index.visible && index.userData.index !== void 0)
        return index.userData.index;
    }
    return -1;
  }
  const damp = T.MathUtils.damp,
    lerp = T.MathUtils.lerp,
    smoothstep = T.MathUtils.smoothstep;
  let pitch = 0,
    yaw = 0,
    pitchVelocity = 0,
    yawVelocity = 0;
  const inspection = {
    yaw: 0,
    pitch: 0,
    held: false,
    grab() {
      this.held = true;
      this.yaw = yaw;
      this.pitch = pitch;
      pitchVelocity = yawVelocity = 0;
      return { yaw, pitch };
    },
    release() {
      this.held = false;
      this.pitch = 0;
      const turn = 2 * Math.PI;
      this.yaw =
        Math.round(
          (this.yaw + T.MathUtils.clamp(yawVelocity * 0.075, -0.95, 0.95)) /
            turn,
        ) * turn;
      yawVelocity = T.MathUtils.clamp(yawVelocity, -12, 12);
      pitchVelocity = T.MathUtils.clamp(pitchVelocity, -4, 4);
    },
    reset() {
      this.held = false;
      this.pitch = this.yaw = pitch = yaw = pitchVelocity = yawVelocity = 0;
    },
  };
  let time = 0,
    pointerX = 0,
    pointerY = 0,
    selected = -1,
    progress = 0,
    hovered = -1;
  function render(
    position: number,
    speed: number,
    dt: number,
    dragging: boolean,
    active: number,
    reduced = false,
  ) {
    if (!reduced) {
      time += dt;
    }
    if (reduced) {
      pitch = inspection.pitch;
      yaw = inspection.yaw;
      pitchVelocity = yawVelocity = 0;
    } else {
      if (selected !== -1) {
        [pitch, pitchVelocity] = orbitStep(
          pitch,
          pitchVelocity,
          inspection.pitch,
          dt,
          inspection.held,
        );
        [yaw, yawVelocity] = orbitStep(
          yaw,
          yawVelocity,
          inspection.yaw,
          dt,
          inspection.held,
        );
      }
    }
    if (active !== -1) {
      selected = active;
    }
    progress = reduced
      ? +(active !== -1)
      : T.MathUtils.clamp(
          progress + ((active !== -1 ? 1 : -1) * dt) / 0.72,
          0,
          1,
        );
    if (progress === 0) {
      selected = -1;
    }
    const focus = smoothstep(progress, 0, 0.7),
      unfold = smoothstep(progress, 0.32, 1),
      floatAmount = reduced ? 0 : 1 - focus;
    pointerX = damp(pointerX, mouse.x * floatAmount, 4, dt);
    pointerY = damp(pointerY, mouse.y * floatAmount, 4, dt);
    lighting.update(dt, pointerX, speed, reduced, distance);
    const hit =
      mouse.active && !dragging && selected === -1 && Math.abs(speed) < 0.12
        ? pick()
        : -1;
    (hit !== hovered &&
      ((hovered = hit),
      tags.forEach((item, id) => item.classList.toggle("hot", hovered === id))),
      (canvas.style.cursor = dragging
        ? "grabbing"
        : hovered >= 0
          ? "pointer"
          : "grab"));
    // Map the orbit into the hero artwork, returning to the full viewport for previews.
    const fly = reduced ? 0 : Number(stage.dataset.fly || 0);
    position += fly * 1.35;
    const cx = compact ? 0.5 : 0.69 - 0.012 * fly;
    const cy = compact ? Math.max(0.645, 0.5 + 122 / height) : 0.51;
    const sx =
      (compact ? Math.min(0.96, (height / width) * 0.48) : 0.61) *
      (1 + fly * 0.38);
    const sy = (compact ? 0.43 : 0.88) * (1 + fly * 0.4);
    const size = Math.min(
        width * (compact ? 0.748 : 0.488),
        height * (compact ? 0.54 : 0.805),
      ),
      isPortrait = selected === 4;
    stage.classList.toggle("handoff", active === 4 && focus === 1);
    const bodySize =
      size *
      lerp((compact ? 0.69 : 0.77) * (1 - 0.78 * fly * fly), 1, focus) *
      (isPortrait ? 1 + focus * (compact ? -0.32 : 0.09) : 1 - 0.32 * focus);
    body.scale.set(bodySize, bodySize * 0.98, 1);
    body.material.opacity = isPortrait ? 1 : 1 - focus;
    body.visible = body.material.opacity > 0.005;
    body.position.set(
      lerp(
        (cx - 0.5) * width,
        compact ? 0 : -0.217 * width,
        isPortrait ? focus : 0,
      ) +
        size * (0.017 * pointerX + 0.012 * Math.sin(0.79 * time) * floatAmount),
      lerp(
        (0.5 - cy) * height,
        (compact ? 0.231 : 0) * height,
        isPortrait ? focus : 0,
      ) +
        size *
          ((0.03 * Math.sin(1.17 * time) + 0.006 * Math.cos(0.62 * time)) *
            floatAmount +
            0.017 * pointerY),
      0,
    );
    body.rotation.z =
      (0.037 * Math.sin(0.79 * time) - 0.091 * lighting.sway.value) *
        floatAmount -
      0.029 * pointerX;
    ground.style.transform =
      "translate(-50%,-50%) scale(" + (1 - 0.15 * Math.sin(1.17 * time)) + ")";
    const visibility =
      (1 - smoothstep(Math.abs(speed), 0.1, 0.52)) *
      (1 - smoothstep(Math.abs(position - Math.round(position)), 0.025, 0.205));
    objects.forEach((item, id) => {
      const { root } = item,
        chosen = id === selected,
        momentum = Math.tanh(speed * 0.63) * floatAmount;
      item.lag = reduced
        ? 0
        : damp(
            item.lag,
            momentum * (0.045 + 0.074 * item.inertia),
            13 - 4 * item.inertia,
            dt,
          );
      item.tilt = reduced
        ? 0
        : damp(item.tilt, momentum, 10 - 4 * item.inertia, dt);
      const phase = mod(slots[id] + position - item.lag, 4) * 2,
        [px, py, pz, baseScale] = sample(compact ? mobile : desktop, phase),
        slot = mod(slots[id] + Math.round(position), 4),
        tag = tags[id],
        className = "tag tag-" + slots[slot] + (hovered === id ? " hot" : "");
      if (tag.className !== className) {
        tag.className = className;
      }
      tag.style.opacity = String(visibility * (1 - focus));
      tag.style.pointerEvents = visibility > 0.5 ? "auto" : "none";
      const hot =
        !dragging &&
        selected === -1 &&
        (hovered === id || tag.matches(":hover,:focus-visible"));
      item.heat = reduced ? 0 : damp(item.heat, hot ? 1 : 0, 9, dt);
      const wave = time * (1.05 + id * 0.079) + id * 2.12,
        side = Math.sin((phase * Math.PI) / 2),
        tilt = item.tilt,
        depth = lerp(
          pz + (0.022 * Math.cos(wave) + item.heat * 0.08) * floatAmount,
          chosen ? 0.24 : -0.42,
          focus,
        ),
        perspective = 1 - depth,
        attraction = item.heat * (mouse.active && hovered === id ? 0.095 : 0),
        left =
          px +
          attraction * (mouse.x * 0.5 + 0.5 - px) +
          0.013 * Math.sin(wave * 0.64) * floatAmount +
          pointerX * (0.018 + pz * 0.047),
        top =
          py +
          attraction * (0.5 - mouse.y * 0.5 - py) +
          (0.024 * Math.sin(wave) + 0.005 * Math.cos(wave * 1.65)) *
            floatAmount -
          pointerY * (0.022 + pz * 0.041),
        targetX = compact ? (id === 1 ? 0.657 : 0.5) : id === 1 ? 0.351 : 0.275,
        targetY = compact
          ? id === 3
            ? 0.298
            : 0.247
          : id === 3
            ? 0.536
            : id === 0
              ? 0.517
              : 0.475,
        screenX = lerp(cx + (left - 0.5) * sx, targetX, chosen ? focus : 0),
        screenY = lerp(
          cy + (top - (compact ? 0.47 : 0.48)) * sy,
          targetY,
          chosen ? focus : 0,
        ),
        normalSize =
          Math.min(
            width *
              baseScale *
              (id === 1
                ? 0.79 +
                  0.21 * Math.max(0, Math.sin((phase * Math.PI) / 4)) ** 2
                : 1),
            height *
              (id === 1 ? (compact ? 0.19 : 0.28) : compact ? 0.26 : 0.348),
          ) *
          (1 + item.heat * 0.1 + depth * 0.22),
        expandedSize = Math.min(
          width *
            (compact
              ? [0.474, 0.354, 0.539, 0.445][id]
              : [0.337, 0.202, 0.36, 0.3][id]),
          height * (compact ? 0.326 : 0.54),
        ),
        scale = lerp(
          normalSize * (compact ? 0.59 : 0.62) * (1 + fly * fly * 2),
          chosen ? expandedSize : 0,
          focus,
        );
      root.visible = scale > 1;
      root.position.set(
        (screenX - 0.5) * width * perspective,
        (0.5 - screenY) * height * perspective,
        depth * distance,
      );
      root.scale.setScalar((scale * perspective) / (id === 1 ? 1.47 : 2));
      const [rx, ry, rz] = poses[id],
        rotationFactor = 1 - item.heat * 0.66;
      root.rotation.set(
        (chosen ? pitch : 0) +
          lerp(
            (rx + 0.08 * Math.sin(wave) - 0.124 * pointerY) * rotationFactor +
              0.25 * tilt,
            id === 2 ? 0.13 : 0.045,
            focus,
          ),
        (chosen ? yaw : 0) +
          lerp(
            (ry + 0.155 * Math.sin(wave * 0.85) + 0.19 * pointerX) *
              rotationFactor +
              0.92 * side +
              0.53 * tilt,
            id === 2 ? -0.16 : 0.035,
            focus,
          ),
        lerp(
          (rz + 0.076 * Math.cos(wave)) * rotationFactor -
            (0.21 + 0.12 * (1 - item.inertia)) * tilt,
          id === 2 ? 0.18 : -0.04,
          focus,
        ),
        "ZXY",
      );
      item.move(chosen ? unfold : 0);
      const shadow = shadows[id];
      shadow.style.left = 100 * screenX + "%";
      shadow.style.top =
        100 * (py + (normalSize / height) * (id === 1 ? 0.78 : 0.57) + 0.039) +
        "%";
      shadow.style.width = scale * (0.86 - 0.09 * Math.cos(wave)) + "px";
      shadow.style.opacity = String(
        (0.45 + 0.19 * Math.sin(wave)) * (1 - focus),
      );
    });
    renderer.render(scene, camera);
  }
  function dispose() {
    observer.disconnect();
    const materials = new Set<T.Material>();
    scene.traverse((node) => {
      if (node instanceof T.Mesh) {
        node.geometry.dispose();
        materials.add(node.material);
      }
    });
    for (const material of materials) {
      if (material instanceof T.MeshStandardMaterial)
        material.bumpMap?.dispose();
      if ("map" in material && material.map instanceof T.Texture)
        material.map.dispose();
      material.dispose();
    }
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {
    renderer,
    render,
    pick,
    dispose,
    inspection,
  };
}
