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
    padding: '0',
    display: 'block',
    width: '100%',
    height: '100vh',
    overflow: 'hidden',
    position: 'relative'
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.FogExp2(0x171d29, 0.0035);

  const camera = new THREE.PerspectiveCamera(
    72, innerWidth / innerHeight, 0.1, 260
  );

  camera.position.set(0, 1.7, 5);
  camera.rotation.order = 'YXZ';

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance'
  });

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

  // Materials
  const mat = (color, roughness = 1, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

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

  const darkGlass = new THREE.MeshStandardMaterial({
    color: 0x18232b,
    roughness: 0.28,
    metalness: 0.15,
    emissive: 0x101b20,
    emissiveIntensity: 0.35
  });

  const warmGlass = new THREE.MeshStandardMaterial({
    color: 0x9a7045,
    roughness: 0.3,
    emissive: 0x8a4e20,
    emissiveIntensity: 0.8
  });

  const redNeon = new THREE.MeshStandardMaterial({
    color: 0x9d2927,
    emissive: 0x9d1714,
    emissiveIntensity: 2.0
  });

  const paleNeon = new THREE.MeshStandardMaterial({
    color: 0xc4b18b,
    emissive: 0xb99b67,
    emissiveIntensity: 1.4
  });

  const black = mat(0x111318);
  const rustyMetal = mat(0x514038, 0.85, 0.35);
  const leafMat = mat(0x26352e);
  const leafMat2 = mat(0x394438);

  // Collision rectangles.
  // These are invisible boundaries used by the player movement system.
  const colliders = [];

  function addCollider(x, z, width, depth) {
    colliders.push({
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2
    });
  }

  function addMesh(geometry, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(x, y, z, w, h, d, material, parent = scene) {
    return addMesh(
      new THREE.BoxGeometry(w, h, d),
      material,
      x, y, z,
      parent
    );
  }

  function cylinder(
    x, y, z, rTop, rBottom, h,
    material, parent = scene, sides = 8
  ) {
    return addMesh(
      new THREE.CylinderGeometry(rTop, rBottom, h, sides),
      material,
      x, y, z,
      parent
    );
  }

  // Ground and streets
  box(0, -0.35, -35, 230, 0.7, 250, groundMat);
  box(0, -0.015, -40, 13, 0.12, 190, asphaltMat);
  box(0, -0.015, -34, 180, 0.12, 13, asphaltMat);
  box(-43, -0.015, -78, 11, 0.12, 90, asphaltMat);
  box(43, -0.015, -78, 11, 0.12, 90, asphaltMat);
  box(0, -0.015, -112, 13, 0.12, 58, asphaltMat);
  box(0, -0.015, 31, 13, 0.12, 45, asphaltMat);
  box(-77, -0.015, -34, 50, 0.12, 11, asphaltMat);
  box(77, -0.015, -34, 50, 0.12, 11, asphaltMat);

  // Sidewalks and curbs
  box(-8.1, 0.12, -40, 2.0, 0.22, 190, concreteMat);
  box(8.1, 0.12, -40, 2.0, 0.22, 190, concreteMat);
  box(0, 0.12, -42.1, 180, 0.22, 1.8, concreteMat);
  box(0, 0.12, -25.9, 180, 0.22, 1.8, concreteMat);
  box(-43, 0.12, -84.1, 1.6, 0.22, 90, concreteMat);
  box(-43, 0.12, -71.9, 1.6, 0.22, 90, concreteMat);
  box(43, 0.12, -84.1, 1.6, 0.22, 90, concreteMat);
  box(43, 0.12, -71.9, 1.6, 0.22, 90, concreteMat);

  // Road markings and repairs
  for (let z = 45; z > -128; z -= 12) {
    box(0, 0.052, z, 0.13, 0.018, 4.3, mat(0x9c927c));
  }

  for (let z = 34; z > -118; z -= 23) {
    box(-5.8, 0.055, z, 0.22, 0.02, 7, asphaltPatchMat);
    box(5.5, 0.055, z - 9, 0.3, 0.02, 4.5, asphaltPatchMat);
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
    const stain = box(
      21 + Math.cos(a) * 2.15,
      0.96,
      -34 + Math.sin(a) * 2.15,
      0.08, 0.012, 0.42,
      mat(0x494b48)
    );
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

    return addMesh(
      new THREE.PlaneGeometry(w, h),
      material,
      x, y, z,
      parent
    );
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

      // Front wall, with an actual doorway
      box(-4.25, height / 2, depth / 2, 6.5, height, 0.3, wall, group);
      box(4.25, height / 2, depth / 2, 6.5, height, 0.3, wall, group);
      box(0, height - 0.5, depth / 2, 2, 1, 0.3, wall, group);

      // Diner wall collision boundaries.
      // The entrance gap is deliberately left open.
      addCollider(x, z - depth / 2, width, 0.55);
      addCollider(x - width / 2, z, 0.55, depth);
      addCollider(x + width / 2, z, 0.55, depth);

      // Front wall sections, leaving a 2-unit opening.
      addCollider(x - 4.25, z + depth / 2, 6.5, 0.55);
      addCollider(x + 4.25, z + depth / 2, 6.5, 0.55);
    } else {
      box(0, height / 2, 0, width, height, depth, wall, group);

      // Solid storefronts are not enterable yet.
      addCollider(x, z, width + 0.4, depth + 0.4);
    }

    box(0, 0.22, depth / 2 + 0.035, width + 0.35, 0.34, 0.16, trimMat, group);
    box(0, height + 0.12, 0, width + 0.65, 0.28, depth + 0.55, roof, group);
    box(0, height + 0.29, 0, width + 0.2, 0.08, depth + 0.1, mat(0x454044), group);

    const frontZ = depth / 2 + 0.095;
    const windowY = floors > 1 ? 2.25 : Math.min(2.15, height * 0.48);
    const winW = style === 'diner' ? 3.2 : 1.45;
    const windowCount = Math.max(2, Math.floor(width / (winW + 0.9)));
    const spacing = width / (windowCount + 0.35);

    // Storefront windows
    for (let i = 0; i < windowCount; i++) {
      if (style === 'diner' && i === 1) continue;

      const wx = -width / 2 + spacing * (i + 0.65);

      box(
        wx, windowY, frontZ,
        winW, floors > 1 ? 1.55 : 1.75, 0.12,
        darkGlass, group
      );

      box(
        wx, windowY, frontZ + 0.075,
        winW + 0.16, 0.12, 0.12,
        trimMat, group
      );

      box(
        wx, windowY, frontZ + 0.075,
        0.10, floors > 1 ? 1.7 : 1.9, 0.12,
        trimMat, group
      );

      if (i % 3 === 0) {
        box(
          wx, windowY, frontZ + 0.14,
          winW - 0.18, 0.035, 0.035,
          mat(0x766c5e), group
        );
      }
    }

    // Diner entrance: open doorway, no solid wooden panel.
    if (style === 'diner') {
      box(0, 1.25, frontZ + 0.12, 2.15, 2.5, 0.22, trimMat, group);

      // Glass panel on one side of the entrance, not across the opening.
      box(-0.68, 1.65, frontZ + 0.33, 0.45, 0.85, 0.035, darkGlass, group);

      box(-0.68, 1.65, frontZ + 0.36, 0.52, 0.07, 0.035, trimMat, group);
      box(-0.68, 1.65, frontZ + 0.36, 0.07, 0.9, 0.035, trimMat, group);

      box(0.68, 1.05, frontZ + 0.34, 0.08, 0.18, 0.08, mat(0xb69a65), group);
    }

    if (name) {
      box(
        0, height - 0.25, frontZ + 0.15,
        Math.min(width * 0.78, 8.5), 1.0, 0.22,
        trimMat, group
      );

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

        box(
          sx, 3.22, frontZ + 0.82,
          0.08, 0.12, 1.52,
          mat(i % 2 ? 0xb8a58b : 0x694b43),
          group
        );
      }
    }

    // Wall lamps and drainpipes
    for (const sx of [-width / 2 + 0.35, width / 2 - 0.35]) {
      box(sx, 3.2, frontZ + 0.28, 0.12, 0.5, 0.12, rustyMetal, group);

      const lamp = new THREE.PointLight(0xc18a56, 2.0, 8);
      lamp.position.set(x + sx, 3.25, z + frontZ + 0.5);
      scene.add(lamp);

      box(
        sx, height / 2, -depth / 2 - 0.06,
        0.12, height, 0.12,
        rustyMetal, group
      );
    }

    // Air-conditioning unit
    box(width / 2 + 0.28, 2.4, -0.5, 0.48, 0.72, 1.0, mat(0x555653), group);
    box(width / 2 + 0.54, 2.4, -0.5, 0.035, 0.48, 0.65, black, group);

    return group;
  }

  // Main street buildings
  const townHall = makeStore({
    x: -20, z: -55,
    width: 17, depth: 12, height: 7,
    wall: plaster,
    name: 'TOWN HALL',
    floors: 2,
    style: 'civic'
  });

  const mercantile = makeStore({
    x: 20, z: -55,
    width: 13, depth: 10, height: 5.5,
    wall: brickB,
    name: 'MERCANTILE',
    style: 'shop'
  });

  const pharmacy = makeStore({
    x: 20, z: -12,
    width: 12, depth: 10, height: 5.2,
    wall: fadedGreen,
    name: 'PHARMACY',
    style: 'shop'
  });

  const countyRecords = makeStore({
    x: -20, z: -12,
    width: 13, depth: 10, height: 5.2,
    wall: plaster,
    name: 'COUNTY RECORDS',
    style: 'shop'
  });

  const hardware = makeStore({
    x: 45, z: -55,
    width: 14, depth: 11, height: 5.5,
    wall: fadedBlue,
    name: 'HARDWARE & FEED',
    style: 'shop'
  });

  // Diner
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

  // Diner interior floor
  box(-20, 0.13, -31, 14.3, 0.18, 10.3, mat(0x51483f), diner);

  // Interior ceiling
  box(-20, 5.35, -31, 14.3, 0.18, 10.3, mat(0x29272a), diner);

  // Interior wall decoration
  for (let i = 0; i < 5; i++) {
    box(
      -25 + i * 2.5,
      3.7,
      -25.7,
      1.8,
      0.9,
      0.08,
      mat(0x4b4038),
      diner
    );
  }

  // Counter
  box(-20, 1.0, -34.7, 7.5, 1.7, 1.0, mat(0x49362c), diner);
  box(-20, 1.9, -34.7, 7.7, 0.18, 1.1, mat(0x8b8171), diner);

  // Counter stools
  for (let i = 0; i < 5; i++) {
    const sx = -23 + i * 1.5;

    cylinder(sx, 0.65, -33.7, 0.28, 0.28, 0.12, mat(0x8c3930), diner, 12);
    cylinder(sx, 0.32, -33.7, 0.06, 0.06, 0.58, rustyMetal, diner, 8);
    cylinder(sx, 0.05, -33.7, 0.25, 0.25, 0.08, black, diner, 8);
  }

  // Booth seating
  function addBooth(x, z) {
    box(x, 0.55, z, 2.4, 0.75, 0.75, mat(0x713c34), diner);
    box(x, 1.1, z - 0.28, 2.4, 0.65, 0.2, mat(0x713c34), diner);

    box(x, 0.9, z + 1.0, 1.4, 0.12, 0.9, mat(0x654a36), diner);
    box(x, 0.45, z + 1.0, 0.1, 0.9, 0.1, rustyMetal, diner);
    box(x - 0.55, 0.45, z + 1.0, 0.1, 0.9, 0.1, rustyMetal, diner);
    box(x + 0.55, 0.45, z + 1.0, 0.1, 0.9, 0.1, rustyMetal, diner);
  }

  addBooth(-24.5, -29.0);
  addBooth(-20.0, -29.0);
  addBooth(-15.5, -29.0);

  // Tables and chairs
  function addTable(x, z) {
    cylinder(x, 0.95, z, 0.65, 0.65, 0.12, mat(0x88735c), diner, 12);
    cylinder(x, 0.48, z, 0.08, 0.08, 0.85, rustyMetal, diner, 8);

    for (const side of [-1, 1]) {
      box(x + side * 0.95, 0.48, z, 0.45, 0.12, 0.45, mat(0x713c34), diner);
      box(x + side * 0.95, 0.25, z, 0.08, 0.5, 0.08, rustyMetal, diner);
    }
  }

  addTable(-25, -36.5);
  addTable(-20, -36.5);
  addTable(-15, -36.5);

  // Kitchen partition.
  // Leave a gap in the middle so the player can walk through.
  box(-23.5, 1.4, -34.65, 7.0, 2.8, 0.12, mat(0x282522), diner);

  // Kitchen doorway remains open.
  box(-20, 2.8, -34.65, 1.5, 0.12, 0.12, mat(0x282522), diner);

  // Kitchen equipment
  box(-20, 1.0, -39.0, 6.5, 1.8, 1.1, mat(0x55514b), diner);
  box(-20, 1.95, -39.0, 6.6, 0.15, 1.2, mat(0x88847c), diner);

  // Kitchen shelves
  for (let i = 0; i < 3; i++) {
    box(-22 + i * 2, 2.8, -40.8, 1.5, 0.12, 0.35, rustyMetal, diner);
  }

  // Kitchen cabinets
  for (let i = 0; i < 4; i++) {
    box(-24 + i * 2.5, 1.0, -40.4, 1.9, 1.7, 0.65, mat(0x49443f), diner);
  }

  // Kitchen lights
  for (let i = 0; i < 3; i++) {
    const light = new THREE.PointLight(0xd39a61, 1.1, 7);
    light.position.set(-24 + i * 4, 4.6, -37.5);
    diner.add(light);
  }

  // Diner wall lights
  for (const x of [-25, -20, -15]) {
    const light = new THREE.PointLight(0xd69a63, 0.8, 6);
    light.position.set(x, 3.3, -26.1);
    diner.add(light);
  }

  // Diner menu board
  box(-20, 3.5, -26.0, 3.2, 1.5, 0.12, mat(0x171716), diner);
  addSign(
    diner,
    'BREAKFAST  ALL DAY',
    0,
    3.5,
    5.58,
    2.9,
    0.9,
    { bg: '#171716', fg: '#e3d2ad' }
  );

  // Town hall steps
  for (let i = 0; i < 4; i++) {
    box(-20, 0.18 + i * 0.13, -48 + i * 0.7, 8, 0.25, 1.0, concreteMat);
  }

  // Town hall columns
  for (const x of [-26, -14]) {
    box(x, 3.2, -48.5, 0.55, 6.4, 0.55, plaster);
  }

  // Town hall clock
  cylinder(-20, 6.1, -48.7, 0.8, 0.8, 0.15, mat(0xddd0b5), scene, 20);

  // Church
  const church = new THREE.Group();
  church.position.set(-45, 0, -90);
  scene.add(church);

  box(0, 3, 0, 17, 6, 15, mat(0x777064), church);
  box(0, 6.2, 0, 18, 0.4, 16, darkRoof, church);
  box(0, 8, -5, 4, 4, 4, mat(0x6a6258), church);
  cylinder(0, 11, -5, 0.08, 0.08, 2, rustyMetal, church, 6);

  box(0, 1.4, 7.55, 3.2, 2.8, 0.2, mat(0x46352c), church);
  box(0, 2.2, 7.7, 1.1, 1.0, 0.05, darkGlass, church);

  addSign(church, 'ST. MARYS', 0, 4.6, 7.7, 5.5, 0.9);

  addCollider(-45, -90, 17.5, 15.5);

  // Cemetery
  for (let i = 0; i < 18; i++) {
    const x = -55 + (i % 6) * 3.2;
    const z = -105 + Math.floor(i / 6) * 3.5;

    box(x, 0.55, z, 0.9, 1.1, 0.25, mat(0x8a867a));
    box(x, 1.05, z, 1.1, 0.12, 0.3, mat(0x8a867a));
  }

  // Motel
  const motel = new THREE.Group();
  motel.position.set(43, 0, -95);
  scene.add(motel);

  box(0, 2.4, 0, 24, 4.8, 8, fadedGreen, motel);
  box(0, 4.9, 0, 24.5, 0.3, 8.5, darkRoof, motel);

  for (let i = 0; i < 6; i++) {
    const x = -10 + i * 4;

    box(x, 2.1, 4.1, 2.4, 2.3, 0.12, mat(0x4a3329), motel);
    box(x, 2.5, 4.2, 1.5, 1.0, 0.04, darkGlass, motel);
    box(x, 0.8, 4.1, 2.2, 0.12, mat(0x77736c), motel);
  }

  box(0, 5.8, 4.5, 8, 1.5, 0.3, trimMat, motel);
  addSign(motel, 'MOTEL', 0, 5.8, 4.7, 7, 1.0);

  addCollider(43, -95, 24.5, 9);

  // Gas station
  const gas = new THREE.Group();
  gas.position.set(43, 0, -25);
  scene.add(gas);

  box(0, 2.2, 0, 13, 4.4, 9, mat(0x7a6b5a), gas);
  box(0, 4.6, 0, 13.5, 0.3, 9.5, darkRoof, gas);
  box(0, 2.7, 4.6, 6, 1.4, 0.15, darkGlass, gas);

  // Gas station canopy
  box(0, 4.8, -8, 13, 0.4, 8, mat(0x77736b), gas);

  for (const x of [-5.5, 5.5]) {
    box(x, 2.4, -8, 0.3, 4.8, 0.3, mat(0x77736b), gas);
  }

  // Pumps
  for (const x of [-3.5, 3.5]) {
    box(x, 1.1, -8, 0.9, 2.0, 0.8, mat(0x8d2924), gas);
    box(x, 1.7, -8.42, 0.6, 0.45, 0.04, darkGlass, gas);
    box(x + 0.55, 1.2, -8, 0.08, 1.1, 0.08, black, gas);
  }

  addSign(gas, 'GAS', 0, 3.2, 4.7, 4.5, 0.8);
  addCollider(43, -25, 13.5, 9.5);

  // Cars
  function addCar(x, z, rotation = 0, color = 0x343b42) {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    car.rotation.y = rotation;
    scene.add(car);

    box(0, 0.65, 0, 4.4, 1.1, 2.0, mat(color), car);
    box(0, 1.35, -0.1, 2.5, 0.85, 1.7, mat(0x30363c), car);

    for (const sx of [-1.5, 1.5]) {
      for (const sz of [-1.05, 1.05]) {
        cylinder(sx, 0.35, sz, 0.42, 0.42, 0.25, black, car, 12);
      }
    }

    box(-1.9, 0.75, 0.9, 0.45, 0.2, 0.08, mat(0x8b2521), car);
    box(1.9, 0.75, 0.9, 0.45, 0.2, 0.08, mat(0xd8c69b), car);

    // Conservative collision rectangle for parked cars.
    addCollider(x, z, 4.8, 2.5);
  }

  addCar(-10, -45, Math.PI / 2, 0x45413c);
  addCar(10, -65, Math.PI / 2, 0x333a42);
  addCar(-55, -35, 0, 0x493b35);
  addCar(57, -43, Math.PI / 2, 0x454b48);

  // Street lamps
  function addStreetLamp(x, z) {
    cylinder(x, 3.2, z, 0.09, 0.13, 6.4, rustyMetal, scene, 8);

    box(x + 0.8, 6.3, z, 1.6, 0.12, 0.12, rustyMetal);
    box(x + 1.45, 6.0, z, 0.45, 0.3, 0.45, mat(0x8a765a));

    const light = new THREE.PointLight(0xd9a66d, 1.8, 15);
    light.position.set(x + 1.45, 5.8, z);
    scene.add(light);
  }

  for (let z = 20; z > -125; z -= 22) {
    addStreetLamp(-10, z);
    addStreetLamp(10, z);
  }

  // Trees
  function addTree(x, z, scale = 1) {
    cylinder(
      x, 2 * scale, z,
      0.25 * scale, 0.38 * scale, 4 * scale,
      mat(0x40352d), scene, 7
    );

    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4;

      const leaf = addMesh(
        new THREE.IcosahedronGeometry(1.6 * scale, 1),
        i % 2 ? leafMat : leafMat2,
        x + Math.cos(angle) * 0.8 * scale,
        4.0 * scale + (i % 3) * 0.6 * scale,
        z + Math.sin(angle) * 0.8 * scale
      );
    }
  }

  for (const [x, z, s] of [
    [-12, -15, 1.2], [12, -15, 1.1],
    [-12, -58, 1.3], [12, -58, 1.2],
    [-33, -50, 1.4], [33, -50, 1.3],
    [-34, -80, 1.6], [34, -80, 1.5],
    [-62, -65, 1.8], [63, -80, 1.7],
    [-15, -105, 1.4], [15, -110, 1.5]
  ]) {
    addTree(x, z, s);
  }

  // Telephone poles
  function addTelephonePole(x, z) {
    cylinder(x, 4.5, z, 0.18, 0.25, 9, mat(0x514236), scene, 8);

    box(x, 8.8, z, 2.4, 0.16, 0.18, rustyMetal);

    for (const sx of [-0.8, 0, 0.8]) {
      cylinder(x + sx, 9.1, z, 0.06, 0.06, 0.55, rustyMetal, scene, 6);
    }
  }

  for (let z = 10; z > -125; z -= 30) {
    addTelephonePole(-15, z);
    addTelephonePole(15, z);
  }

  // Water tower
  const tower = new THREE.Group();
  tower.position.set(72, 0, -112);
  scene.add(tower);

  cylinder(0, 10, 0, 5.5, 4.5, 6, mat(0x5b5550), tower, 12);
  cylinder(0, 13.2, 0, 5.8, 5.8, 0.35, rustyMetal, tower, 12);

  for (const x of [-3.5, 3.5]) {
    for (const z of [-3.5, 3.5]) {
      cylinder(x, 4.5, z, 0.16, 0.2, 9, rustyMetal, tower, 8);
    }
  }

  addSign(tower, 'TOWN WATER', 0, 10.5, 5.6, 5.5, 0.8);

  // Town-limit sign
  const townSign = new THREE.Group();
  townSign.position.set(0, 0, 48);
  scene.add(townSign);

  cylinder(-4, 2, 0, 0.12, 0.16, 4, rustyMetal, townSign, 8);
  cylinder(4, 2, 0, 0.12, 0.16, 4, rustyMetal, townSign, 8);
  box(0, 3.2, 0, 9, 2.0, 0.2, mat(0x343c36), townSign);
  addSign(townSign, 'YOU ARE LEAVING', 0, 3.2, 0.12, 8.4, 1.3);

  // Player controls
  const keys = Object.create(null);

  const movementSpeed = 5.0;
  const mouseSensitivity = 0.0021;
  const playerRadius = 0.35;

  let playerRotation = 0;
  let playerPitch = 0;
  let pointerLocked = false;

  // Flashlight attached to the camera
  const flashlight = new THREE.SpotLight(
    0xffd9a3,
    260,
    52,
    Math.PI / 5.2,
    0.42,
    1.1
  );

  const flashlightTarget = new THREE.Object3D();

  camera.add(flashlight);
  camera.add(flashlightTarget);

  flashlight.position.set(0, -0.08, 0);
  flashlightTarget.position.set(0, 0, -22);
  flashlight.target = flashlightTarget;

  scene.add(camera);

  // Collision detection
  function collidesAt(x, z) {
    for (const wall of colliders) {
      const closestX = Math.max(
        wall.minX,
        Math.min(x, wall.maxX)
      );

      const closestZ = Math.max(
        wall.minZ,
        Math.min(z, wall.maxZ)
      );

      const dx = x - closestX;
      const dz = z - closestZ;

      if (dx * dx + dz * dz < playerRadius * playerRadius) {
        return true;
      }
    }

    return false;
  }

  function movePlayer(dx, dz) {
    const oldX = camera.position.x;
    const oldZ = camera.position.z;

    // Check horizontal and vertical movement separately.
    // This allows the player to slide along walls.
    const nextX = oldX + dx;

    if (!collidesAt(nextX, oldZ)) {
      camera.position.x = nextX;
    }

    const nextZ = oldZ + dz;

    if (!collidesAt(camera.position.x, nextZ)) {
      camera.position.z = nextZ;
    }
  }

  // Keyboard input
  window.addEventListener('keydown', (event) => {
    keys[event.code] = true;

    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)
    ) {
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
  });

  window.addEventListener('blur', () => {
    for (const key in keys) {
      keys[key] = false;
    }
  });

  // Mouse-look
  renderer.domElement.addEventListener('click', () => {
    if (!pointerLocked) {
      renderer.domElement.requestPointerLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  });

  document.addEventListener('mousemove', (event) => {
    if (!pointerLocked) return;

    playerRotation -= event.movementX * mouseSensitivity;
    playerPitch -= event.movementY * mouseSensitivity;

    playerPitch = Math.max(
      -Math.PI / 2.2,
      Math.min(Math.PI / 2.2, playerPitch)
    );

    camera.rotation.y = playerRotation;
    camera.rotation.x = playerPitch;
  });

  // Movement instructions
  const instructions = document.createElement('div');

  instructions.innerHTML = `
    <div style="
      position:absolute;
      left:20px;
      bottom:20px;
      color:#d8d0c1;
      background:rgba(0,0,0,0.65);
      padding:12px 16px;
      font-family:Georgia,serif;
      font-size:13px;
      line-height:1.7;
      pointer-events:none;
      border:1px solid rgba(200,180,145,0.2);
    ">
      <strong>THE TOWN THAT FORGOT</strong><br>
      WASD — Move<br>
      Mouse — Look around<br>
      Click — Capture mouse<br>
      ESC — Release mouse
    </div>
  `;

  game.appendChild(instructions);

  // Crosshair
  const crosshair = document.createElement('div');

  crosshair.style.cssText = `
    position:absolute;
    left:50%;
    top:50%;
    width:4px;
    height:4px;
    border-radius:50%;
    background:rgba(230,220,195,0.8);
    transform:translate(-50%,-50%);
    pointer-events:none;
  `;

  game.appendChild(crosshair);

  // Time tracking
  const clock = new THREE.Clock();

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    let forward = 0;
    let sideways = 0;

    if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
    if (keys['KeyA'] || keys['ArrowLeft']) sideways -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) sideways += 1;

    // Normalize diagonal movement.
    const length = Math.hypot(forward, sideways);

    if (length > 0) {
      forward /= length;
      sideways /= length;

      const dx =
        (sideways * Math.cos(playerRotation) -
        forward * Math.sin(playerRotation)) *
        movementSpeed * delta;

      const dz =
        (-forward * Math.cos(playerRotation) -
        sideways * Math.sin(playerRotation)) *
        movementSpeed * delta;

      movePlayer(dx, dz);
    }

    renderer.render(scene, camera);
  }

  animate();

  // Resize handling
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(innerWidth, innerHeight);
  });
}

showTitle();  
