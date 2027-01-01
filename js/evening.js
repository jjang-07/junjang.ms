// Sunset on the Square: a low orange sun, cool light from the sky above, warm haze and reflections.
import * as T from "three";
import { sky, SUN } from "./town.js";

export function evening(renderer, scene) {
  scene.fog = new T.Fog(new T.Color(0.62, 0.34, 0.3), 110, 620);
  // What the sun doesn't reach is lit by blue sky from above and warm ground from below
  const hemi = new T.HemisphereLight(0xa9b4e0, 0x8a5a44, 1);
  const sun = new T.DirectionalLight(0xff8a3c, 9);
  // The light comes from a little further round than the painted sun, so it clears the courthouse and reaches the shops
  sun.target.position.set(0, 0, 50);
  sun.position.set(-0.58, 0.23, -0.78).normalize().multiplyScalar(170).add(sun.target.position);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.07; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 52, bottom: -30, near: 10, far: 340 });
  scene.add(hemi, sun, sun.target);

  // Reflected light: the sky outside, and a warm room with bright windows inside
  const bake = new T.PMREMGenerator(renderer);
  const outside = new T.Scene(); sky(outside, false);
  const ground = new T.Mesh(new T.CircleGeometry(380, 40), new T.MeshBasicMaterial({ color: 0x4a3a30 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2; outside.add(ground);
  scene.environment = bake.fromScene(outside, 0.01, 0.1, 900).texture; scene.environmentIntensity = 1.25;
  return { hemi, sun, bake, dir: SUN };
}
