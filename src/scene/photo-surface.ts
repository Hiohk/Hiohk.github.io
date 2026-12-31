import * as T from "three";
import { renderRatio } from "./quality";

// Units are fractions of the gallery height. The projected centre line
// matches the DOM hit areas, even while the sheet folds away in depth.
const vertexShader = /* glsl */ `
 uniform vec2 size;
 uniform float center, speed, radius;
 varying vec2 tex;
 varying float light;
 void main(){
   tex = uv;
   float y = position.y * size.y - center;
   float x = position.x * size.x;
   float edge = abs(y);
   float upper = smoothstep(-0.13,0.13,y);
   float roll = mix(0.22,1.0,upper) + speed*(upper-.5)*.54;
   float hinge = max(edge - .085, 0.);
   float fold = roll * hinge * smoothstep(0.,.28,hinge);
   // Let the sides follow the spine with a slight lag during a flick.
   float sides = position.x * position.x * 4.;
   float flex = speed * sides * sin(uv.y*3.14159);
   float z = -fold - .085*flex - .08*abs(speed)*sides;
   float arc = radius * atan(y/radius);
   x += fold * .108 + .012 * flex;
   float projectedY = arc - .022*flex;
   vec3 p = vec3(x,projectedY * (1. - z / cameraPosition.z),z);
   gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
   light = 1. - .28*fold + .035*flex;
 }
`;
const fragmentShader = /* glsl */ `
 uniform sampler2D photo;
 uniform vec2 crop;
 uniform float focalX;
 varying vec2 tex;
 varying float light;
 void main(){
   vec2 st = tex*crop + (1.-crop)*vec2(focalX,.5);
   gl_FragColor = texture2D(photo,st);
   gl_FragColor.rgb *= light;
   #include <colorspace_fragment>
 }
`;

export function createSurface(
  root: HTMLElement,
  images: (HTMLImageElement | null)[],
  radius: number,
  refresh: () => void,
) {
  const canvas = document.createElement("canvas");
  canvas.className = "photo-surface";
  canvas.ariaHidden = "true";
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 6);
  camera.position.z = 0.5 / Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const geometry = new T.PlaneGeometry(1, 1, 24, 80);
  function texture(image: HTMLImageElement) {
    const photo = new T.Texture(image);
    photo.colorSpace = T.SRGBColorSpace;
    photo.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return photo;
  }
  const meshes = images.map((image) => {
    if (!image) return null;
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        photo: { value: texture(image) },
        size: { value: new T.Vector2() },
        center: { value: 0 },
        speed: { value: 0 },
        radius: { value: radius },
        crop: { value: new T.Vector2() },
        focalX: { value: Number(image.dataset.focus ?? 0.5) },
      },
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  root.prepend(canvas);
  function replace(index: number, image: HTMLImageElement) {
    const uniform = meshes[index]?.material.uniforms.photo;
    if (!uniform) return;
    uniform.value.dispose();
    uniform.value = texture(image);
  }
  let width = 0,
    height = 0;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    refresh();
  });
  canvas.addEventListener("webglcontextrestored", refresh);
  function begin(w: number, h: number) {
    if (width !== w || height !== h) {
      width = w;
      height = h;
      canvas.style.width = w + "px";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        renderRatio(w, h, devicePixelRatio, 1800 / Math.max(w, h)),
      );
      renderer.setSize(w, h, false);
    }
    meshes.forEach((m) => {
      if (m) m.visible = false;
    });
  }
  function place(
    i: number,
    center: number,
    w: number,
    h: number,
    speed: number,
  ) {
    const mesh = meshes[i],
      image = images[i];
    if (!mesh || !image?.naturalWidth || context!.isContextLost()) return false;
    const u = mesh.material.uniforms;
    const texture: T.Texture = u.photo.value;
    if (!texture.version) texture.needsUpdate = true;
    const ratio = w / h / (image.naturalWidth / image.naturalHeight);
    u.crop.value.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
    u.size.value.set(w, h);
    u.center.value = center;
    u.speed.value = speed;
    mesh.visible = true;
    return true;
  }
  function draw() {
    if (!context!.isContextLost()) renderer.render(scene, camera);
  }
  // A named View Transition needs the selected photo isolated from its neighbours.
  function snapshot(i: number, button: HTMLButtonElement) {
    const mesh = meshes[i];
    const copy = button.querySelector("canvas");
    if (!mesh?.visible || !copy) return;
    const box = button.getBoundingClientRect(),
      bounds = canvas.getBoundingClientRect();
    const ratio = canvas.width / bounds.width;
    copy.width = Math.round(box.width * ratio);
    copy.height = Math.round(box.height * ratio);
    draw();
    copy
      .getContext("2d")!
      .drawImage(
        canvas,
        (box.x - bounds.x) * ratio,
        (box.y - bounds.y) * ratio,
        copy.width,
        copy.height,
        0,
        0,
        copy.width,
        copy.height,
      );
    copy.style.visibility = "visible";
    mesh.visible = false;
    draw();
  }
  function dispose() {
    geometry.dispose();
    meshes.forEach((m) => {
      m?.material.uniforms.photo.value.dispose();
      m?.material.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  return { begin, place, replace, draw, snapshot, dispose };
}
