import * as T from "three";

// Estimate a soft rim from the cutout's alpha. Sampling the original mask
// preserves the hair, headphones and gaps between the straps at any scale.
export function portraitMaterial(
  map: T.Texture,
  night: { value: number },
  sway: { value: number },
) {
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    alphaTest: 0.08,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.uniforms.uSway = sway;
    shader.fragmentShader =
      "uniform float uNight; uniform float uSway;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
   vec2 uvp = vMapUv;
   vec2 side = vec2(0.005 + uSway * 0.002,0.003);
   float edge = 1.0 - texture2D(map,uvp+side,1.0).a;
   float soft = 1.0 - texture2D(map,uvp+side*2.5,3.0).a;
   float fill = 1.0 - texture2D(map,uvp+vec2(-0.006,0.006),2.35).a;
   float highlight = smoothstep(.43,.99,uvp.y + .12*uvp.x);
   vec3 day = outgoingLight * (0.985 + highlight*.085);
   vec3 dusk = outgoingLight * mix(vec3(.42,.53,.91),vec3(.92,.91,1.05),highlight);
   dusk += vec3(.044,.115,.36)*(.86*edge+.34*soft) + vec3(.048,.07,.15)*fill;
   outgoingLight = mix(day,dusk,uNight);
   #include <opaque_fragment>
 `,
      );
  };
  return material;
}
export function studio(scene: T.Scene) {
  const key = new T.DirectionalLight(),
    rim = new T.DirectionalLight(),
    sky = new T.HemisphereLight(0xffffff, 0xd0d8ff);
  const bounce = new T.DirectionalLight(0x718fff);
  bounce.position.set(-4, -2, 1);
  scene.add(key, rim, sky, bounce);
  const dayKey = new T.Color(0xfffaff),
    nightKey = new T.Color(0xc9d7ff);
  const dayRim = new T.Color(0xe4ebff),
    nightRim = new T.Color(0x658eff);
  const dayHaze = new T.Color(0xf7f6f6),
    nightHaze = new T.Color(0x1b2136);
  const fog = (scene.fog = new T.Fog(0xf7f6f6));
  const isNight = () => document.documentElement.dataset.theme === "night";
  const night = { value: Number(isNight()) },
    sway = { value: 0 };
  function update(
    dt: number,
    x: number,
    speed: number,
    instant: boolean,
    distance: number,
  ) {
    const target = Number(isNight());
    const k = (night.value = instant
      ? target
      : T.MathUtils.damp(night.value, target, 6.8, dt));
    sway.value = instant
      ? 0
      : T.MathUtils.damp(sway.value, Math.tanh(speed) + x * 0.45, 6, dt);
    fog.near = distance * 1.025;
    fog.far = distance * 1.95;
    fog.color.lerpColors(dayHaze, nightHaze, k);
    key.color.lerpColors(dayKey, nightKey, k);
    key.position.set(-3 + sway.value * 2, 5, 5 - k);
    key.intensity = 1.95 - 0.68 * k;
    rim.position.set(2.4 - sway.value, 3.3, -2);
    rim.color.lerpColors(dayRim, nightRim, k);
    rim.intensity = 2.4 + k * 2.9;
    sky.intensity = 0.34 - k * 0.19;
    bounce.intensity = 0.16 + k * 1.1;
    scene.environmentIntensity = 0.86 - 0.52 * k;
    scene.environmentRotation.y = sway.value * 0.15;
  }
  return { night, sway, update };
}
