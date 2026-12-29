// Loads the courthouse made in Blender: a small binary file with the shape, and one image of soft shadows.
// The scripts that make both files are in blender/.
import * as T from "three";
import { weather } from "./surfaces.js";

// The file is gzipped. Some web hosts unzip it on the way, so check before unzipping.
async function unzip(buf) {
  const b = new Uint8Array(buf, 0, 2);
  return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : buf;
}

export async function loadCourthouse(small) {
  const base = new URL("../assets/models/", import.meta.url);
  const [buf, shade] = await Promise.all([
    fetch(new URL("courthouse.bin", base)).then((r) => { if (!r.ok) throw new Error(`courthouse.bin: ${r.status}`); return r.arrayBuffer(); }).then(unzip),
    new T.TextureLoader().loadAsync(new URL(small ? "courthouse-shade-small.webp" : "courthouse-shade.webp", base).href),
  ]);
  const size = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
  let at = 4 + size;
  const take = (Type, count) => { const a = new Type(buf, at, count); at += a.byteLength; return a; };
  const position = take(Uint16Array, head.n * 4), uv = take(Uint16Array, head.n * 2), normal = take(Int8Array, head.n * 4), index = take(Uint32Array, head.i);
  shade.anisotropy = 8;
  return { ...head, position, uv, normal, index, shade };
}

export function addCourthouse(scene, M, model) {
  const spaced = (a) => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a, 4), 3, 0, true);
  const position = spaced(model.position), normal = spaced(model.normal), uv = new T.BufferAttribute(model.uv, 2, true);
  for (const [name, start, count] of model.groups) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", position); g.setAttribute("normal", normal); g.setAttribute("uv", uv);
    g.setIndex(new T.BufferAttribute(model.index.subarray(start, start + count), 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.3, 0.3), 1);
    let mat = M[name];
    if (!name.startsWith("win")) { // same paint as the rest of town, plus the baked shadows
      mat = mat.clone(); mat.map = null; mat.aoMap = model.shade;
      weather(mat, { vary: 0.1, ...M[name].userData.weather, shade: true });
    }
    const mesh = new T.Mesh(g, mat);
    mesh.scale.setScalar(model.size); mesh.position.set(...model.lo);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
