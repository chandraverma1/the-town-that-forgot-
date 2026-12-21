
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const game = document.getElementById('game');

function showTitle() {
  game.innerHTML = `
    <div class="title-screen">
      <p class="eyebrow">A PLACE THAT SHOULD NOT EXIST</p>
      <h1>THE TOWN THAT FORGOT</h1>
      <p>Some towns keep secrets. This one has forgotten them.</p>
      <button id="start-button">NEW GAME</button>
    </div>
  `;
  document.getElementById('start-button').onclick = showBeginning;
}

function showBeginning() {
  game.innerHTML = `
    <div class="title-screen">
      <p class="eyebrow">11:47 PM · COUNTY ROAD 9</p>
      <h1>THE BEGINNING</h1>
      <p>You arrive in a town that does not appear on most maps.</p>
      <p>Your phone has lost its signal.</p>
      <button id="continue-button">CONTINUE</button>
    </div>
  `;
  document.getElementById('continue-button').onclick = showTown;
}

function showTown() {
  game.innerHTML = '';
  Object.assign(game.style, {
    padding: '0', display: 'block', width: '100%', height: '100vh',
    overflow: 'hidden', position: 'relative'
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.FogExp2(0x171d29, 0.0035);

  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 260);
  camera.position.set(0, 1.7, 5);
  camera.rotation.order = 'YXZ';

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  game.appendChild(renderer.domElement);

  const ambient = new THREE.HemisphereLight(0x758096, 0x211d20, 0.8);
  scene.add(ambient);
  const moon = new THREE.DirectionalLight(0x8a9ab8, 0.75);
  moon.position.set(-35, 65, 25);
  scene.add(moon);

  // Shared materials
  const mat = (color, roughness = 1, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const groundMat = mat(0x34343a);
  const asphaltMat = mat(0x24262d);
  const asphaltPatchMat = mat(0x303038);
  const curbMat = mat(0x77716a);
  const concreteMat = mat(0x514e4b);
  const brickA = mat(0x66504a);
  const brickB = mat(0x71645a);
  const plaster = mat(0x81776a);
  const fadedGreen = mat(0x586258);
  const fadedBlue = mat(0x53616a);
  const darkRoof = mat(0x292a30);
  const trimMat = mat(0x302d2d);
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x18232b, roughness: 0.28, metalness: 0.15, emissive: 0x101b20, emissiveIntensity: 0.35 });
  const warmGlass = new THREE.MeshStandardMaterial({ color: 0x9a7045, roughness: 0.3, emissive: 0x8a4e20, emissiveIntensity: 0.8 });
  const redNeon = new THREE.MeshStandardMaterial({ color: 0x9d2927, emissive: 0x9d1714, emissiveIntensity: 2.0 });
  const paleNeon = new THREE.MeshStandardMaterial({ color: 0xc4b18b, emissive: 0xb99b67, emissiveIntensity: 1.4 });
  const black = mat(0x111318);
  const rustyMetal = mat(0x514038, 0.85, 0.35);
  const leafMat = mat(0x26352e);
  const leafMat2 = mat(0x394438);

  function addMesh(geometry, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(x, y, z, w, h, d, material, parent = scene) {
    return addMesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  }

  function cylinder(x, y, z, rTop, rBottom, h, material, parent = scene, sides = 8) {
    return addMesh(new THREE.CylinderGeometry(rTop, rBottom, h, sides), material, x, y, z, parent);
  }

  // Ground and connected streets
  box(0, -0.35, -35, 230, 0.7, 250, groundMat);
  box(0, -0.015, -40, 13, 0.12, 190, asphaltMat);
  box(0, -0.015, -34, 180, 0.12, 13, asphaltMat);
  box(-43, -0.015, -78, 11, 0.12, 90, asphaltMat);
  box(43, -0.015, -78, 11, 0.12, 90, asphaltMat);
  box(0, -0.015, -112, 13, 0.12, 58, asphaltMat);
  box(0, -0.015, 31, 13, 0.12, 45, asphaltMat);
  box(-77, -0.015, -34, 50, 0.12, 11, asphaltMat);
  box(77, -0.015, -34, 50, 0.12, 11, asphaltMat);

  // Sidewalks and curb edges
  box(-8.1, 0.12, -40, 2.0, 0.22, 190, concreteMat);
  box(8.1, 0.12, -40, 2.0, 0.22, 190, concreteMat);
  box(0, 0.12, -42.1, 180, 0.22, 1.8, concreteMat);
  box(0, 0.12, -25.9, 180, 0.22, 1.8, concreteMat);
  box(-43, 0.12, -84.1, 1.6, 0.22, 90, concreteMat);
  box(-43, 0.12, -71.9, 1.6, 0.22, 90, concreteMat);
  box(43, 0.12, -84.1, 1.6, 0.22, 90, concreteMat);
  box(43, 0.12, -71.9, 1.6, 0.22, 90, concreteMat);

  // Pavement cracks, repairs and lane markings
  for (let z = 45; z > -128; z -= 12) {
    box(0, 0.052, z, 0.13, 0.018, 4.3, mat(0x9c927c));
  }

  for (let z = 34; z > -118; z -= 23) {
    box(-5.8, 0.055, z, 0.22, 0.02, 7, asphaltPatchMat);
    box(5.5, 0.055, z - 9, 0.3, 0.02, 4.5, asphaltPatchMat);
  }

  for (let i = 0; i < windowCount; i++) {

  // Leave the centre of the diner frontage clear for its entrance.
  if (style === 'diner' && i === 1) continue;

  const wx = -width / 2 + spacing * (i + 0.65);

  box(wx, windowY, frontZ, winW, floors > 1 ? 1.55 : 1.75, 0.12, darkGlass, group);

  box(wx, windowY, frontZ + 0.075, winW + 0.16, 0.12, 0.12, trimMat, group);

  box(wx, windowY, frontZ + 0.075, 0.10, floors > 1 ? 1.7 : 1.9, 0.12, trimMat, group);

  if (i % 3 === 0) {
    box(wx, windowY, frontZ + 0.14, winW - 0.18, 0.035, 0.035, mat(0x766c5e), group);
  }
}

  // Town square
  box(21, 0.075, -34, 29, 0.22, 30, concreteMat);
  box(13.5, 0.2, -34, 0.35, 0.18, 30, curbMat);
  box(28.5, 0.2, -34, 0.35, 0.18, 30, curbMat);
  box(21, 0.2, -49, 29, 0.18, 0.35, curbMat);
  box(21, 0.2, -19, 29, 0.18, 0.35, curbMat);
  box(14.5, 0.2, -34, 4, 0.12, 2.8, concreteMat);

  // Fountain
  cylinder(21, 0.55, -34, 2.8, 3.1, 0.72, mat(0x77736b), scene, 12);
  cylinder(21, 0.91, -34, 2.45, 2.45, 0.08, mat(0x263b43, 0.25, 0.25), scene, 12);
  cylinder(21, 1.25, -34, 0.55, 0.8, 0.65, mat(0x77736b), scene, 8);
  cylinder(21, 1.62, -34, 1.15, 0.55, 0.18, mat(0x77736b), scene, 10);

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const stain = box(21 + Math.cos(a) * 2.15, 0.96, -34 + Math.sin(a) * 2.15, 0.08, 0.012, 0.42, mat(0x494b48));
    stain.rotation.y = -a;
  }

  // Benches
  function addBench(x, z, rot = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);

    box(0, 0.62, 0, 2.1, 0.12, 0.48, mat(0x493b30), g);
    box(0, 0.98, -0.19, 2.1, 0.62, 0.12, mat(0x493b30), g);

    for (const sx of [-0.82, 0.82]) {
      box(sx, 0.32, 0, 0.12, 0.62, 0.42, rustyMetal, g);
    }
  }

  addBench(21, -45, 0);
  addBench(21, -23, Math.PI);
  addBench(11, -34, Math.PI / 2);

  // Sign textures
  function makeSignTexture(text, bg = '#292322', fg = '#e5cda4') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');

    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#a18a68';
    g.lineWidth = 7;
    g.strokeRect(7, 7, 498, 114);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 48px Georgia, serif';
    g.fillText(text, 256, 66, 470);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function addSign(parent, text, x, y, z, w, h, options = {}) {
    const texture = makeSignTexture(text, options.bg, options.fg);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      emissive: options.emissive ? 0x542016 : 0x000000,
      emissiveIntensity: options.emissive ? 1.1 : 0.0
    });

    return addMesh(new THREE.PlaneGeometry(w, h), material, x, y, z, parent);
  }

  // Storefront builder
  function makeStore({
    x, z, width, depth, height, wall, roof = darkRoof,
    name, floors = 1, awning = false, neon = false,
    doorOffset = 0, facing = 0, style = 'shop'
  }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = facing;
    scene.add(group);

    if (style === 'diner') {
  // Back wall
  box(0, height / 2, -depth / 2, width, height, 0.3, wall, group);

  // Side walls
  box(-width / 2, height / 2, 0, 0.3, height, depth, wall, group);
  box(width / 2, height / 2, 0, 0.3, height, depth, wall, group);

  // Front wall, leaving a doorway in the middle
  box(-4.25, height / 2, depth / 2, 6.5, height, 0.3, wall, group);
  box(4.25, height / 2, depth / 2, 6.5, height, 0.3, wall, group);
  box(0, height - 0.5, depth / 2, 2, 1, 0.3, wall, group);
} else {
  box(0, height / 2, 0, width, height, depth, wall, group);
}
    box(0, 0.22, depth / 2 + 0.035, width + 0.35, 0.34, 0.16, trimMat, group);
    box(0, height + 0.12, 0, width + 0.65, 0.28, depth + 0.55, roof, group);
    box(0, height + 0.29, 0, width + 0.2, 0.08, depth + 0.1, mat(0x454044), group);

    const frontZ = depth / 2 + 0.095;
    const windowY = floors > 1 ? 2.25 : Math.min(2.15, height * 0.48);
    const winW = style === 'diner' ? 3.2 : 1.45;
    const windowCount = Math.max(2, Math.floor(width / (winW + 0.9)));
    const spacing = width / (windowCount + 0.35);

    for (let i = 0; i < windowCount; i++) {
      const wx = -width / 2 + spacing * (i + 0.65);

      box(wx, windowY, frontZ, winW, floors > 1 ? 1.55 : 1.75, 0.12, darkGlass, group);
      box(wx, windowY, frontZ + 0.075, winW + 0.16, 0.12, 0.12, trimMat, group);
      box(wx, windowY, frontZ + 0.075, 0.10, floors > 1 ? 1.7 : 1.9, 0.12, trimMat, group);

      if (i % 3 === 0) {
        box(wx, windowY, frontZ + 0.14, winW - 0.18, 0.035, 0.035, mat(0x766c5e), group);
      }
    }

    // Door and handle
if (style !== 'diner') {
  box(doorOffset, 1.25, frontZ + 0.12, 1.15, 2.5, 0.18, mat(0x342a25), group);
  box(doorOffset, 1.32, frontZ + 0.225, 0.82, 2.05, 0.035, style === 'diner' ? warmGlass : mat(0x4b4138), group);
  cylinder(doorOffset + 0.31, 1.25, frontZ + 0.28, 0.045, 0.045, 0.06, paleNeon, group, 6).rotation.x = Math.PI / 2;
}
    if (floors > 1) {
      for (let i = 0; i < 4; i++) {
        const wx = -width / 2 + (i + 0.7) * width / 4.2;
        box(wx, height - 1.35, frontZ, 1.35, 1.25, 0.12, darkGlass, group);
        box(wx, height - 1.35, frontZ + 0.08, 0.08, 1.35, 0.12, trimMat, group);
      }
    }

    if (name) {
      box(0, height - 0.25, frontZ + 0.15, Math.min(width * 0.78, 8.5), 1.0, 0.22, trimMat, group);

      addSign(
        group, name, 0, height - 0.25, frontZ + 0.28,
        Math.min(width * 0.75, 8.1), 0.78,
        {
          bg: neon ? '#341b1b' : '#292522',
          fg: neon ? '#f1c5a0' : '#d2c0a0',
          emissive: neon
        }
      );
    }

    if (awning) {
      box(0, 3.35, frontZ + 0.82, width * 0.86, 0.22, 1.55, mat(0x8d7560), group);

      for (let i = 0; i < 9; i++) {
        const sx = -width * 0.4 + i * width * 0.1;
        box(sx, 3.22, frontZ + 0.82, 0.08, 0.12, 1.52, mat(i % 2 ? 0xb8a58b : 0x694b43), group);
      }
    }

    // Wall lamps and drainpipes
    for (const sx of [-width / 2 + 0.35, width / 2 - 0.35]) {
      box(sx, 3.2, frontZ + 0.28, 0.12, 0.5, 0.12, rustyMetal, group);

      const lamp = new THREE.PointLight(0xc18a56, 2.0, 8);
      lamp.position.set(x + sx, 3.25, z + frontZ + 0.5);
      scene.add(lamp);

      box(sx, height / 2, -depth / 2 - 0.06, 0.12, height, 0.12, rustyMetal, group);
    }

    // Air-conditioning unit
    box(width / 2 + 0.28, 2.4, -0.5, 0.48, 0.72, 1.0, mat(0x555653), group);
    box(width / 2 + 0.54, 2.4, -0.5, 0.035, 0.48, 0.65, black, group);

    return group;
  }

  // Town storefronts
  const diner = makeStore({
  x: -20,
  z: -31,
  width: 15,
  depth: 11,
  height: 5.5,
  wall: brickA,
  name: 'THE OLD TOWN DINER',
  awning: true,
  neon: true,
  style: 'diner',
  doorOffset: 0
});
  // =====================================================
// THE OLD TOWN DINER — INTERIOR
// =====================================================

// Interior materials
const dinerFloor = mat(0x625b50);
const dinerTile = mat(0xaaa08a);
const dinerRed = mat(0x702d29);
const dinerLeather = mat(0x4b2926);
const dinerWood = mat(0x49352a);
const dinerChrome = mat(0x858787, 0.28, 0.75);
const dinerCounter = mat(0x393735);
const dinerCream = mat(0xc5b99e);
const dinerPaper = mat(0xb9aa8b);
const dinerDark = mat(0x191a1b);

// Floor
box(0, 0.12, 0, 14.3, 0.18, 10.3, dinerFloor, diner);

// Floor tiles
for (let x = -6.5; x <= 6.5; x += 1.3) {
  for (let z = -4.5; z <= 4.5; z += 1.3) {
    box(x, 0.218, z, 1.22, 0.012, 1.22, dinerTile, diner);
  }
}

// Tile grout and worn patches
for (let x = -6.5; x <= 6.5; x += 1.3) {
  box(x, 0.228, 0, 0.025, 0.008, 9.8, dinerDark, diner);
}

for (let z = -4.5; z <= 4.5; z += 1.3) {
  box(0, 0.228, z, 13.8, 0.008, 0.025, dinerDark, diner);
}

// Ceiling beams
for (let x = -6; x <= 6; x += 3) {
  box(x, 5.25, 0, 0.18, 0.22, 10.5, dinerWood, diner);
}

// Rear kitchen partition
box(0, 2.5, -3.9, 12.8, 4.8, 0.18, dinerWood, diner);

// Kitchen pass-through
box(0, 3.35, -3.78, 5.8, 1.35, 0.15, dinerDark, diner);
box(0, 2.65, -3.65, 6.2, 0.14, 0.55, dinerChrome, diner);

// Kitchen shelves
for (let y of [3.8, 4.45]) {
  box(-4.2, y, -4.7, 2.4, 0.12, 0.55, dinerWood, diner);
  box(4.2, y, -4.7, 2.4, 0.12, 0.55, dinerWood, diner);
}

// Plates on shelves
for (let i = 0; i < 4; i++) {
  cylinder(-5 + i * 0.5, 3.95, -4.55, 0.22, 0.22, 0.045, dinerCream, diner, 12);
  cylinder(3.5 + i * 0.5, 3.95, -4.55, 0.22, 0.22, 0.045, dinerCream, diner, 12);
}

// Kitchen cabinets
box(-4.5, 1.15, -4.85, 2.8, 1.8, 1.0, dinerCounter, diner);
box(4.5, 1.15, -4.85, 2.8, 1.8, 1.0, dinerCounter, diner);

// Cabinet doors
for (const x of [-5.2, -4.0, 4.0, 5.2]) {
  box(x, 1.1, -4.31, 0.9, 1.25, 0.035, dinerWood, diner);
  box(x + 0.28, 1.1, -4.26, 0.055, 0.18, 0.05, dinerChrome, diner);
}

// Kitchen stove
box(-2.0, 1.0, -4.8, 1.6, 1.5, 1.1, dinerChrome, diner);

for (const x of [-2.45, -1.55]) {
  for (const z of [-5.1, -4.5]) {
    cylinder(x, 1.8, z, 0.22, 0.22, 0.08, dinerDark, diner, 12);
  }
}

// Refrigerator
box(6.0, 1.65, -4.7, 1.0, 3.0, 1.1, mat(0x747a79, 0.4, 0.4), diner);
box(5.55, 1.6, -4.1, 0.06, 1.1, 0.06, dinerChrome, diner);

// Kitchen sink
box(2.0, 1.5, -4.7, 1.6, 0.12, 1.0, dinerChrome, diner);
box(2.0, 1.42, -4.7, 0.9, 0.035, 0.55, dinerDark, diner);

// Serving counter
box(0, 1.1, -2.55, 8.8, 1.75, 1.0, dinerWood, diner);
box(0, 2.05, -2.55, 9.0, 0.18, 1.15, dinerChrome, diner);
box(0, 2.17, -2.55, 8.8, 0.08, 1.0, dinerCounter, diner);

// Counter front panels
for (let x = -3.5; x <= 3.5; x += 1.4) {
  box(x, 1.1, -2.02, 1.1, 1.25, 0.035, dinerWood, diner);
}

// Counter stools
for (let x = -3.2; x <= 3.2; x += 1.6) {
  cylinder(x, 0.85, -1.35, 0.42, 0.42, 0.16, dinerRed, diner, 12);
  cylinder(x, 0.45, -1.35, 0.07, 0.07, 0.8, dinerChrome, diner, 8);
  cylinder(x, 0.12, -1.35, 0.32, 0.32, 0.08, dinerChrome, diner, 12);
}

// Coffee machine
box(-3.2, 2.65, -2.5, 0.85, 0.8, 0.65, dinerChrome, diner);
box(-3.2, 3.1, -2.5, 0.55, 0.12, 0.45, dinerDark, diner);
box(-3.2, 2.35, -2.1, 0.65, 0.08, 0.15, dinerDark, diner);

// Coffee cups
for (const x of [-2.0, -1.3, 1.8]) {
  cylinder(x, 2.32, -2.4, 0.15, 0.12, 0.24, dinerCream, diner, 10);
}

// Cash register
box(3.0, 2.48, -2.5, 0.75, 0.45, 0.55, dinerDark, diner);
box(3.0, 2.76, -2.5, 0.48, 0.08, 0.28, mat(0x273c3c), diner);

// Booth builder
function addDinerBooth(x, z, rotation = 0) {
  const booth = new THREE.Group();
  booth.position.set(x, 0, z);
  booth.rotation.y = rotation;
  diner.add(booth);

  // Seat base
  box(0, 0.48, 0, 2.7, 0.5, 1.0, dinerWood, booth);

  // Upholstered seat
  box(0, 0.78, 0, 2.55, 0.2, 0.88, dinerRed, booth);

  // Backrest
  box(0, 1.5, -0.4, 2.7, 1.45, 0.22, dinerLeather, booth);

  // Backrest stitching
  for (let x = -0.8; x <= 0.8; x += 0.8) {
    box(x, 1.5, -0.275, 0.025, 1.05, 0.015, dinerRed, booth);
  }

  // Metal legs
  for (const sx of [-1.1, 1.1]) {
    cylinder(sx, 0.25, 0, 0.045, 0.045, 0.5, dinerChrome, booth, 8);
  }
}

// Tables
function addDinerTable(x, z, rotation = 0) {
  const table = new THREE.Group();
  table.position.set(x, 0, z);
  table.rotation.y = rotation;
  diner.add(table);

  box(0, 1.45, 0, 2.3, 0.12, 1.25, dinerChrome, table);
  box(0, 1.53, 0, 2.15, 0.055, 1.1, dinerCream, table);

  cylinder(0, 0.78, 0, 0.12, 0.18, 1.3, dinerChrome, table, 10);
  cylinder(0, 0.12, 0, 0.5, 0.5, 0.12, dinerChrome, table, 12);

  // Napkin holder
  box(0.55, 1.65, 0, 0.28, 0.18, 0.22, dinerDark, table);
  box(0.55, 1.76, 0, 0.08, 0.12, 0.04, dinerPaper, table);

  // Salt and pepper
  cylinder(-0.5, 1.68, 0, 0.08, 0.08, 0.22, dinerCream, table, 8);
  cylinder(-0.25, 1.68, 0, 0.08, 0.08, 0.22, dinerDark, table, 8);
}

// Booths and tables
addDinerBooth(-4.8, 1.0, 0);
addDinerBooth(4.8, 1.0, 0);
addDinerBooth(-4.8, -1.2, 0);
addDinerBooth(4.8, -1.2, 0);

addDinerTable(-4.8, 2.25);
addDinerTable(4.8, 2.25);
addDinerTable(-4.8, -0.05);
addDinerTable(4.8, -0.05);

// Wall decorations
addSign(diner, 'TODAY: MEATLOAF & COFFEE', 0, 4.55, 5.38, 5.8, 0.55, {
  bg: '#34251f',
  fg: '#e0c99c'
});

addSign(diner, 'PLEASE WAIT TO BE SEATED', -5.0, 3.7, -5.36, 3.4, 0.55);
addSign(diner, 'CLOSED AFTER MIDNIGHT', 5.0, 3.7, -5.36, 3.4, 0.55);

// Wall clock
cylinder(-6.2, 4.2, 0, 0.48, 0.48, 0.12, dinerCream, diner, 16);
box(-6.2, 4.2, 0.08, 0.035, 0.3, 0.025, dinerDark, diner);
box(-6.08, 4.25, 0.08, 0.25, 0.035, 0.025, dinerDark, diner);

// Framed photographs
for (let i = 0; i < 3; i++) {
  box(-5.8 + i * 1.8, 3.25, 5.36, 1.15, 0.85, 0.08, dinerWood, diner);
  box(-5.8 + i * 1.8, 3.25, 5.31, 0.95, 0.65, 0.025, mat(0x777064), diner);
}

// Old menu board
box(5.7, 4.4, -5.35, 2.4, 1.3, 0.12, dinerDark, diner);

for (let i = 0; i < 4; i++) {
  box(5.7, 4.78 - i * 0.24, -5.27, 1.65, 0.025, 0.02, dinerPaper, diner);
}

// Abandoned food on a table
cylinder(-4.8, 1.69, 2.25, 0.42, 0.42, 0.06, dinerCream, diner, 16);
cylinder(-4.8, 1.74, 2.25, 0.25, 0.25, 0.035, mat(0x76543a), diner, 12);

// Fork and knife
box(-5.3, 1.79, 2.25, 0.04, 0.025, 0.45, dinerChrome, diner);
box(-5.65, 1.79, 2.25, 0.035, 0.025, 0.45, dinerChrome, diner);

// Fallen chair
const fallenChair = new THREE.Group();
fallenChair.position.set(2.6, 0.25, 2.2);
fallenChair.rotation.set(0.7, 0.4, 1.2);
diner.add(fallenChair);

box(0, 0.35, 0, 0.85, 0.12, 0.85, dinerWood, fallenChair);
box(0, 0.85, -0.35, 0.85, 0.9, 0.12, dinerRed, fallenChair);

for (const x of [-0.32, 0.32]) {
  for (const z of [-0.32, 0.32]) {
    box(x, 0, z, 0.08, 0.75, 0.08, dinerWood, fallenChair);
  }
}

// Paperwork on counter
for (let i = 0; i < 3; i++) {
  const paper = box(-1.0 + i * 0.45, 2.17, -2.45, 0.42, 0.018, 0.55, dinerPaper, diner);
  paper.rotation.y = i * 0.12;
}

// Wall-mounted fluorescent lights
for (const x of [-4.5, 0, 4.5]) {
  box(x, 4.95, 0, 1.6, 0.09, 0.3, dinerChrome, diner);

  const light = new THREE.PointLight(0xffd7a0, 2.2, 12);
  light.position.set(x, 4.5, 0);
  diner.add(light);
}

// Warm light above counter
const counterLight = new THREE.PointLight(0xffa65c, 3.0, 10);
counterLight.position.set(0, 4.0, -2.5);
diner.add(counterLight);

// Dim kitchen light
const kitchenLight = new THREE.PointLight(0xc5d3cf, 1.4, 8);
kitchenLight.position.set(0, 3.8, -4.5);
diner.add(kitchenLight);

// Hanging lamps
for (const x of [-4.5, 0, 4.5]) {
  cylinder(x, 4.75, 2.7, 0.05, 0.05, 0.5, dinerChrome, diner, 8);
  cylinder(x, 4.45, 2.7, 0.48, 0.22, 0.28, dinerRed, diner, 12);

  const lamp = new THREE.PointLight(0xffb96f, 1.4, 7);
  lamp.position.set(x, 4.2, 2.7);
  diner.add(lamp);
}

// A mysterious note near the register
box(2.2, 2.2, -2.0, 0.65, 0.025, 0.85, dinerPaper, diner);

// Dark stain on the floor
const stain = new THREE.Mesh(
  new THREE.CircleGeometry(0.75, 12),
  new THREE.MeshStandardMaterial({
    color: 0x29201e,
    transparent: true,
    opacity: 0.75
  })
);
stain.rotation.x = -Math.PI / 2;
stain.position.set(2.6, 0.235, 2.2);
diner.add(stain);

// A narrow corridor sign
addSign(diner, 'EMPLOYEES ONLY', 0, 4.4, -5.32, 2.7, 0.5, {
  bg: '#282522',
  fg: '#c5b99e'
});

// Kitchen doorway
box(0, 1.4, -3.72, 1.5, 2.8, 0.08, dinerDark, diner);
box(0, 1.4, -3.65, 1.25, 2.6, 0.035, mat(0x382c26), diner);

// Door handle
cylinder(0.45, 1.35, -3.58, 0.045, 0.045, 0.08, dinerChrome, diner, 8);

// Atmospheric details: stains and scraps
for (let i = 0; i < 8; i++) {
  const scrap = box(
    -5.5 + Math.random() * 11,
    0.24,
    -3.0 + Math.random() * 6,
    0.25 + Math.random() * 0.3,
    0.012,
    0.18 + Math.random() * 0.2,
    dinerPaper,
    diner
  );

  scrap.rotation.y = Math.random() * Math.PI;
}

// Interior sign above the entrance
addSign(diner, 'THANK YOU — COME AGAIN', 0, 4.7, 5.35, 4.5, 0.5, {
  bg: '#34251f',
  fg: '#e0c99c'
});
  
  makeStore({ x: 54, z: -31, width: 13, depth: 10, height: 7.5, wall: fadedGreen, name: 'TOWN HALL', floors: 2, doorOffset: 0 });
  makeStore({ x: -21, z: -58, width: 12, depth: 9, height: 5.2, wall: plaster, name: 'MERCANTILE', awning: true, doorOffset: -2 });
  makeStore({ x: 21, z: -59, width: 14, depth: 10, height: 6.2, wall: fadedBlue, name: 'HOLLOWAY PHARMACY', awning: true, doorOffset: 2 });
  makeStore({ x: -61, z: -34, width: 14, depth: 12, height: 7.2, wall: brickB, name: 'COUNTY RECORDS', floors: 2, facing: Math.PI / 2, doorOffset: 0 });
  makeStore({ x: 62, z: -63, width: 15, depth: 12, height: 6.5, wall: brickA, name: 'HARDWARE & FEED', awning: true, facing: -Math.PI / 2, doorOffset: 0 });

  // Church
  const church = new THREE.Group();
  church.position.set(-39, 0, -103);
  church.rotation.y = Math.PI / 2;
  scene.add(church);

  box(0, 3.4, 0, 17, 6.8, 22, mat(0x777064), church);
  box(0, 6.95, 0, 18, 0.35, 23, darkRoof, church);

  const roof1 = box(-4.4, 8.0, 0, 9.5, 0.28, 23.5, mat(0x34343a), church);
  roof1.rotation.z = -0.58;

  const roof2 = box(4.4, 8.0, 0, 9.5, 0.28, 23.5, mat(0x34343a), church);
  roof2.rotation.z = 0.58;

  box(0, 1.5, 11.12, 2.0, 3.0, 0.2, mat(0x332a26), church);
  box(0, 4.3, 11.25, 5.2, 2.2, 0.18, darkGlass, church);
  box(0, 4.3, 11.38, 0.14, 2.2, 0.12, paleNeon, church);
  box(0, 4.3, 11.38, 5.2, 0.14, 0.12, paleNeon, church);

  // Bell tower
  box(-5.8, 9.0, 8.0, 4.2, 11.0, 4.2, plaster, church);
  box(-5.8, 14.6, 8.0, 4.7, 0.35, 4.7, darkRoof, church);

  const steeple = addMesh(new THREE.ConeGeometry(2.7, 5.5, 4), darkRoof, -5.8, 17.5, 8.0, church);
  steeple.rotation.y = Math.PI / 4;

  box(-5.8, 9.5, 10.15, 1.5, 1.8, 0.12, darkGlass, church);
  box(-5.8, 9.5, 10.25, 0.12, 1.9, 0.1, trimMat, church);
  addSign(church, 'ST. LUKE', 0, 6.3, 11.35, 5.5, 0.8, { bg: '#35312c', fg: '#d8c9a9' });

  // Cemetery
  const graveMat = mat(0x77746e);

  for (let i = 0; i < 15; i++) {
    const gx = -50 + (i % 5) * 4.7;
    const gz = -119 + Math.floor(i / 5) * 5.2;

    const stone = box(gx, 0.65, gz, 1.15, 1.3 + (i % 3) * 0.25, 0.22, graveMat);
    stone.rotation.z = (i % 2 ? -0.08 : 0.06);

    box(gx, 0.18, gz, 1.8, 0.22, 0.8, mat(0x4a4946));
    box(gx, 1.05, gz + 0.13, 0.045, 0.48, 0.04, mat(0x4b4a46));
  }

  for (let x = -58; x <= -29; x += 2.2) {
    cylinder(x, 0.8, -126, 0.055, 0.055, 1.6, rustyMetal, scene, 6);
  }

  box(-43.5, 0.7, -126, 29, 0.12, 0.12, rustyMetal);

  // Motel
  const motel = new THREE.Group();
  motel.position.set(42, 0, 20);
  motel.rotation.y = Math.PI;
  scene.add(motel);

  box(0, 3.1, 0, 31, 6.2, 10, fadedBlue, motel);
  box(0, 6.35, 0, 32, 0.35, 11, darkRoof, motel);
  box(0, 3.2, 5.25, 31.5, 0.22, 1.0, trimMat, motel);

  for (let i = 0; i < 7; i++) {
    const px = -13 + i * 4.3;

    box(px, 2.8, 5.2, 2.55, 3.7, 0.16, mat(0x332c2b), motel);
    box(px, 4.0, 5.32, 2.1, 1.25, 0.08, darkGlass, motel);
    box(px, 1.15, 5.34, 2.1, 1.9, 0.08, mat(0x5a5148), motel);
    addSign(motel, String(101 + i), px, 5.1, 5.45, 1.0, 0.35, { bg: '#292725', fg: '#d8c5a4' });
  }

  box(0, 0.18, 9.5, 38, 0.35, 12, mat(0x424044));
  box(0, 3.0, 8.5, 34, 0.22, 0.22, rustyMetal);

  for (let x = -16; x <= 16; x += 8) {
    box(x, 1.55, 8.5, 0.18, 3.0, 0.18, rustyMetal);
  }

  addSign(motel, 'SLEEPY PINES MOTEL', 0, 5.3, 5.5, 10.5, 1.0, { bg: '#312321', fg: '#e3b96d', emissive: true });

  box(20, 4.0, 11, 0.18, 5.8, 0.18, rustyMetal);
  box(20, 6.1, 11, 3.4, 1.25, 0.25, redNeon);

  const vacTexture = makeSignTexture('NO VACANCY', '#351b19', '#e3a36c');
  addMesh(
    new THREE.PlaneGeometry(3.1, 0.8),
    new THREE.MeshStandardMaterial({ map: vacTexture, emissive: 0x702018, emissiveIntensity: 1.6 }),
    20, 6.1, 11.16
  );

  // Gas station
  makeStore({ x: 25, z: -111, width: 17, depth: 12, height: 5.2, wall: plaster, name: 'MILLER SERVICE', awning: false, neon: true, doorOffset: 5 });
  box(25, 5.7, -96, 24, 0.45, 17, mat(0x5a5148));

  for (const x of [14, 36]) {
    box(x, 3.0, -96, 0.35, 5.8, 0.35, rustyMetal);
  }

  function addPump(x, z) {
    box(x, 1.0, z, 1.05, 1.9, 0.9, mat(0x9a3028));
    box(x, 1.72, z + 0.48, 0.72, 0.45, 0.08, darkGlass);
    box(x, 2.15, z, 0.12, 0.12, 0.12, paleNeon);

    const hose = cylinder(x + 0.63, 0.95, z, 0.045, 0.045, 1.1, black, scene, 6);
    hose.rotation.z = Math.PI / 2;
  }

  addPump(18, -92);
  addPump(25, -92);
  addPump(32, -92);

  // Abandoned cars
  function addCar(x, z, color, rotation = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotation;
    scene.add(g);

    const bodyMat = mat(color, 0.62, 0.18);

    box(0, 0.78, 0, 4.4, 0.85, 2.0, bodyMat, g);
    box(-0.1, 1.42, -0.12, 2.55, 0.75, 1.68, mat(0x30363a), g);
    box(-0.1, 1.43, 0.76, 2.2, 0.56, 0.045, darkGlass, g);
    box(-0.1, 1.43, -0.98, 2.2, 0.56, 0.045, darkGlass, g);
    box(-2.22, 0.78, 0, 0.12, 0.32, 1.45, mat(0x8b3328), g);
    box(2.22, 0.78, 0, 0.12, 0.32, 1.45, paleNeon, g);

    for (const wx of [-1.45, 1.45]) {
      for (const wz of [-1.02, 1.02]) {
        const wheel = cylinder(wx, 0.48, wz, 0.43, 0.43, 0.22, black, g, 10);
        wheel.rotation.x = Math.PI / 2;

        const hub = cylinder(wx, 0.48, wz * 1.01, 0.19, 0.19, 0.24, mat(0x777674, 0.45, 0.6), g, 8);
        hub.rotation.x = Math.PI / 2;
      }
    }

    box(0, 0.25, 0, 4.0, 0.12, 1.7, black, g);
  }

  addCar(-11, 7, 0x4a4640, 0.08);
  addCar(11, -5, 0x343d43, Math.PI);
  addCar(-30, -49, 0x55463e, Math.PI / 2);
  addCar(48, -49, 0x42433c, -Math.PI / 2);
  addCar(3, -91, 0x3a3434, 0.04);

  // Street lamps
  function addStreetLamp(x, z, height = 6.2) {
    cylinder(x, height / 2, z, 0.075, 0.11, height, rustyMetal, scene, 7);

    box(x + 0.52, height - 0.25, z, 1.1, 0.10, 0.12, rustyMetal);
    box(x + 1.02, height - 0.42, z, 0.55, 0.18, 0.5, mat(0x34302b));

    const bulb = new THREE.PointLight(0xd7a46d, 2.4, 17, 2);
    bulb.position.set(x + 1.0, height - 0.7, z);
    scene.add(bulb);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd49a })
    );

    glow.position.copy(bulb.position);
    scene.add(glow);
  }

  for (const z of [25, 2, -20, -48, -76, -103]) {
    addStreetLamp(-8.9, z);
    addStreetLamp(8.9, z - 10);
  }

  addStreetLamp(-59, -45);
  addStreetLamp(59, -78);
  addStreetLamp(32, 8);

  // Telephone poles and overhead wires
  function addWire(points) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(p => new THREE.Vector3(...p))
    );

    addMesh(new THREE.TubeGeometry(curve, 24, 0.025, 4, false), black, 0, 0, 0);
  }

  const poleXs = [-15, 15];

  for (const x of poleXs) {
    for (const z of [35, 5, -25, -55, -85, -115]) {
      cylinder(x, 5.2, z, 0.13, 0.19, 10.4, mat(0x44372d), scene, 7);
      box(x, 9.6, z, 1.7, 0.13, 0.14, rustyMetal);

      for (const dx of [-0.6, 0, 0.6]) {
        cylinder(x + dx, 10.0, z, 0.045, 0.045, 0.7, black, scene, 5);
      }
    }
  }

  for (const z of [35, 5, -25, -55, -85]) {
    addWire([
      [-15, 10.1, z],
      [-7.5, 9.45, z - 15],
      [0, 9.25, z - 30],
      [7.5, 9.45, z - 45],
      [15, 10.1, z - 60]
    ]);
  }

  // Trees and vegetation
  function addTree(x, z, scale = 1, dead = false) {
    const trunkMat = mat(0x40352d);

    cylinder(x, 1.8 * scale, z, 0.22 * scale, 0.38 * scale, 3.6 * scale, trunkMat, scene, 7);

    if (dead) {
      for (let i = 0; i < 5; i++) {
        const branch = cylinder(
          x + (i - 2) * 0.28 * scale,
          (3.0 + i * 0.2) * scale,
          z, 0.045 * scale, 0.09 * scale,
          1.8 * scale, trunkMat, scene, 5
        );

        branch.rotation.z = (i - 2) * 0.38;
      }
    } else {
      const crownMat = Math.random() > 0.5 ? leafMat : leafMat2;

      for (let i = 0; i < 5; i++) {
        const crown = addMesh(
          new THREE.IcosahedronGeometry((1.15 + Math.random() * 0.5) * scale, 1),
          crownMat,
          x + (Math.random() - 0.5) * 1.3 * scale,
          (4.0 + Math.random() * 1.3) * scale,
          z + (Math.random() - 0.5) * 1.3 * scale
        );

        crown.scale.y = 0.85;
      }
    }
  }

  addTree(-13, -8, 1.2);
  addTree(14, -13, 1.1);
  addTree(-56, -13, 1.4);
  addTree(73, -18, 1.35);
  addTree(-65, -88, 1.5);
  addTree(67, -105, 1.7);
  addTree(-24, 27, 1.4, true);
  addTree(61, 22, 1.5, true);
  addTree(-72, -112, 1.6);

  for (let i = 0; i < 18; i++) {
    const x = (i % 2 ? -1 : 1) * (54 + (i % 5) * 5);
    const z = 12 - Math.floor(i / 2) * 14;

    const shrub = addMesh(
      new THREE.IcosahedronGeometry(0.7 + (i % 3) * 0.2, 1),
      leafMat, x, 0.65, z
    );

    shrub.scale.set(1.5, 0.75, 1.0);
  }

  // Bins and mailboxes
  function addBin(x, z) {
    box(x, 0.65, z, 0.75, 1.2, 0.72, mat(0x343a38));
    box(x, 1.28, z, 0.85, 0.12, 0.82, rustyMetal);
    box(x, 0.75, z + 0.37, 0.35, 0.25, 0.035, black);
  }

  addBin(-9.5, -19);
  addBin(9.5, -51);
  addBin(31, -48);
  addBin(-37, -34);

  function addMailbox(x, z, rot = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);

    cylinder(0, 0.75, 0, 0.06, 0.08, 1.5, rustyMetal, g, 6);
    box(0, 1.45, 0, 0.75, 0.52, 0.55, mat(0x52606a));
    box(0, 1.45, 0.29, 0.4, 0.05, 0.025, black);
  }

  addMailbox(-15, 30);
  addMailbox(17, 28);
  addMailbox(-58, -61);

  // Scattered paper
  for (let i = 0; i < 14; i++) {
    const x = -7 + (i % 7) * 2.2;
    const z = -8 - Math.floor(i / 7) * 3.0;

    const paper = box(x, 0.09, z, 0.55, 0.018, 0.36, mat(0x817c6f));
    paper.rotation.y = (i % 3) * 0.4;
  }

  // Water tower and forest
  cylinder(-76, 12, -115, 0.22, 0.32, 24, rustyMetal, scene, 8);
  cylinder(-76, 25, -115, 4.8, 4.8, 5.0, mat(0x4c5552), scene, 12);
  cylinder(-76, 27.6, -115, 4.4, 4.4, 0.25, rustyMetal, scene, 12);

  for (let i = 0; i < 26; i++) {
    const x = -105 + (i % 13) * 17;
    const z = -139 - Math.floor(i / 13) * 18;

    addTree(x, z, 1.8 + (i % 3) * 0.3, i % 5 === 0);
  }

  // Town limit sign
  box(0, 1.45, -132, 0.12, 2.9, 0.12, rustyMetal);
  box(0, 2.65, -132, 3.2, 1.25, 0.12, mat(0x4a4038));
  addSign(scene, 'TOWN LIMIT', 0, 2.65, -131.92, 2.9, 1.0, {
    bg: '#39332d',
    fg: '#d6c8a8'
  });

  // Flashlight follows the camera
  const flashlight = new THREE.SpotLight(
    0xffd9a3, 260, 52, Math.PI / 5.2, 0.42, 1.1
  );

  const flashlightTarget = new THREE.Object3D();

  camera.add(flashlight);
  camera.add(flashlightTarget);

  flashlight.position.set(0, -0.08, 0);
  flashlightTarget.position.set(0, 0, -22);
  flashlight.target = flashlightTarget;

  scene.add(camera);

  // First-person controls
  const keys = Object.create(null);
  const movementSpeed = 5.0;
  const mouseSensitivity = 0.0021;

  let playerRotation = 0;
  let playerPitch = 0;
  let pointerLocked = false;

  function onKeyDown(event) {
    const key = event.key.toLowerCase();

    if (['w', 'a', 's', 'd', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
      keys[key] = true;
    }
  }

  function onKeyUp(event) {
    keys[event.key.toLowerCase()] = false;
  }

  function clearKeys() {
    for (const key in keys) keys[key] = false;
  }

  function onMouseMove(event) {
    if (!pointerLocked) return;

    playerRotation -= event.movementX * mouseSensitivity;
    playerPitch -= event.movementY * mouseSensitivity;
    playerPitch = THREE.MathUtils.clamp(playerPitch, -1.35, 1.35);
  }

  function onPointerChange() {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  }

  function requestLock() {
    renderer.domElement.requestPointerLock?.();
  }

  renderer.domElement.addEventListener('click', requestLock);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onPointerChange);

  // Control hint
  const hint = document.createElement('div');
  hint.textContent = 'WASD MOVE  ·  MOUSE LOOK  ·  CLICK TO CAPTURE MOUSE  ·  ESC TO RELEASE';

  Object.assign(hint.style, {
    position: 'absolute',
    left: '18px',
    bottom: '16px',
    color: '#c8c0ae',
    font: '11px monospace',
    letterSpacing: '1px',
    textShadow: '0 2px 4px #000',
    pointerEvents: 'none',
    opacity: '0.8'
  });

  game.appendChild(hint);

  // Animation and movement
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    const forwardX = -Math.sin(playerRotation);
    const forwardZ = -Math.cos(playerRotation);
    const rightX = Math.cos(playerRotation);
    const rightZ = -Math.sin(playerRotation);

    let moveX = 0;
    let moveZ = 0;

    if (keys.w) {
      moveX += forwardX;
      moveZ += forwardZ;
    }

    if (keys.s) {
      moveX -= forwardX;
      moveZ -= forwardZ;
    }

    if (keys.d) {
      moveX += rightX;
      moveZ += rightZ;
    }

    if (keys.a) {
      moveX -= rightX;
      moveZ -= rightZ;
    }

    const length = Math.hypot(moveX, moveZ);

    if (length > 0) {
      camera.position.x += (moveX / length) * movementSpeed * delta;
      camera.position.z += (moveZ / length) * movementSpeed * delta;
    }

    if (keys.arrowleft) playerRotation += 1.7 * delta;
    if (keys.arrowright) playerRotation -= 1.7 * delta;

    camera.rotation.order = 'YXZ';
    camera.rotation.y = playerRotation;
    camera.rotation.x = playerPitch;

    renderer.render(scene, camera);
  }

  animate();

  // Resize
  window.onresize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  };
}

showTitle();
