import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export async function createPilot(renderer: T.WebGLRenderer, scene: T.Scene) {
  const { scene: body } = await new GLTFLoader().loadAsync("/models/pilot.glb");
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.45;
  const sun = new T.DirectionalLight(0xfff6ed, 2.15);
  sun.position.set(-4, 6, 4);
  const rim = new T.DirectionalLight(0xadc5ff, 3.8);
  rim.position.set(3, 2, -3);
  scene.add(body, sun, rim, new T.HemisphereLight(0xffffff, 0xaab3ff, 0.65));
  const rot = (name: string) => body.getObjectByName(name)!.rotation;
  const parts = [-1, 1].map((s) => ({
    s,
    arm: rot("Arm" + s),
    elbow: rot("Elbow" + s),
    hand: rot("Hand" + s),
    hip: rot("Hip" + s),
    knee: rot("Knee" + s),
    shoe: rot("Shoe" + s),
  }));
  const helmet = rot("Helmet"),
    jacket = rot("Jacket");
  const sin = Math.sin;
  let yaw = 0,
    pitch = 0,
    impulse = 0,
    lag = 0;
  const turn = { yaw: 0, pitch: 0, held: false, velocity: 0 };
  function animate(t: number, dt: number, x: number, y: number, drive: number) {
    // Shoulders react first, shoes settle last. No accumulated position error.
    impulse = T.MathUtils.damp(impulse, drive, 5, dt);
    lag = T.MathUtils.damp(lag, impulse, 2.6, dt);
    yaw = T.MathUtils.damp(yaw, turn.yaw, turn.held ? 16 : 4, dt);
    pitch = T.MathUtils.damp(pitch, turn.pitch, 10, dt);
    if (!turn.held) {
      turn.yaw += turn.velocity * dt;
      turn.velocity *= Math.exp(-5 * dt);
      turn.pitch *= Math.exp(-3 * dt);
      if (Math.abs(turn.velocity) < 1)
        turn.yaw = T.MathUtils.damp(
          turn.yaw,
          Math.round(turn.yaw / (2 * Math.PI)) * 2 * Math.PI,
          2.3,
          dt,
        );
    }
    body.rotation.set(
      -0.018 + pitch + 0.045 * sin(t * 0.98),
      -0.46 + 0.22 * x + 0.12 * sin(0.72 * t) + yaw + 0.34 * impulse,
      -0.38 + 0.1 * sin(0.88 * t) - 0.095 * x - 0.2 * lag,
      "ZXY",
    );
    jacket.set(
      -0.09 + 0.054 * sin(t * 1.25),
      0.075 * sin(t * 0.73) + 0.09 * impulse,
      0.04 * sin(t * 0.72),
    );
    helmet.set(
      0.042 - 0.14 * y + 0.065 * sin(t * 1.14),
      0.38 * x + 0.18 * sin(0.8 * t) - 0.11 * lag,
      0.09 + 0.07 * sin(0.86 * t),
    );
    for (const { s, arm, elbow, hand, hip, knee, shoe } of parts) {
      const wave = sin(t * 1.07 + s);
      arm.set(
        0.09 * wave,
        s * 0.24 + 0.16 * sin(0.8 * t + s),
        s * (0.32 + 0.25 * wave + 0.21 * lag) + 0.19,
      );
      elbow.set(
        -0.15 + 0.16 * wave,
        s * 0.19 * sin(0.78 * t + s),
        s * (0.23 + 0.28 * sin(t + s - 0.55)),
      );
      hand.set(0.28 * wave, 0.13 * sin(t * 0.7), s * 0.2 * sin(t + s - 0.95));
      hip.set(
        0.02 + 0.145 * sin(0.9 * t + s) - 0.13 * lag,
        0.12 * wave,
        s * 0.074 * wave,
      );
      knee.set(
        0.04 + 0.16 * sin(0.88 * t + s - 0.6) + 0.23 * lag,
        0.06 * wave,
        0.095 * sin(t + s),
      );
      shoe.set(
        (s < 0 ? -0.58 : 0.3) + 0.16 * sin(t * 0.88 + s - 1),
        s * 0.33 + 0.14 * wave,
        0.12 * sin(t + s),
      );
    }
  }
  function dispose() {
    env.dispose();
    body.traverse((node) => {
      if (node instanceof T.Mesh) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
  }
  return { body, animate, turn, dispose };
}
