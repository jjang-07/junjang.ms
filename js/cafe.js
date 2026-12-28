// A made-up version of the coffee shop, built in its own coordinates:
// the front wall is z = 0, the room runs back to z = -14, x is -6 to 6.
import * as T from "three";
import { Kit, place, rect, random, canvasTexture, wood } from "./kit.js";
import { weather } from "./surfaces.js";

export const TABLE = { x: 2.5, y: 0.76, z: -4.3 };

const std = (o) => new T.MeshStandardMaterial({ roughness: 0.8, ...o });

function text(x, s, X, Y, font, color, align = "left") {
  x.font = font; x.fillStyle = color; x.textAlign = align; x.fillText(s, X, Y);
}

function menuBoard() {
  return canvasTexture(2048, 900, (x) => {
    x.fillStyle = "#191b18"; x.fillRect(0, 0, 2048, 900);
    x.fillStyle = "rgba(255,255,255,.02)";
    for (let i = 0; i < 900; i += 26) x.fillRect(0, i, 2048, 13);
    const H = "700 58px 'Hanken Grotesk', Arial, sans-serif", B = "600 44px 'Hanken Grotesk', Arial, sans-serif", cream = "#f3e6c8", gold = "#e6a850";
    const col = (X, title, rows) => {
      text(x, title, X, 170, H, gold);
      rows.forEach(([a, b], i) => { text(x, a, X, 300 + i * 178, B, cream); text(x, b, X, 358 + i * 178, "400 36px 'Hanken Grotesk', Arial, sans-serif", "#b9ae98"); });
    };
    col(90, "Research", [["Ole Miss, Dr. Bo Wang", "2025 to 2026"], ["Independent", "2023 to 2025"], ["Ole Miss, Dr. Thai Le", "2023 to 2024"]]);
    col(770, "Published", [["AAAI 2026", "extended abstract"], ["CSCI 2025", "paper"], ["ICECET 2024", "paper"]]);
    col(1400, "Awards", [["VEX Robot Skills, 1st of 79", "SCORE Showdown, 2026"], ["Regeneron ISEF", "finalist, twice"], ["Public Forum Debate", "2026 state champion"]]);
  });
}

export function buildCafe(scene, M, at, { screen, env }) {
  const k = new Kit(), r = random(17), root = new T.Group();
  root.applyMatrix4(at); scene.add(root);
  const W = 12, D = 14, H = 4.2;
  const C = {
    floor: weather(std({ color: 0x6e6051, roughness: 0.45 }), { vary: 0.75, bump: 0.0012, size: 24, patch: 0.7 }),
    table: std({ map: wood([84, 50, 36], 8, [1.5, 1.5]), roughness: 0.4 }),
    tray: std({ map: wood([150, 98, 58], 12, [0.4, 0.4]), roughness: 0.6 }),
    counter: std({ map: wood([122, 76, 46], 6, [1.4, 0.9], 5), roughness: 0.4 }),
    shelf: std({ map: wood([74, 46, 34], 15, [1.4, 1.4]), roughness: 0.6 }),
    doorWood: std({ map: wood([140, 98, 62], 19, [0.8, 1.6]), roughness: 0.5 }),
    wall: weather(std({ color: 0x34483a, roughness: 0.82 }), { vary: 0.16, bump: 0.0016, size: 60 }), ceil: std({ color: 0x15171a, roughness: 0.95 }),
    frame: std({ color: 0x15171a, roughness: 0.5 }),
    top: std({ map: wood([118, 72, 44], 31, [2, 1]), roughness: 0.25 }), steel: std({ color: 0xc4c2bd, roughness: 0.26, metalness: 0.95 }),
    black: std({ color: 0x16171a, roughness: 0.4 }), cup: std({ color: 0x26221f, roughness: 0.3 }),
    white: std({ color: 0xf0e8da, roughness: 0.4 }), coffee: std({ color: 0x3a1f10, roughness: 0.3 }),
    paper: std({ color: 0xe5d8bb }), sea: std({ color: 0x4f8086, roughness: 0.45 }), land: std({ color: 0xc7a868 }),
    orange: std({ color: 0xf08a1c, roughness: 0.4, emissive: 0x7a2c00, emissiveIntensity: 0.5, side: T.DoubleSide }),
    leaf: std({ color: 0x3f6a41, roughness: 0.7, side: T.DoubleSide }), clay: weather(std({ color: 0x9a5a40 }), { vary: 0.4, patch: 3 }),
    donut: weather(std({ color: 0xa8692f, roughness: 0.7 }), { vary: 0.6, bump: 0.0015, size: 260, patch: 6 }), icing: std({ color: 0xc98a93, roughness: 0.3 }),
    leather: weather(std({ color: 0x94663f, roughness: 0.48 }), { vary: 0.45, bump: 0.0012, size: 190, patch: 1.6 }), brass: std({ color: 0xc08a3e, roughness: 0.28, metalness: 0.9 }),
    alu: std({ color: 0xb0afad, roughness: 0.38, metalness: 0.85 }),
    glass: new T.MeshStandardMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.07, roughness: 0.05, depthWrite: false }),
  };

  for (const m of Object.values(C)) { m.envMap = env; m.envMapIntensity = 1; }

  k.at(at, () => {
    // Room shell
    k.box(C.floor, W, 0.1, D, 0, -0.1, -D / 2);
    k.box(C.ceil, W, 0.2, D, 0, H, -D / 2);
    k.box(C.wall, W, H, 0.2, 0, 0, -D - 0.1);
    k.box(C.wall, 0.2, H, D, W / 2 - 0.1, 0, -D / 2);
    // Monroe Avenue side: green wall with tall black windows
    const holes = [-2.6, -5.6, -8.6], X = -W / 2 + 0.1;
    k.box(C.wall, 0.2, 0.75, D, X, 0, -D / 2); k.box(C.wall, 0.2, H - 3.15, D, X, 3.15, -D / 2);
    [[0, -1.8], [-3.4, -4.8], [-6.4, -7.8], [-9.4, -D]].forEach(([p, q]) => k.box(C.wall, 0.2, 2.4, p - q, X, 0.75, (p + q) / 2));
    k.box(M.brickDark, 0.1, 0.75, D, X - 0.12, 0, -D / 2); k.box(M.brickDark, 0.1, H - 3.15, D, X - 0.12, 3.15, -D / 2);
    [[0, -1.8], [-3.4, -4.8], [-6.4, -7.8], [-9.4, -D]].forEach(([p, q]) => k.box(M.brickDark, 0.1, 2.4, p - q, X - 0.12, 0.75, (p + q) / 2));
    for (const z of holes) {
      for (const d of [-0.8, 0, 0.8]) k.box(C.frame, 0.16, 2.4, 0.07, X, 0.75, z + d);
      for (const y of [0.75, 1.9, 3.08]) k.box(C.frame, 0.16, 0.07, 1.6, X, y, z);
    }
    // Black beams, a duct and track lights
    for (let z = -0.8; z > -D; z -= 0.8) k.box(C.ceil, W, 0.26, 0.09, 0, H - 0.26, z);
    k.box(C.ceil, 0.22, 0.34, D, -4.6, H - 0.52, -D / 2); k.box(C.ceil, 0.22, 0.34, D, 3.9, H - 0.52, -D / 2);
    k.add(C.black, new T.CylinderGeometry(0.2, 0.2, D, 18), new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(3, H - 0.55, -D / 2));
    for (const x of [-3.4, 2.4, 4.8]) {
      k.box(C.black, 0.05, 0.05, D - 2, x, H - 0.42, -D / 2);
      for (let z = -2; z > -D + 1; z -= 1.7) { k.cyl(C.black, 0.05, 0.07, 0.17, x, H - 0.62, z, 10); k.add(M.bulb, new T.SphereGeometry(0.045, 8, 6), place(x, H - 0.63, z)); }
    }

    // Upper floor of the building
    k.box(M.brickDark, W, 5, 15.8, 0, H + 0.2, -7.9);
    k.box(M.trim, W + 0.2, 0.3, 0.6, 0, 9.1, 0.1); k.box(M.trim, W + 0.1, 0.16, 0.8, 0, 9.4, 0.1);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) {
      k.box(M.trim, 1.5, 2.6, 0.12, x, 5.5, 0.04); k.flat(x < 0 ? M.winB : M.winA, rect(1.15, 2.25), x, 5.68, 0.12);
      k.box(C.frame, 0.06, 2.2, 0.05, x, 5.7, 0.14); k.box(C.frame, 1.1, 0.06, 0.05, x, 6.8, 0.14);
    }

    // Shopfront: dark frames, big panes, door in the middle
    k.box(C.frame, W, 0.95, 0.3, 0, H - 0.75, 0);
    k.box(C.brass, W, 0.05, 0.34, 0, H - 0.78, 0);
    for (const x of [-5.85, -3.35, -0.85, 0.85, 3.35, 5.85]) k.box(C.frame, 0.2, H - 0.7, 0.24, x, 0, 0);
    for (const s of [-1, 1]) {
      k.box(C.frame, 5, 0.6, 0.24, s * 3.35, 0, 0);
      k.box(C.frame, 5, 0.09, 0.14, s * 3.35, 2.75, 0);
      for (const x of [2.1, 4.6]) k.flat(C.glass, rect(2.3, 2.85), s * x, 0.6, 0);
    }
    k.box(C.frame, 1.6, 0.1, 0.2, 0, 2.62, 0); k.flat(C.glass, rect(1.5, 0.7), 0, 2.72, 0);

    // Counter, machine, shelves of jars
    const cz = -11.3;
    k.box(C.counter, 7.4, 1.02, 0.8, -0.9, 0, cz); k.box(C.top, 7.7, 0.07, 1, -0.9, 1.02, cz);
    k.box(C.steel, 1.35, 0.5, 0.6, -2.9, 1.18, cz); k.box(C.black, 1.4, 0.1, 0.66, -2.9, 1.09, cz); k.box(C.black, 1.4, 0.07, 0.64, -2.9, 1.68, cz);
    for (const x of [-3.25, -2.55]) { k.cyl(C.black, 0.06, 0.06, 0.12, x, 1.32, cz + 0.36); k.box(C.leather, 0.04, 0.04, 0.24, x, 1.34, cz + 0.5); }
    for (let i = 0; i < 9; i++) k.cyl(C.white, 0.055, 0.042, 0.09, -3.45 + (i % 5) * 0.24, 1.75 + (i > 4 ? 0.09 : 0), cz, 12);
    k.cyl(C.black, 0.12, 0.15, 0.32, -1.75, 1.09, cz, 14); k.cyl(C.glass, 0.15, 0.09, 0.26, -1.75, 1.41, cz, 14);
    k.box(C.black, 0.36, 0.26, 0.05, 1.2, 1.12, cz + 0.05, -0.3);
    for (let i = 0; i < 5; i++) k.add(i % 2 ? C.donut : C.icing, new T.TorusGeometry(0.075, 0.042, 9, 18), new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(-0.5 + i * 0.22, 1.15, cz + 0.1));
    k.box(C.tray, 1.25, 0.03, 0.34, -0.05, 1.09, cz + 0.1);
    // Bookcase with mugs, caps and bags; a globe on top and a zebra print above
    k.at(place(4.15, 0, -13.75), () => {
      k.box(C.shelf, 2.9, 2.1, 0.05, 0, 0, -0.16);
      for (const x of [-1.45, 0, 1.45]) k.box(C.shelf, 0.06, 2.1, 0.36, x, 0, 0);
      for (const y of [0, 0.72, 1.18, 1.62, 2.08]) k.box(C.shelf, 2.96, 0.05, 0.38, 0, y, 0);
      for (const x of [-0.73, 0.73]) k.box(C.shelf, 1.34, 0.66, 0.04, x, 0.05, 0.16);
      for (const y of [0.77, 1.23, 1.67]) for (let i = 0; i < 9; i++) {
        const x = -1.25 + i * 0.31; if (Math.abs(x) < 0.1 || r() < 0.25) continue;
        r() < 0.5 ? k.cyl(r() < 0.5 ? C.white : C.sea, 0.055, 0.048, 0.13, x, y, 0.02, 14) : k.box(r() < 0.5 ? C.paper : C.orange, 0.15, 0.22, 0.1, x, y, 0);
      }
      k.cyl(C.black, 0.12, 0.15, 0.05, 0.75, 2.13, 0, 18); k.add(C.sea, new T.SphereGeometry(0.29, 26, 18), place(0.75, 2.48, 0));
      for (const [a, b, q] of [[0.3, 0.3, 0.15], [-0.5, 0, 0.13], [0.1, -0.5, 0.11], [0.9, 0.2, 0.12]]) k.add(C.land, new T.SphereGeometry(q, 10, 8), new T.Matrix4().makeScale(1, 1, 0.35).premultiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(-b, a, 0, "YXZ")).multiply(new T.Matrix4().makeTranslation(0, 0, 0.265))).premultiply(place(0.75, 2.48, 0)));
      k.box(C.doorWood, 1.2, 0.95, 0.04, -0.65, 2.55, -0.17);
    });
    k.box(C.frame, 4.9, 2.2, 0.06, -0.9, 1.56, -13.95);
    for (let x = -4.5; x < 2.8; x += 0.12) k.box(C.counter, 0.07, 0.95, 0.04, x, 0.04, cz + 0.42);

    // Tables and chairs
    const table = (x, z, R) => {
      k.cyl(C.table, R, R, 0.045, x, 0.715, z, 56); k.cyl(C.frame, R - 0.04, R - 0.09, 0.03, x, 0.685, z, 40);
      k.cyl(C.black, 0.045, 0.045, 0.7, x, 0.02, z); k.cyl(C.black, 0.3, 0.34, 0.03, x, 0, z, 28);
    };
    const soft = (w, h, d, x, y, z, rx = 0) => { // rounded leather pad
      const q = new T.Shape(), a = w / 2, b = h / 2, c = Math.min(a, b) * 0.7;
      q.moveTo(-a + c, -b); q.lineTo(a - c, -b); q.quadraticCurveTo(a, -b, a, -b + c); q.lineTo(a, b - c); q.quadraticCurveTo(a, b, a - c, b); q.lineTo(-a + c, b); q.quadraticCurveTo(-a, b, -a, b - c); q.lineTo(-a, -b + c); q.quadraticCurveTo(-a, -b, -a + c, -b);
      k.add(C.leather, new T.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 }), new T.Matrix4().makeRotationX(rx).setPosition(x, y, z));
    };
    const chair = (x, z, ry, tall = 0) => k.at(place(x, 0, z, ry), () => {
      soft(0.42, 0.4, 0.045, 0, 0.44 + tall, 0, -Math.PI / 2);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(C.black, 0.024, 0.45 + tall, 0.024, a * 0.17, 0, b * 0.16);
      if (tall) for (const b of [-0.16, 0.16]) k.box(C.black, 0.34, 0.02, 0.02, 0, 0.25, b);
      for (const a of [-0.17, 0.17]) k.box(C.black, 0.022, 0.4, 0.022, a, 0.44 + tall, -0.2, -0.12);
      soft(0.42, 0.2, 0.03, 0, 0.78 + tall, -0.24, -0.12);
    });
    const { x: tx, z: tz } = TABLE;
    table(tx, tz, 0.78); chair(tx + 0.2, tz - 1.2, 0.1); chair(tx + 1.15, tz - 0.3, -1.4);
    for (const [x, z] of [[-3.9, -7.6], [-1.5, -8.3], [4.4, -8.2], [1.9, -8.6], [-4.3, -4.6]]) {
      table(x, z, 0.46);
      chair(x + 0.8, z + 0.1, -Math.PI / 2 + 0.2); chair(x - 0.8, z, Math.PI / 2 - 0.15);
      k.cyl(r() < 0.5 ? C.cup : C.white, 0.045, 0.036, 0.085, x + 0.12, 0.76, z + 0.1, 16);
    }
    // Tan sofa
    k.at(place(-1.9, 0, -5.6, Math.PI - 0.1), () => {
      for (const x of [-0.45, 0.45]) { soft(0.86, 0.62, 0.15, x, 0.32, 0, -Math.PI / 2); soft(0.86, 0.5, 0.13, x, 0.7, -0.4, -0.2); }
      for (const x of [-0.95, 0.95]) { k.box(C.shelf, 0.06, 0.05, 0.75, x, 0.58, 0); for (const z of [-0.33, 0.33]) k.box(C.shelf, 0.05, 0.6, 0.05, x, 0, z); }
      k.box(C.shelf, 1.9, 0.06, 0.06, 0, 0.25, 0.3); k.box(C.shelf, 1.9, 0.06, 0.06, 0, 0.25, -0.33);
    });
    // Window bar with stools and orange lamps
    k.box(C.top, 4.3, 0.06, 0.55, -3.45, 1.04, -0.55); for (const x of [-5.4, -3.45, -1.5]) k.box(C.black, 0.05, 1.04, 0.05, x, 0, -0.72);
    for (const x of [-4.9, -3.5, -2.1]) {
      chair(x, -1.2, 0, 0.27); k.cyl(C.black, 0.006, 0.006, H - 2.42, x, 2.42, -0.6, 6);
      k.cyl(C.orange, 0.06, 0.06, 0.13, x, 2.3, -0.6, 18); k.cyl(C.orange, 0.17, 0.18, 0.05, x, 2.25, -0.6, 26); k.add(M.bulb, new T.SphereGeometry(0.05, 10, 8), place(x, 2.23, -0.6));
    }
    // Framed things on the green walls
    for (const [z, y, w, h, m] of [[-2.2, 1.9, 0.5, 0.65, C.paper], [-3, 2.05, 0.4, 0.4, C.doorWood], [-6.3, 1.8, 0.75, 0.55, C.paper], [-7.4, 1.95, 0.42, 0.56, C.sea], [-10, 1.85, 0.6, 0.8, C.paper]]) { k.box(C.black, 0.04, h + 0.08, w + 0.08, W / 2 - 0.22, y - 0.04, z); k.box(m, 0.045, h, w, W / 2 - 0.225, y, z); }

    // On the table: laptop, mug, tray with a donut
    k.at(place(tx - 0.03, 0.762, tz - 0.17, 0.06), () => {
      k.box(C.alu, 0.46, 0.014, 0.31, 0, 0, 0); k.box(C.black, 0.4, 0.002, 0.14, 0, 0.0142, -0.05); k.box(C.steel, 0.14, 0.001, 0.09, 0, 0.0145, 0.09);
      k.at(new T.Matrix4().makeRotationX(-0.24).setPosition(0, 0.012, -0.155), () => { k.box(C.alu, 0.46, 0.3, 0.008, 0, 0, -0.005); k.box(C.black, 0.452, 0.292, 0.002, 0, 0.004, 0.0); });
    });
    k.at(place(tx + 0.42, 0.762, tz - 0.1, 0), () => {
      k.cyl(C.cup, 0.052, 0.038, 0.095, 0, 0, 0, 28); k.add(C.cup, new T.TorusGeometry(0.03, 0.007, 8, 18), place(0.062, 0.05, 0));
      k.cyl(C.coffee, 0.047, 0.047, 0.002, 0, 0.094, 0, 28);
      for (let i = 0; i < 4; i++) k.add(C.white, new T.TorusGeometry(0.009 + i * 0.008, 0.0024, 6, 20, Math.PI), new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.0965, 0.012 - i * 0.003));
    });
    k.at(place(tx - 0.45, 0.762, tz + 0.1, 0.35), () => {
      k.box(C.tray, 0.25, 0.018, 0.25); for (const s of [-1, 1]) { k.box(C.tray, 0.25, 0.012, 0.015, 0, 0.018, s * 0.117); k.box(C.tray, 0.015, 0.012, 0.25, s * 0.117, 0.018, 0); }
      k.add(C.donut, new T.TorusGeometry(0.05, 0.03, 14, 32), new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.044, 0));
      k.add(C.icing, new T.TorusGeometry(0.05, 0.0305, 14, 32), new T.Matrix4().makeRotationX(-Math.PI / 2).multiply(new T.Matrix4().makeScale(1, 1, 0.8)).setPosition(0, 0.053, 0));
    });

    // Plants
    const plant = (x, z, s) => {
      k.cyl(C.clay, 0.2 * s, 0.14 * s, 0.36 * s, x, 0, z, 18);
      for (let i = 0; i < 17; i++) {
        const l = new T.Shape(), L = (0.5 + r() * 0.5) * s, w = 0.075 * s;
        l.moveTo(0, 0); l.quadraticCurveTo(w, L * 0.5, 0, L); l.quadraticCurveTo(-w, L * 0.5, 0, 0);
        k.add(C.leaf, new T.ShapeGeometry(l, 6), new T.Matrix4().makeRotationFromEuler(new T.Euler(0.25 + r() * 0.8, r() * 6.28, 0, "YXZ")).setPosition(x, 0.33 * s, z));
      }
    };
    plant(5.2, -1, 1.35); plant(-5.2, -1, 1.2); plant(5.2, -12.6, 1.5);

    // Glass globe lamps
    for (const [x, z] of [[tx + 0.5, tz - 0.9], [-4.7, -10.9], [2.5, -10.9]]) {
      k.cyl(C.brass, 0.008, 0.008, H - 2.55, x, 2.55, z, 6);
      for (const [a, b, c] of [[-0.13, 2.55, 0], [0.13, 2.6, 0.03], [0.01, 2.38, 0.06]]) k.add(M.bulb, new T.SphereGeometry(0.1, 18, 12), place(x + a, b, z + c));
    }
  });
  C.brass.side = T.DoubleSide;
  k.build(scene);

  const plane = (w, h, mat, x, y, z, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.x = rx; root.add(m); return m; };
  plane(4.7, 2.065, new T.MeshStandardMaterial({ map: menuBoard(), emissiveMap: menuBoard(), emissive: 0xffffff, emissiveIntensity: 0.28 }), -0.9, 2.66, -13.9);

  // Zebra print over the bookcase
  plane(1.08, 0.83, new T.MeshStandardMaterial({ roughness: 0.9, map: canvasTexture(520, 400, (x) => {
    x.fillStyle = "#e8d9b6"; x.fillRect(0, 0, 520, 400); x.fillStyle = "#efe7d6"; x.strokeStyle = "#2b2622";
    const body = new Path2D("M120 170 C150 140 300 145 345 150 L385 85 L402 62 L408 88 L450 122 L444 140 L408 132 C398 175 385 205 372 222 L380 335 L362 335 L346 240 C290 250 230 250 190 238 L176 335 L158 335 L156 232 C128 226 112 200 120 170Z");
    x.fill(body); x.save(); x.clip(body); x.lineWidth = 9;
    for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(118 + i * 18, 120); x.quadraticCurveTo(140 + i * 18, 190, 116 + i * 18, 262); x.stroke(); }
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(140, 262 + i * 14); x.lineTo(400, 258 + i * 14); x.stroke(); x.beginPath(); x.moveTo(340 + i * 9, 160 - i * 11); x.lineTo(420 + i * 5, 165 - i * 9); x.stroke(); }
    x.restore(); x.lineWidth = 3; x.stroke(body); x.fillStyle = "#8b7b53"; x.fillRect(90, 336, 340, 5);
  }) }), 3.5, 3.025, -13.885);

  // Round hanging sign, in this site's own lettering
  const round = new T.MeshStandardMaterial({ roughness: 0.6, map: canvasTexture(512, 512, (x) => {
    x.fillStyle = "#111214"; x.fillRect(0, 0, 512, 512); x.textBaseline = "middle";
    text(x, "HEARTBREAK", 256, 212, "700 44px 'Hanken Grotesk', Arial, sans-serif", "#f0e8da", "center"); text(x, "COFFEE", 256, 292, "700 78px 'Hanken Grotesk', Arial, sans-serif", "#f0e8da", "center");
  }) });
  for (const [z, ry] of [[-6.96, 0], [-7.04, Math.PI]]) { const m = new T.Mesh(new T.CircleGeometry(0.58, 48), round); m.position.set(-4.1, 2.95, z + 1); m.rotation.y = ry; root.add(m); }
  const rim = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.075, 48), C.black); rim.rotation.x = Math.PI / 2; rim.position.set(-4.1, 2.95, -6); root.add(rim);

  const signTex = canvasTexture(1536, 160, (x) => {
    x.fillStyle = "#15171a"; x.fillRect(0, 0, 1536, 160); x.textBaseline = "middle";
    text(x, "HEARTBREAK COFFEE", 768, 84, "700 92px 'Hanken Grotesk', Arial, sans-serif", "#eec27a", "center");
  });
  plane(7.2, 0.75, new T.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.5 }), 0, 3.86, 0.17);

  // Laptop screen
  const lap = new T.Group(); lap.position.set(TABLE.x - 0.03, 0.774, TABLE.z - 0.325); lap.rotation.set(-0.24, 0.06, 0, "YXZ"); root.add(lap);
  const scr = new T.Mesh(new T.PlaneGeometry(0.436, 0.2725), new T.MeshBasicMaterial({ map: screen, toneMapped: false })); scr.position.set(0, 0.15, 0.0035); lap.add(scr);


  // Door, hinged on its left edge
  const door = new T.Group(); door.position.set(-0.74, 0, 0); root.add(door);
  const part = (w, h, d, x, y, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, 0); door.add(q); };
  part(0.13, 2.6, 0.07, 0.065, 1.3, C.doorWood); part(0.13, 2.6, 0.07, 1.415, 1.3, C.doorWood); part(1.22, 0.14, 0.07, 0.74, 2.53, C.doorWood); part(1.22, 0.34, 0.07, 0.74, 0.17, C.doorWood);
  part(1.22, 2.2, 0.02, 0.74, 1.4, C.glass); part(0.035, 0.5, 0.16, 1.3, 1.2, C.brass);

  // Steam over the mug
  const steamTex = canvasTexture(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const steam = [...Array(7)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); root.add(s); return s; });

  const lights = [[3.9, 2.5, -3.2, 11], [-2.6, 2.9, -5, 19], [0.4, 3, -9.6, 26]].map(([x, y, z, i]) => {
    const l = new T.PointLight(0xffdcb8, i, 12, 1.8); l.position.set(x, y, z);
    l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.normalBias = 0.02; l.shadow.radius = 5; l.shadow.camera.near = 0.15; root.add(l); return l;
  });

  root.traverse((o) => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; });
  return {
    door, lights,
    tick(t) {
      steam.forEach((s, i) => {
        const p = (t * 0.17 + i / 7) % 1;
        s.position.set(TABLE.x + 0.42 + Math.sin(p * 5 + i) * 0.012, 0.87 + p * 0.2, TABLE.z - 0.1);
        s.scale.setScalar(0.03 + p * 0.07); s.material.opacity = Math.sin(p * Math.PI) * 0.2;
      });
    },
  };
}
