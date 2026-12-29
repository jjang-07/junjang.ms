// Loads the models made in Blender. Each is a small binary file with the shape, and one image of soft shadows.
// The scripts that make both files are in blender/.
import * as T from "three";
import { weather } from "./surfaces.js";

// The file is gzipped. Some web hosts unzip it on the way, so check before unzipping.
async function unzip(buf) {
  const b = new Uint8Array(buf, 0, 2);
  return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : buf;
}

export async function loadModel(name, small) {
  const base = new URL("../assets/models/", import.meta.url);
  const [buf, shade] = await Promise.all([
    fetch(new URL(`${name}.bin`, base)).then((r) => { if (!r.ok) throw new Error(`${name}.bin: ${r.status}`); return r.arrayBuffer(); }).then(unzip),
    new T.TextureLoader().loadAsync(new URL(`${name}-shade${small ? "-small" : ""}.webp`, base).href),
  ]);
  const size = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
  let at = 4 + size;
  const take = (Type, count) => { const a = new Type(buf, at, count); at += a.byteLength; return a; };
  const position = take(Uint16Array, head.n * 4), uv = take(Uint16Array, head.n * 2), normal = take(Int8Array, head.n * 4), index = take(Uint32Array, head.i);
  shade.anisotropy = 8; shade.channel = 1;
  return { ...head, position, uv, normal, index, shade };
}

// Image position in meters, straight from where each point sits, so bricks keep their real size.
function meters({ n, position, normal, size, lo }) {
  const out = new Float32Array(n * 2), k = size / 65535;
  for (let i = 0; i < n; i++) {
    const j = i * 4, X = position[j] * k + lo[0], Y = position[j + 1] * k + lo[1], Z = position[j + 2] * k + lo[2];
    const nx = Math.abs(normal[j]), ny = Math.abs(normal[j + 1]), nz = Math.abs(normal[j + 2]);
    out[i * 2] = nx > nz && nx >= ny ? Z : X; out[i * 2 + 1] = ny > nx && ny > nz ? Z : Y;
  }
  return out;
}

const PATTERNED = new Set(["brick", "brickDark", "wire", "bars"]), CLEAR = new Set(["wire", "bars", "glassroof"]);

export function addModel(scene, M, model) {
  const spaced = (a) => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a, 4), 3, 0, true);
  const position = spaced(model.position), normal = spaced(model.normal), shade = new T.BufferAttribute(model.uv, 2, true);
  const pattern = model.groups.some(([name, , count]) => count && PATTERNED.has(name)) ? new T.BufferAttribute(meters(model), 2) : shade;
  for (const [name, start, count] of model.groups) {
    if (!count) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", position); g.setAttribute("normal", normal); g.setAttribute("uv", pattern); g.setAttribute("uv1", shade);
    g.setIndex(new T.BufferAttribute(model.index.subarray(start, start + count), 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.3, 0.5), 1);
    let mat = M[name];
    if (!name.startsWith("win") && !CLEAR.has(name)) { // same paint as the rest of town, plus the baked shadows
      const map = PATTERNED.has(name) ? mat.map : null;
      mat = mat.clone(); mat.map = map; mat.aoMap = model.shade;
      weather(mat, { vary: 0.1, ...M[name].userData.weather, shade: true });
    }
    const mesh = new T.Mesh(g, mat);
    mesh.scale.setScalar(model.size); mesh.position.set(...model.lo);
    mesh.castShadow = !CLEAR.has(name); mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
