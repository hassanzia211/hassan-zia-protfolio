import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const groundOutline = [
  [-23, -13], [-19, -17], [-3, -18], [7, -17], [18, -18], [23, -14],
  [25, -7], [24, 3], [25, 12], [19, 16], [9, 17], [1, 15.7],
  [-9, 16.6], [-17, 15], [-23, 10], [-24, 1],
];
const trackPoints = [
  [-14, 7], [-17, 1], [-17.7, -6], [-13, -11.5], [-5, -12.2], [3, -11.8],
  [11, -12.5], [18.3, -10.3], [20.1, -3.5], [19, 3.6], [19, 9.4],
  [14, 12], [6, 11.8], [0, 9.5], [-7.5, 10.6],
];
const stations = {
  work: { sign: [-8.5, 6.8, -7.3], access: [-8.5, -10.3] },
  about: { sign: [12.6, 6.3, -5.8], access: [17, -7.3] },
  contact: { sign: [10.7, 5.5, 7.5], access: [11.6, 11.9] },
};

const colors = new Map();
function material(color, emissive = false) {
  const key = color + emissive;
  if (!colors.has(key)) {
    colors.set(key, new THREE.MeshStandardMaterial({
      color,
      roughness: 0.84,
      flatShading: true,
      ...(emissive && { emissive: color, emissiveIntensity: 0.8 }),
    }));
  }
  return colors.get(key);
}

function place(parent, geometry, color, x, y, z, emissive = false) {
  const mesh = new THREE.Mesh(geometry, material(color, emissive));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, color, x, y, z, w, h, d, emissive = false) {
  return place(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, emissive);
}

function cylinder(parent, color, x, y, z, top, bottom, height, sides = 12, emissive = false) {
  return place(parent, new THREE.CylinderGeometry(top, bottom, height, sides), color, x, y, z, emissive);
}

function seedRandom(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function polygonContains(x, z, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i];
    const [c, d] = points[j];
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

function outlineShape(outline) {
  return new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
}

function slab(parent, outline, y, depth, surface, edges) {
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outlineShape(outline), { depth, bevelEnabled: false }),
    [material(surface), material(edges)],
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y - depth;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function curve(points, closed = false) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed);
}

function ribbon(parent, path, width, y, color, closed = false) {
  const segments = Math.ceil(path.getLength() * 2);
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const point = path.getPointAt(i / segments);
    const tangent = path.getTangentAt(i / segments);
    const nx = tangent.z * width / 2;
    const nz = -tangent.x * width / 2;
    vertices.push(point.x + nx, y, point.z + nz, point.x - nx, y, point.z - nz);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  if (closed) vertices.splice(-6, 6, ...vertices.slice(0, 6));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = place(parent, geometry, color, 0, 0, 0);
  mesh.castShadow = false;
}

function road(parent, path, closed = false) {
  ribbon(parent, path, 4.95, 0.012, '#2e2347', closed);
  ribbon(parent, path, 4.65, 0.018, '#8a6ab1', closed);
  ribbon(parent, path, 4.48, 0.027, '#392e52', closed);
  const count = Math.floor(path.getLength() / 2.3);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const p = path.getPointAt(u);
    const t = path.getTangentAt(u);
    const stripe = box(parent, '#af97c8', p.x, 0.04, p.z, 0.10, 0.008, 0.88);
    stripe.rotation.y = Math.atan2(t.x, t.z);
    stripe.castShadow = false;
  }
}

function rock(parent, x, z, height, width, color, twist) {
  const boulder = place(parent, new THREE.DodecahedronGeometry(1), color, x, height * 0.42, z);
  boulder.scale.set(width, height * 0.61, width * 0.8);
  boulder.rotation.set(twist * 0.16, twist, twist * 0.1);
}

function pylon(parent, x, z, height = 0.76) {
  box(parent, '#241a38', x, height / 2, z, 0.22, height, 0.22);
  box(parent, '#f9a37c', x, height + 0.04, z, 0.26, 0.12, 0.26, true);
}

function rail(parent, x1, z1, x2, z2) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const piece = box(parent, '#9c7fc0', (x1 + x2) / 2, 0.35, (z1 + z2) / 2, length, 0.12, 0.13);
  piece.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    box(parent, '#5d4780', THREE.MathUtils.lerp(x1, x2, t), 0.2, THREE.MathUtils.lerp(z1, z2, t), 0.12, 0.4, 0.12);
  }
}

function signTexture(title, color, background) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = color;
  ctx.font = 'bold 57px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function wallSign(parent, title, x, y, z, width, color, background) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width / 4),
    new THREE.MeshBasicMaterial({ map: signTexture(title, color, background) }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
}

function workshop(parent) {
  const x = -8.5;
  const z = -5.8;
  box(parent, '#514166', x, 0.14, z + 0.6, 9.6, 0.28, 7.7);
  box(parent, '#a98fd2', x, 1.85, z, 7.8, 3.6, 5.1);
  box(parent, '#624b86', x, 3.81, z, 8.08, 0.42, 5.35);
  box(parent, '#9a7bc4', x, 4.1, z, 8.2, 0.19, 5.45);
  box(parent, '#564375', x, 3.05, z + 2.59, 7.81, 0.76, 0.19);
  box(parent, '#221b35', x - 0.72, 1.23, z + 2.6, 4.6, 2.35, 0.12);
  box(parent, '#483858', x - 0.72, 1.22, z + 2.67, 4.16, 2.11, 0.10);
  for (let i = 0; i < 8; i++) {
    box(parent, '#6c538a', x - 0.72, 0.39 + i * 0.238, z + 2.73, 4.14, 0.035, 0.035);
  }
  box(parent, '#ffab79', x - 0.72, 2.48, z + 2.69, 4.6, 0.12, 0.13, true);
  box(parent, '#292041', x + 2.55, 1.67, z + 2.64, 1.18, 0.87, 0.1);
  for (const offset of [-0.25, 0.25]) {
    box(parent, '#ffd0a5', x + 2.55 + offset, 1.67, z + 2.70, 0.41, 0.59, 0.035, true);
  }
  wallSign(parent, 'HANGAR', x - 0.75, 3.06, z + 2.7, 2.5, '#f7ddff', '#493659');

  const solar = box(parent, '#36234d', x - 1.35, 4.45, z - 0.25, 3.8, 0.10, 2.45);
  solar.rotation.x = -0.16;
  for (let i = -2; i <= 2; i++) {
    const rib = box(parent, '#8959b0', x - 1.35 + i * 0.65, 4.51, z - 0.25, 0.025, 0.025, 2.32);
    rib.rotation.x = -0.16;
  }
  cylinder(parent, '#695285', x + 2.65, 4.42, z - 1.2, 0.36, 0.36, 0.55, 8);
  cylinder(parent, '#ffc299', x + 2.65, 4.74, z - 1.2, 0.37, 0.37, 0.095, 8, true);

  for (const [dx, dz, size] of [[-4.35, 1.75, 0.94], [-4.65, 0.35, 0.68], [4.3, 0.2, 0.75]]) {
    box(parent, '#c387a0', x + dx, size / 2 + 0.1, z + dz, size, size, size);
    box(parent, '#e4acba', x + dx, size * 0.72 + 0.1, z + dz + size / 2 + 0.011, size * 0.72, 0.07, 0.02);
  }
  for (const pos of [-4.05, 4.05]) pylon(parent, x + pos, z + 3.92);
}

function observatory(parent, animated) {
  const x = 12.5;
  const z = -5.1;
  cylinder(parent, '#47365e', x, 0.14, z, 4.3, 4.45, 0.28, 12);
  cylinder(parent, '#8f73b3', x, 1.31, z, 2.93, 3.19, 2.38, 10);
  cylinder(parent, '#462f62', x, 2.53, z, 3.02, 3.02, 0.36, 10);
  cylinder(parent, '#bb9ad9', x, 2.83, z, 2.72, 2.83, 0.24, 10);
  const dome = place(parent, new THREE.SphereGeometry(2.61, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#a589d3', x, 2.92, z);
  dome.scale.y = 0.81;
  box(parent, '#39264e', x, 1.02, z + 3.03, 1.3, 1.73, 0.29);
  box(parent, '#ffac87', x, 1.87, z + 3.20, 1.34, 0.12, 0.08, true);
  for (let i = 0; i < 4; i++) {
    box(parent, '#7d649e', x, 0.19 - i * 0.04, z + 3.36 + i * 0.26, 1.9, 0.18, 0.27);
  }

  const pivot = new THREE.Group();
  pivot.position.set(x, 4.55, z);
  parent.add(pivot);
  const scope = new THREE.Group();
  scope.rotation.x = Math.PI / 4;
  pivot.add(scope);
  cylinder(scope, '#4a3668', 0, 0.85, 0, 0.54, 0.43, 1.68, 10);
  cylinder(scope, '#ba9add', 0, 1.73, 0, 0.71, 0.69, 0.34, 10);
  cylinder(scope, '#ffd0ab', 0, 1.91, 0, 0.52, 0.52, 0.06, 10, true);
  animated.observatory = pivot;

  for (const dx of [-3.3, 3.3]) pylon(parent, x + dx, z + 1.9, 0.67);
  box(parent, '#684e91', x - 3.65, 0.46, z - 1.9, 0.78, 0.75, 0.68);
  box(parent, '#eabbf7', x - 3.65, 0.86, z - 1.9, 0.8, 0.09, 0.70);
}

function transmitter(parent, animated) {
  const x = 10.6;
  const z = 6.75;
  cylinder(parent, '#4e3b68', x, 0.11, z, 3.15, 3.35, 0.22, 10);
  cylinder(parent, '#ae8fc6', x, 0.30, z, 1.74, 1.96, 0.29, 8);
  cylinder(parent, '#715583', x, 1.15, z, 0.58, 0.8, 1.46, 8);
  box(parent, '#b58ac8', x + 1.68, 0.55, z + 1.35, 0.82, 0.89, 0.72);
  box(parent, '#513863', x + 1.68, 0.62, z + 1.73, 0.62, 0.43, 0.06);
  box(parent, '#ffb293', x + 1.68, 0.69, z + 1.78, 0.33, 0.075, 0.03, true);

  const antenna = new THREE.Group();
  antenna.position.set(x, 1.91, z);
  antenna.rotation.x = 0.51;
  parent.add(antenna);
  const dish = place(antenna, new THREE.CylinderGeometry(2.16, 0.55, 1.04, 12, 1, true), '#cf9ddd', 0, 0.42, 0);
  dish.material = dish.material.clone();
  dish.material.side = THREE.DoubleSide;
  const rim = place(antenna, new THREE.TorusGeometry(2.16, 0.07, 5, 12), '#eee0ff', 0, 0.94, 0);
  rim.rotation.x = -Math.PI / 2;
  cylinder(antenna, '#ae74ae', 0, 0.89, 0, 0.085, 0.14, 1.80, 7);
  animated.beacon = place(antenna, new THREE.IcosahedronGeometry(0.24), '#ff9c76', 0, 1.86, 0, true);
  for (const angle of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) {
    const start = new THREE.Vector3(Math.cos(angle) * 1.99, 0.90, Math.sin(angle) * 1.99);
    const end = new THREE.Vector3(0, 1.69, 0);
    const direction = end.clone().sub(start);
    const midpoint = start.clone().lerp(end, 0.5);
    const brace = cylinder(antenna, '#81618f', midpoint.x, midpoint.y, midpoint.z, 0.052, 0.052, direction.length(), 6);
    brace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  }

  for (const [dx, dz] of [[-2.5, 0], [2.75, -0.65], [-1.5, 2.08]]) pylon(parent, x + dx, z + dz, 0.6);
}

function buildRover(parent) {
  const rover = new THREE.Group();
  parent.add(rover);
  const chassis = new THREE.Group();
  rover.add(chassis);
  box(chassis, '#292034', 0, 0.56, 0, 1.76, 0.33, 2.7);
  box(chassis, '#ef764e', 0, 0.91, 0.01, 1.84, 0.51, 2.58);
  box(chassis, '#ffab73', 0, 1.18, 0.77, 1.70, 0.16, 0.94);
  box(chassis, '#b55352', 0, 1.14, -0.89, 1.71, 0.12, 0.63);
  box(chassis, '#2e2748', 0, 1.43, -0.20, 1.55, 0.60, 1.18);
  box(chassis, '#9bb0d7', 0, 1.47, 0.394, 1.37, 0.37, 0.025);
  box(chassis, '#ffc38b', 0, 1.77, -0.23, 1.66, 0.13, 1.29);
  for (const x of [-0.79, 0.79]) {
    box(chassis, '#7779a8', x, 1.45, -0.23, 0.04, 0.33, 0.91);
    box(chassis, '#382c50', x * 1.015, 1.44, -0.28, 0.05, 0.42, 0.10);
    box(chassis, '#ffdfb0', x * 0.91, 0.98, 1.314, 0.35, 0.18, 0.045, true);
    box(chassis, '#ff6f6f', x * 0.93, 0.96, -1.31, 0.25, 0.12, 0.046, true);
  }
  box(chassis, '#352a49', 0, 0.75, 1.32, 1.95, 0.16, 0.16);
  box(chassis, '#423451', 0, 0.70, -1.32, 1.88, 0.15, 0.15);
  box(chassis, '#392949', 0, 0.96, 1.317, 0.43, 0.19, 0.03);
  const wheels = [];
  for (const x of [-0.97, 0.97]) {
    for (const z of [-0.86, 0.87]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.44, z);
      chassis.add(pivot);
      const wheel = cylinder(pivot, '#221b30', 0, 0, 0, 0.43, 0.43, 0.32, 12);
      wheel.rotation.z = Math.PI / 2;
      const rim = cylinder(pivot, '#635270', Math.sign(x) * 0.17, 0, 0, 0.25, 0.25, 0.07, 8);
      rim.rotation.z = Math.PI / 2;
      const hub = cylinder(pivot, '#ffd1a2', Math.sign(x) * 0.22, 0, 0, 0.09, 0.09, 0.07, 5);
      hub.rotation.z = Math.PI / 2;
      wheels.push(pivot);
    }
  }
  return { rover, chassis, wheels };
}

function buildTerrain(parent, animated) {
  const random = seedRandom(214);
  const bedrock = groundOutline.map(([x, z], i) => [x * (0.89 + i % 3 * 0.025), z * 0.91]);
  const strata = groundOutline.map(([x, z], i) => [x * 0.976 + Math.cos(i) * 0.48, z * 0.969]);
  slab(parent, bedrock, -2.07, 2.35, '#493157', '#352643');
  slab(parent, strata, -1.23, 1.15, '#624871', '#6a4d78');
  slab(parent, groundOutline, 0, 1.41, '#765e97', '#544169');

  const patches = [
    [[-23, 2], [-20, 4], [-20, 9], [-17, 13], [-9, 15.5], [-17, 14.6], [-22.3, 9.7]],
    [[1.2, -16.8], [8, -15.5], [12.2, -16.3], [18, -17.65], [22.75, -13.8], [20, -12.5], [15, -14], [9, -14.4]],
    [[20, 13.8], [23.8, 11.5], [22.5, 8.2], [24.3, 5.2], [24.6, 11.85], [19, 15.8], [15.9, 16]],
    [[-11.5, 13.1], [-5.7, 12.62], [0.3, 12.2], [4.7, 14.4], [0.7, 15.48], [-5.3, 15.81]],
    [[-14.3, -2.5], [-12.9, -0.8], [-8.1, -0.9], [-7, 2.5], [-10.4, 5.2], [-13.48, 3.13]],
  ];
  patches.forEach((shape, i) => {
    const mesh = place(parent, new THREE.ShapeGeometry(outlineShape(shape)), i % 2 ? '#7d649b' : '#695588', 0, 0.005, 0);
    mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = false;
  });

  const loop = curve(trackPoints, true);
  const shortcut = curve([[-15.1, 5.2], [-10.1, 4.5], [-5.5, 2.2], [-1, -0.05], [4, -0.05], [9, 0.8], [14.4, 0.8], [19.55, -0.65]]);
  road(parent, loop, true);
  road(parent, shortcut);
  const lanes = [...loop.getSpacedPoints(100), ...shortcut.getSpacedPoints(35)];
  const landmarks = [[-8.5, -5.8, 5.2], [12.5, -5.1, 4.35], [10.6, 6.75, 3.4], [1.2, -5.1, 3.35], [-3.2, 6, 2.4]];
  const reserved = (x, z) => lanes.some(p => Math.hypot(x - p.x, z - p.z) < 2.65) ||
    landmarks.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);

  const obstacles = [[-8.5, -5.8, 4.35], [12.5, -5.1, 3.25], [10.6, 6.75, 2.75], [1.2, -5.1, 2.7], [-3.2, 6, 1.5]];
  const outcrops = [
    [-19.8, -9.7, 3.1, 1.6], [-16.4, -14.5, 3.6, 1.5], [-19.5, 9.6, 2.5, 1.4],
    [-11.6, 13.5, 1.9, 1.3], [-6.4, 14.4, 1.3, 1.15], [22.4, 8.2, 2.2, 0.91],
    [21.7, 11.7, 3.6, 1.6], [22.7, -6.6, 2.3, 0.91], [19.2, -14.4, 2.2, 1.33],
    [4.6, -15.1, 2.6, 1.23], [-15.6, 1.6, 1.0, 0.65], [16, 14.7, 0.9, 0.8],
  ];
  for (const [x, z, h, w] of outcrops) {
    rock(parent, x, z, h, w, '#625182', random() * 6);
    rock(parent, x + w * 0.66, z - 0.3, h * 0.72, w * 0.67, '#8872a0', random() * 6);
    rock(parent, x - w * 0.43, z + 0.65, h * 0.43, w * 0.54, '#9b80b2', random() * 6);
    obstacles.push([x, z, w * 0.83]);
  }

  for (let i = 0; i < 510; i++) {
    const x = (random() - 0.5) * 49;
    const z = (random() - 0.5) * 35.5;
    if (!polygonContains(x, z, groundOutline) || reserved(x, z)) continue;
    const size = 0.055 + random() ** 3 * 0.49;
    rock(parent, x, z, size * 1.16, size, i % 2 ? '#9d80b1' : '#57436d', random() * 6);
  }
  for (let i = 0; i < 28; i++) {
    const p = loop.getPointAt(i / 28);
    const t = loop.getTangentAt(i / 28);
    const x = p.x + t.z * 2.77;
    const z = p.z - t.x * 2.77;
    if (polygonContains(x, z, groundOutline)) pylon(parent, x, z, i % 3 === 0 ? 0.65 : 0.34);
  }
  rail(parent, -20.9, 9.7, -16.6, 13.5);
  rail(parent, 19.5, 14.5, 23.15, 11.5);
  rail(parent, 23.15, 11.5, 22.35, 5);
  rail(parent, -2.8, 14.7, 2.9, 14.9);
  rail(parent, 23.03, -5.2, 22.11, -10.3);

  workshop(parent);
  observatory(parent, animated);
  transmitter(parent, animated);

  const x = 1.2;
  const z = -5.1;
  cylinder(parent, '#4c365f', x, 0.16, z, 3.08, 3.18, 0.32, 12);
  cylinder(parent, '#916eae', x, 0.42, z, 2.70, 2.83, 0.27, 12);
  cylinder(parent, '#563f70', x, 0.58, z, 2.12, 2.23, 0.18, 10);
  const ring = place(parent, new THREE.TorusGeometry(1.81, 0.044, 5, 32), '#d09ce8', x, 0.69, z, true);
  ring.rotation.x = -Math.PI / 2;
  animated.core = place(parent, new THREE.OctahedronGeometry(1.25), '#e894bd', x, 2.25, z, true);
  animated.core.scale.y = 1.55;
  for (let i = 0; i < 5; i++) {
    const theta = i * Math.PI * 2 / 5;
    pylon(parent, x + 2.3 * Math.cos(theta), z + 2.3 * Math.sin(theta), 1.05);
  }
  const landing = cylinder(parent, '#5d4977', -3.2, 0.06, 6, 2.18, 2.25, 0.12, 12);
  landing.castShadow = false;
  for (let i = 0; i < 8; i++) {
    const theta = i * Math.PI / 4;
    const marker = box(parent, i % 2 ? '#977dac' : '#d295a7', -3.2 + 1.8 * Math.cos(theta), 0.14, 6 + 1.8 * Math.sin(theta), 0.15, 0.035, 0.33);
    marker.rotation.y = -theta;
  }
  box(parent, '#ab83bf', -3.4, 0.40, 5.93, 1.12, 0.61, 0.87);
  box(parent, '#d399cb', -2.7, 0.29, 6.49, 0.63, 0.43, 0.59);
  box(parent, '#4c375e', -3.4, 0.55, 6.376, 1.13, 0.07, 0.03);
  return obstacles;
}

function batchTerrain(terrain, skipped) {
  const batches = new Map();
  for (const mesh of [...terrain.children]) {
    if (!mesh.isMesh || skipped.includes(mesh) || Array.isArray(mesh.material) || mesh.material.map) continue;
    const key = [mesh.material.id, mesh.castShadow, mesh.receiveShadow].join('/');
    if (!batches.has(key)) batches.set(key, { mesh, geometries: [] });
    mesh.updateMatrix();
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrix);
    geometry.deleteAttribute('uv');
    batches.get(key).geometries.push(geometry);
    mesh.geometry.dispose();
    terrain.remove(mesh);
  }
  for (const { mesh, geometries } of batches.values()) {
    const merged = new THREE.Mesh(mergeGeometries(geometries), mesh.material);
    merged.castShadow = mesh.castShadow;
    merged.receiveShadow = mesh.receiveShadow;
    terrain.add(merged);
    geometries.forEach(geometry => geometry.dispose());
  }
}

export function createWorld(container, { getKeys, isDriving, onApproach, onMotion, onLabels }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const terrain = new THREE.Group();
  const animated = {};
  scene.add(terrain);
  const obstacles = buildTerrain(terrain, animated);
  batchTerrain(terrain, [animated.core]);

  scene.add(new THREE.HemisphereLight('#ead8ff', '#503462', 2.15));
  const key = new THREE.DirectionalLight('#ffdac6', 2.45);
  key.position.set(-20, 30, 18);
  key.castShadow = true;
  key.shadow.camera.left = -34;
  key.shadow.camera.right = 34;
  key.shadow.camera.top = 30;
  key.shadow.camera.bottom = -30;
  key.shadow.camera.far = 78;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.00012;
  key.shadow.intensity = 0.78;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#aa8aff', 0.48);
  rim.position.set(16, 6, -18);
  scene.add(rim);

  const { rover, chassis, wheels } = buildRover(scene);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 180);
  const view = new THREE.Vector3(36, 43, 58).normalize();
  const right = new THREE.Vector3(view.z, 0, -view.x).normalize();
  const up = view.clone().cross(right);
  const aim = new THREE.Vector3();
  const target = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const frame = { width: 0, height: 0, mobile: false, center: 0 };
  let speed = 0;
  let heading = 1;
  let previous = 0;
  let elapsed = 0;
  let currentStation;
  let dirty = true;

  function reset() {
    speed = 0;
    heading = 1.17;
    rover.position.set(-6.1, 0.045, 10.63);
    rover.rotation.y = heading;
    chassis.rotation.set(0, 0, 0);
    dirty = true;
  }

  function resize() {
    frame.width = container.clientWidth;
    frame.height = container.clientHeight;
    frame.mobile = frame.width <= 670;
    renderer.setSize(frame.width, frame.height, false);
    dirty = true;
  }
  new ResizeObserver(resize).observe(container);
  resize();
  reset();

  function updateCamera(dt) {
    const driving = isDriving();
    const aspect = frame.width / Math.max(frame.height, 1);
    const span = frame.mobile ? (driving ? 48 : 62) : Math.max(driving ? 60 : 77, aspect * (driving ? 39 : 47));
    const vertical = span / aspect;
    const ease = reducedMotion.matches || frame.center === 0 ? 1 : 1 - Math.exp(-5.1 * dt);
    frame.center = THREE.MathUtils.lerp(frame.center, span, ease);
    camera.left = -frame.center / 2;
    camera.right = frame.center / 2;
    camera.top = frame.center / aspect / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    if (frame.mobile) {
      target.copy(up).multiplyScalar(vertical * (driving ? 0 : 0.182));
    } else {
      target.copy(right).multiplyScalar(driving ? 0 : -span * 0.12);
      target.addScaledVector(up, driving ? 0.1 : vertical * 0.025);
    }
    if (driving) target.addScaledVector(rover.position, frame.mobile ? 0.33 : 0.21);
    aim.lerp(target, dirty ? 1 : ease);
    camera.position.copy(aim).addScaledVector(view, 86);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  }

  function updateRover(dt) {
    const keys = getKeys();
    const accelerate = keys.has('w') || keys.has('ArrowUp');
    const reverse = keys.has('s') || keys.has('ArrowDown');
    const left = keys.has('a') || keys.has('ArrowLeft');
    const steerRight = keys.has('d') || keys.has('ArrowRight');
    const throttle = Number(accelerate) - Number(reverse);
    const steering = Number(left) - Number(steerRight);
    speed = throttle ? THREE.MathUtils.clamp(speed + throttle * dt * 10, -7, 12) : speed * Math.exp(-dt * 2.6);
    if (Math.abs(speed) < 0.04) speed = 0;
    if (steering) heading += steering * dt * (speed < 0 ? -1 : 1) * (0.85 + Math.min(Math.abs(speed) * 0.16, 1.15));
    const x = rover.position.x + Math.sin(heading) * speed * dt;
    const z = rover.position.z + Math.cos(heading) * speed * dt;
    if (polygonContains(x * 1.075, z * 1.08, groundOutline) &&
      !obstacles.some(([a, b, radius]) => Math.hypot(x - a, z - b) < radius + 0.77)) {
      rover.position.x = x;
      rover.position.z = z;
    } else {
      speed *= -0.14;
    }
    rover.rotation.y = heading;
    chassis.rotation.z = THREE.MathUtils.lerp(chassis.rotation.z, -steering * Math.min(Math.abs(speed) / 94, 0.085), Math.min(1, dt * 10));
    for (const wheel of wheels) wheel.rotation.x += speed * dt / 0.43;
    onMotion(Math.abs(speed));
  }

  function render(time) {
    const dt = previous ? Math.min((time - previous) / 1000, 0.051) : 1 / 60;
    previous = time;
    elapsed += dt;
    if (isDriving()) updateRover(dt);
    else speed = 0;
    updateCamera(dt);
    if (!reducedMotion.matches) {
      animated.core.position.y = 2.22 + 0.22 * Math.sin(elapsed * 1.5);
      animated.core.rotation.y = elapsed * 0.58;
      animated.observatory.rotation.y = 1.05 + Math.sin(elapsed * 0.45) * 0.68;
      animated.beacon.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.19);
    }
    const labels = {};
    let closest;
    for (const [id, { sign, access }] of Object.entries(stations)) {
      projected.set(...sign).project(camera);
      labels[id] = [(projected.x + 1) * frame.width / 2, (1 - projected.y) * frame.height / 2];
      if (isDriving() && Math.hypot(rover.position.x - access[0], rover.position.z - access[1]) < 3.45) closest = id;
    }
    if (closest !== currentStation) {
      currentStation = closest;
      onApproach(closest);
    }
    onLabels(labels);
    renderer.render(scene, camera);
    dirty = false;
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
  return { reset };
}
