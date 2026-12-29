// Evening light on the Square: low sun, soft sky light, haze and reflections.
import * as T from "three";
import { sky } from "./town.js";

export function evening(renderer, scene) {
  scene.fog = new T.Fog(new T.Color(0.45, 0.33, 0.44), 100, 700);
  const hemi = new T.HemisphereLight(0xcfc4dc, 0x86695a, 1.1);
  const sun = new T.DirectionalLight(0xffb48a, 5);
  sun.position.set(-80, 72, 130); sun.target.position.set(0, 0, 50);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 78, bottom: -70, near: 10, far: 320 });
  scene.add(hemi, sun, sun.target);

  // Reflected light: the sky outside, and a warm room with bright windows inside
  const bake = new T.PMREMGenerator(renderer);
  const outside = new T.Scene(); sky(outside);
  const ground = new T.Mesh(new T.CircleGeometry(380, 40), new T.MeshBasicMaterial({ color: 0x4a4034 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2; outside.add(ground);
  scene.environment = bake.fromScene(outside, 0.01, 0.1, 900).texture; scene.environmentIntensity = 1.25;
  return { hemi, sun, bake };
}
