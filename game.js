// ============================================================
// THE TOWN THAT FORGOT
// Complete game.js
// Three.js 0.160.0
// ============================================================

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ============================================================
// GLOBAL STATE
// ============================================================

let scene;
let camera;
let renderer;
let clock;
let flashlight;
let flashlightTarget;

let started = false;
let pointerLocked = false;
let dialogueOpen = false;
let journalOpen = false;
let flashlightOn = true;
let isOnGround = true;

let yaw = 0;
let pitch = 0;
let velocityY = 0;

let objective = 'Find the Bellwether Gazette.';
let currentChapter = 'A Fresh Start';
let dayNumber = 1;

const keys = {};
const colliders = [];
const interactables = [];
const residents = [];
const discoveredClues = [];
const journalEntries = [];
const materials = {};

let currentInteraction = null;
let currentResident = null;
let currentTopic = null;
let dialogueHistory = [];
let dialogueCameraOriginal = null;
let dialogueCameraFrame = null;
let playerPositionBeforeInterior = null;
let insideBuilding = false;

const town = {
  playerSpeed: 10,
  playerRadius: 0.42,
  time: 0,
  weather: 'mist',
  bounds: {
    minX: -118,
    maxX: 118,
    minZ: -150,
    maxZ: 120
  }
};

const worldObjects = {
  streetLights: [],
  windows: [],
  trees: [],
  rain: [],
  particles: []
};

// ============================================================
// UTILITIES
// ============================================================

function random(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance2D(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function makeMaterial(color, roughness = 0.9, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function addBox(parent, x, y, z, width, height, depth, material, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);

  if (options.rotationY) {
    mesh.rotation.y = options.rotationY;
  }

  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = options.receiveShadow !== false;

  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, x, y, z, radiusTop, radiusBottom, height, material, segments = 10) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radiusTop,
      radiusBottom,
      height,
      segments
    ),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  return mesh;
}

function addSphere(parent, x, y, z, radius, material, segments = 12) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, segments, segments),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);

  return mesh;
}

function addCollider(x, z, width, depth, name = '') {
  colliders.push({
    x,
    z,
    width,
    depth,
    name
  });
}

function addInteractable(data) {
  interactables.push(data);
  return data;
}

function addJournalEntry(title, text) {
  if (journalEntries.some(entry => entry.title === title)) {
    return;
  }

  journalEntries.push({
    title,
    text,
    day: dayNumber
  });

  if (journalOpen) {
    updateJournal();
  }
}

// ============================================================
// MATERIALS
// ============================================================

function createMaterials() {
  materials.asphalt = makeMaterial(0x292d32);
  materials.wetAsphalt = makeMaterial(0x343c43, 0.35);
  materials.sidewalk = makeMaterial(0x66666a);
  materials.concrete = makeMaterial(0x77736e);
  materials.darkConcrete = makeMaterial(0x45464a);

  materials.brick = makeMaterial(0x66514d);
  materials.darkBrick = makeMaterial(0x403b3d);
  materials.plaster = makeMaterial(0x77736c);
  materials.oldWhite = makeMaterial(0xaaa397);
  materials.bluePaint = makeMaterial(0x475765);
  materials.greenPaint = makeMaterial(0x46554d);
  materials.redBrick = makeMaterial(0x76534b);

  materials.roof = makeMaterial(0x34343a);
  materials.roofLight = makeMaterial(0x4b494a);
  materials.wood = makeMaterial(0x55483d);
  materials.darkWood = makeMaterial(0x302a27);
  materials.door = makeMaterial(0x3c3531);

  materials.glass = new THREE.MeshStandardMaterial({
    color: 0x9aa6a8,
    roughness: 0.25,
    metalness: 0.15,
    transparent: true,
    opacity: 0.42
  });

  materials.windowDark = new THREE.MeshStandardMaterial({
    color: 0x161f29,
    roughness: 0.3,
    emissive: 0x080e16,
    emissiveIntensity: 0.2
  });

  materials.windowWarm = new THREE.MeshStandardMaterial({
    color: 0xffd29a,
    roughness: 0.4,
    emissive: 0xffa94d,
    emissiveIntensity: 1.5
  });

  materials.metal = makeMaterial(0x555b60, 0.45, 0.7);
  materials.rust = makeMaterial(0x70483a);
  materials.leaves = makeMaterial(0x303e38);
  materials.leavesLight = makeMaterial(0x455348);
  materials.trunk = makeMaterial(0x493b32);
  materials.grass = makeMaterial(0x414b40);
  materials.paper = makeMaterial(0xb6aa91);
  materials.gold = makeMaterial(0xb59a6b, 0.45, 0.35);
  materials.black = makeMaterial(0x17191d);
  materials.white = makeMaterial(0xc5c0b6);
  materials.skin = makeMaterial(0xb58b72);
}

// ============================================================
// SKY AND ATMOSPHERE
// ============================================================

function buildSky() {
  scene.background = new THREE.Color(0x68727c);
  scene.fog = new THREE.FogExp2(0x737b82, 0.0052);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: {
          value: new THREE.Color(0x273445)
        },
        horizonColor: {
          value: new THREE.Color(0x9a9995)
        }
      },
      vertexShader: `
        varying vec3 direction;

        void main() {
          direction = normalize(position);
          gl_Position = projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 direction;

        void main() {
          float gradient = smoothstep(
            -0.18,
            0.72,
            direction.y
          );

          vec3 color = mix(
            horizonColor,
            topColor,
            gradient
          );

          gl_FragColor = vec4(color, 1.0);
        }
      `
    })
  );

  sky.name = 'Bellwether sky';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0xd8d4c8
    })
  );

  moon.position.set(-95, 75, -190);
  scene.add(moon);
}

// ============================================================
// LIGHTING
// ============================================================

function buildLighting() {
  const hemisphere = new THREE.HemisphereLight(
    0xaab7c4,
    0x353039,
    1.0
  );

  scene.add(hemisphere);

  const ambient = new THREE.AmbientLight(
    0x9299a5,
    0.3
  );

  scene.add(ambient);

  const moonlight = new THREE.DirectionalLight(
    0xc4d0df,
    1.25
  );

  moonlight.position.set(-65, 90, -45);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(2048, 2048);

  moonlight.shadow.camera.left = -150;
  moonlight.shadow.camera.right = 150;
  moonlight.shadow.camera.top = 150;
  moonlight.shadow.camera.bottom = -150;
  moonlight.shadow.camera.near = 1;
  moonlight.shadow.camera.far = 300;
  moonlight.shadow.bias = -0.0003;
  moonlight.shadow.normalBias = 0.035;

  scene.add(moonlight);

  const warmFill = new THREE.DirectionalLight(
    0xb99b78,
    0.16
  );

  warmFill.position.set(45, 15, 60);
  scene.add(warmFill);
}

// ============================================================
// GROUND AND ROADS
// ============================================================

function buildGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 330),
    materials.grass
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, -15);
  ground.receiveShadow = true;
  scene.add(ground);

  // Main road.
  addBox(
    scene,
    0,
    -0.045,
    -15,
    17,
    0.12,
    300,
    materials.asphalt
  );

  // Roadside pavements.
  addBox(
    scene,
    -10.3,
    0.015,
    -15,
    3.5,
    0.16,
    300,
    materials.sidewalk
  );

  addBox(
    scene,
    10.3,
    0.015,
    -15,
    3.5,
    0.16,
    300,
    materials.sidewalk
  );

  // Pavement kerbs.
  addBox(scene, -8.45, 0.1, -15, 0.25, 0.25, 300, materials.concrete);
  addBox(scene, 8.45, 0.1, -15, 0.25, 0.25, 300, materials.concrete);

  // Road markings.
  for (let z = 105; z > -150; z -= 15) {
    addBox(
      scene,
      0,
      0.035,
      z,
      0.12,
      0.025,
      5,
      materials.paper,
      { castShadow: false }
    );
  }

  // Side roads.
  addBox(
    scene,
    -38,
    -0.035,
    -22,
    11,
    0.1,
    125,
    materials.asphalt
  );

  addBox(
    scene,
    42,
    -0.035,
    -65,
    11,
    0.1,
    100,
    materials.asphalt
  );

  // Drain covers.
  for (const z of [-100, -40, 20, 80]) {
    addBox(
      scene,
      -8.8,
      0.13,
      z,
      0.6,
      0.035,
      0.8,
      materials.metal
    );
  }

  // Roadside cracks.
  for (let i = 0; i < 28; i++) {
    const crack = addBox(
      scene,
      random(-7, 7),
      0.035,
      random(-140, 110),
      random(0.3, 1.4),
      0.02,
      0.035,
      materials.darkConcrete,
      {
        castShadow: false,
        receiveShadow: false,
        rotationY: random(-0.8, 0.8)
      }
    );

    crack.rotation.y = random(-0.8, 0.8);
  }
}

// ============================================================
// BUILDING CONSTRUCTION
// ============================================================

function makeBuilding(config) {
  const {
    x,
    z,
    width,
    depth,
    height,
    wallMaterial = materials.brick,
    roofMaterial = materials.roof,
    name = 'Building',
    sign = '',
    warmWindows = false
  } = config;

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  // Main building.
  addBox(
    group,
    0,
    height / 2,
    0,
    width,
    height,
    depth,
    wallMaterial
  );

  // Foundation.
  addBox(
    group,
    0,
    0.25,
    0,
    width + 0.35,
    0.5,
    depth + 0.35,
    materials.darkConcrete
  );

  // Roof.
  addBox(
    group,
    0,
    height + 0.35,
    0,
    width + 1.2,
    0.65,
    depth + 1.2,
    roofMaterial
  );

  // Roof ridge.
  addBox(
    group,
    0,
    height + 0.8,
    0,
    width + 1.5,
    0.18,
    0.3,
    materials.darkWood
  );

  // Front door, facing the road.
  addBox(
    group,
    0,
    1.3,
    depth / 2 + 0.035,
    1.25,
    2.6,
    0.14,
    materials.door
  );

  addBox(
    group,
    0.43,
    1.3,
    depth / 2 + 0.12,
    0.055,
    0.055,
    0.055,
    materials.gold
  );

  // Door frame.
  addBox(
    group,
    -0.72,
    1.35,
    depth / 2 + 0.12,
    0.13,
    2.8,
    0.18,
    materials.darkWood
  );

  addBox(
    group,
    0.72,
    1.35,
    depth / 2 + 0.12,
    0.13,
    2.8,
    0.18,
    materials.darkWood
  );

  addBox(
    group,
    0,
    2.72,
    depth / 2 + 0.12,
    1.55,
    0.14,
    0.18,
    materials.darkWood
  );

  // Front windows.
  const windowCount = Math.max(1, Math.floor(width / 3.5));
  const spacing = width / (windowCount + 1);

  for (let i = 0; i < windowCount; i++) {
    const wx = -width / 2 + spacing * (i + 1);
    if (Math.abs(wx) < 1.1) continue;

    const windowMaterial = warmWindows
      ? materials.windowWarm
      : materials.windowDark;

    addBox(
      group,
      wx,
      height * 0.62,
      depth / 2 + 0.08,
      1.45,
      1.65,
      0.12,
      windowMaterial
    );

    addBox(
      group,
      wx,
      height * 0.62,
      depth / 2 + 0.16,
      0.08,
      1.75,
      0.08,
      materials.darkWood
    );

    addBox(
      group,
      wx,
      height * 0.62,
      depth / 2 + 0.16,
      1.55,
      0.08,
      0.08,
      materials.darkWood
    );

    if (warmWindows) {
      const glow = new THREE.PointLight(
        0xffbd75,
        1.2,
        12,
        2
      );

      glow.position.set(wx, height * 0.62, depth / 2 + 1.2);
      group.add(glow);
      worldObjects.windows.push(glow);
    }
  }

  // Side windows.
  for (const side of [-1, 1]) {
    addBox(
      group,
      side * (width / 2 + 0.08),
      height * 0.62,
      0,
      0.12,
      1.4,
      1.5,
      materials.windowDark
    );
  }

  // Signboard.
  if (sign) {
    addBox(
      group,
      0,
      height - 0.7,
      depth / 2 + 0.25,
      Math.min(width - 1, 9),
      0.85,
      0.22,
      materials.darkWood
    );

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;

    const ctx = signCanvas.getContext('2d');
    ctx.fillStyle = '#332d2a';
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = '#d6c6a6';
    ctx.font = 'bold 42px Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign.toUpperCase(), 256, 64);

    const texture = new THREE.CanvasTexture(signCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(width - 1, 9), 0.85),
      new THREE.MeshBasicMaterial({
        map: texture
      })
    );

    signFace.position.set(
      0,
      height - 0.7,
      depth / 2 + 0.38
    );

    group.add(signFace);
  }

  // Gutters.
  for (const side of [-1, 1]) {
    addCylinder(
      group,
      side * (width / 2 - 0.2),
      height / 2,
      depth / 2 + 0.18,
      0.06,
      0.06,
      height,
      materials.metal,
      8
    );
  }

  addCollider(
    x,
    z,
    width + 0.7,
    depth + 0.7,
    name
  );

  const door = addInteractable({
    type: 'building',
    name,
    description: `Enter ${name}`,
    x,
    z: z + depth / 2 + 1.5,
    radius: 3,
    group,
    sign
  });

  return {
    group,
    door,
    x,
    z,
    width,
    depth,
    height
  };
}

// ============================================================
// BUILDINGS
// ============================================================

let newspaperOffice;
let diner;
let hardwareStore;
let townHall;
let clinic;
let gasStation;
let school;

function buildNewspaperOffice() {
  newspaperOffice = makeBuilding({
    x: -27,
    z: -24,
    width: 16,
    depth: 12,
    height: 8,
    wallMaterial: materials.redBrick,
    name: 'Bellwether Gazette',
    sign: 'The Bellwether Gazette',
    warmWindows: true
  });

  addBox(
    newspaperOffice.group,
    0,
    8.9,
    0,
    17,
    0.35,
    13,
    materials.roofLight
  );

  addBox(
    newspaperOffice.group,
    -5,
    5.5,
    6.15,
    3,
    0.15,
    0.12,
    materials.gold
  );

  addInteractable({
    type: 'clue',
    name: 'Old newspaper',
    description: 'An old newspaper lies near the Gazette entrance.',
    x: -19,
    z: -19,
    radius: 2.5,
    clueId: 'old-newspaper',
    title: 'An old edition',
    text: 'A newspaper from several years ago. The front page has been torn away, but the date is still visible.'
  });
}

function buildDiner() {
  diner = makeBuilding({
    x: 25,
    z: -22,
    width: 15,
    depth: 11,
    height: 6.5,
    wallMaterial: materials.bluePaint,
    name: 'Martha’s Diner',
    sign: 'Martha’s Diner',
    warmWindows: true
  });

  addBox(
    diner.group,
    0,
    6.95,
    0,
    16,
    0.4,
    12,
    materials.roof
  );

  // Awning.
  addBox(
    diner.group,
    0,
    5.2,
    6.2,
    14,
    0.35,
    1.4,
    materials.paper
  );

  for (let i = 0; i < 7; i++) {
    addBox(
      diner.group,
      -6 + i * 2,
      5.2,
      6.95,
      0.12,
      0.36,
      0.12,
      materials.redBrick
    );
  }
}

function buildHardwareStore() {
  hardwareStore = makeBuilding({
    x: -26,
    z: 18,
    width: 14,
    depth: 12,
    height: 7,
    wallMaterial: materials.greenPaint,
    name: 'Miller’s Hardware',
    sign: 'Miller’s Hardware',
    warmWindows: true
  });
}

function buildTownHall() {
  townHall = makeBuilding({
    x: 30,
    z: -72,
    width: 19,
    depth: 14,
    height: 9,
    wallMaterial: materials.oldWhite,
    name: 'Town Hall',
    sign: 'Town Hall',
    warmWindows: true
  });

  addCylinder(
    townHall.group,
    0,
    11,
    0,
    0.18,
    0.18,
    4,
    materials.metal
  );

  addBox(
    townHall.group,
    0,
    13,
    0,
    1.3,
    0.8,
    1.3,
    materials.roof
  );
}

function buildClinic() {
  clinic = makeBuilding({
    x: -29,
    z: -91,
    width: 15,
    depth: 12,
    height: 7,
    wallMaterial: materials.plaster,
    name: 'Bellwether Medical Clinic',
    sign: 'Medical Clinic',
    warmWindows: true
  });

  addBox(
    clinic.group,
    0,
    5.7,
    6.2,
    1.4,
    0.18,
    0.15,
    materials.white
  );

  addBox(
    clinic.group,
    0,
    5.7,
    6.3,
    0.18,
    1.4,
    0.15,
    materials.white
  );
}

function buildGasStation() {
  gasStation = makeBuilding({
    x: 34,
    z: 22,
    width: 17,
    depth: 12,
    height: 6,
    wallMaterial: materials.darkBrick,
    name: 'Bellwether Service Station',
    sign: 'Service Station',
    warmWindows: true
  });

  // Fuel canopy.
  addBox(
    scene,
    34,
    5,
    35,
    20,
    0.4,
    12,
    materials.oldWhite
  );

  for (const x of [25, 43]) {
    for (const z of [30, 40]) {
      addBox(
        scene,
        x,
        2.5,
        z,
        0.3,
        5,
        0.3,
        materials.metal
      );
    }
  }

  // Fuel pumps.
  for (const x of [29, 39]) {
    addBox(
      scene,
      x,
      1.2,
      35,
      1.2,
      2.4,
      1.1,
      materials.white
    );

    addBox(
      scene,
      x,
      1.9,
      35.58,
      0.65,
      0.45,
      0.04,
      materials.black
    );
  }
}

function buildSchool() {
  school = makeBuilding({
    x: 27,
    z: -119,
    width: 23,
    depth: 13,
    height: 7.5,
    wallMaterial: materials.brick,
    name: 'Bellwether School',
    sign: 'Bellwether School',
    warmWindows: false
  });
}

// ============================================================
// INTERIORS
// ============================================================

const interiors = {};

function makeInterior(name, color = 0x3d3934) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const floorMaterial = makeMaterial(color);
  const wallMaterial = makeMaterial(0x777066);
  const ceilingMaterial = makeMaterial(0x4a4642);

  addBox(group, 0, -0.15, 0, 18, 0.3, 18, floorMaterial);
  addBox(group, 0, 4, -9, 18, 8, 0.3, wallMaterial);
  addBox(group, -9, 4, 0, 0.3, 8, 18, wallMaterial);
  addBox(group, 9, 4, 0, 0.3, 8, 18, wallMaterial);
  addBox(group, 0, 8, 0, 18, 0.3, 18, ceilingMaterial);

  const light = new THREE.PointLight(0xffc58a, 1.3, 24);
  light.position.set(0, 6.5, 0);
  group.add(light);

  interiors[name] = group;
  return group;
}

function buildInteriors() {
  const office = makeInterior('office', 0x51483d);

  addBox(office, 0, 1.3, -4, 5.5, 1.5, 2, materials.wood);
  addBox(office, -5, 1, -5, 1.8, 2, 1.8, materials.darkWood);

  for (let i = 0; i < 5; i++) {
    addBox(
      office,
      -7,
      2 + i * 0.65,
      -3,
      0.4,
      0.08,
      4,
      materials.wood
    );
  }

  const dinerRoom = makeInterior('diner', 0x51473e);

  for (const x of [-5, 0, 5]) {
    addCylinder(
      dinerRoom,
      x,
      0.8,
      -3,
      0.85,
      0.85,
      0.15,
      materials.darkWood
      );

    addCylinder(
      dinerRoom,
      x,
      0.4,
      -3,
      0.12,
      0.12,
      0.8,
      materials.metal
    );
  }

  const shop = makeInterior('shop', 0x484b3f);

  for (const x of [-6, -2, 2, 6]) {
    addBox(shop, x, 1.7, -3, 0.5, 3.4, 5, materials.wood);
  }

  const hall = makeInterior('hall', 0x55514a);
  addBox(hall, 0, 1.2, -4, 7, 1.4, 2, materials.wood);

  const medical = makeInterior('clinic', 0x66635c);
  addBox(medical, 0, 1, -4, 5, 1.2, 2, materials.white);
  addBox(medical, 0, 2.2, -4, 5.1, 0.12, 2.1, materials.white);

  const station = makeInterior('station', 0x514d43);
  addBox(station, 0, 1.2, -4, 5, 1.4, 2, materials.wood);
}

// ============================================================
// TREES AND VEGETATION
// ============================================================

function makeTree(x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  scene.add(group);

  addCylinder(
    group,
    0,
    2,
    0,
    0.3,
    0.45,
    4,
    materials.trunk,
    8
  );

  const crownPositions = [
    [0, 5, 0, 2.5],
    [-1.1, 4.3, 0.3, 1.8],
    [1.1, 4.5, -0.2, 2],
    [0.2, 6.1, 0.1, 1.7],
    [-0.5, 5.1, -1, 1.6]
  ];

  for (const [cx, cy, cz, radius] of crownPositions) {
    addSphere(
      group,
      cx,
      cy,
      cz,
      radius,
      Math.random() > 0.5
        ? materials.leaves
        : materials.leavesLight,
      8
    );
  }

  worldObjects.trees.push(group);
}

function buildTrees() {
  for (let z = -140; z < 110; z += 17) {
    makeTree(-17, z + random(-4, 4), random(0.8, 1.2));
    makeTree(17, z + random(-4, 4), random(0.8, 1.2));
  }

  for (let i = 0; i < 35; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;

    makeTree(
      side * random(48, 110),
      random(-145, 110),
      random(0.7, 1.5)
    );
  }
}

// ============================================================
// STREET FURNITURE
// ============================================================

function makeStreetLight(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  addCylinder(
    group,
    0,
    4,
    0,
    0.09,
    0.14,
    8,
    materials.black
  );

  addBox(
    group,
    0.8,
    7.9,
    0,
    1.7,
    0.12,
    0.12,
    materials.black
  );

  const bulb = addSphere(
    group,
    1.55,
    7.8,
    0,
    0.22,
    materials.windowWarm,
    10
  );

  const light = new THREE.PointLight(
    0xffc47d,
    2.1,
    19,
    2
  );

  light.position.set(1.55, 7.5, 0);
  group.add(light);

  worldObjects.streetLights.push({
    light,
    bulb,
    baseIntensity: 2.1,
    offset: random(0, 10)
  });
}

function makeTelephonePole(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  addCylinder(
    group,
    0,
    5,
    0,
    0.16,
    0.22,
    10,
    materials.wood,
    8
  );

  addBox(
    group,
    0,
    9.5,
    0,
    2.2,
    0.15,
    0.2,
    materials.darkWood
  );

  for (const side of [-0.8, 0, 0.8]) {
    addCylinder(
      group,
      side,
      9.8,
      0,
      0.07,
      0.07,
      0.4,
      materials.metal,
      6
    );
  }
}

function buildStreetFurniture() {
  for (const z of [-130, -85, -40, 5, 50, 95]) {
    makeStreetLight(-12.5, z);
    makeStreetLight(12.5, z + 18);
  }

  for (const z of [-120, -50, 20, 90]) {
    makeTelephonePole(-19, z);
    makeTelephonePole(19, z + 12);
  }

  // Benches.
  for (const [x, z] of [[-14, -45], [14, -90], [-14, 55]]) {
    addBox(scene, x, 0.65, z, 2.2, 0.18, 0.6, materials.wood);
    addBox(scene, x, 1.15, z - 0.25, 2.2, 0.9, 0.15, materials.wood);

    for (const side of [-0.8, 0.8]) {
      addBox(scene, x + side, 0.3, z, 0.12, 0.7, 0.12, materials.metal);
    }
  }

  // Rubbish bins.
  for (const [x, z] of [[-12, -18], [13, -25], [-12, 38], [13, -80]]) {
    addCylinder(
      scene,
      x,
      0.65,
      z,
      0.4,
      0.35,
      1.3,
      materials.darkConcrete,
      10
    );

    addCylinder(
      scene,
      x,
      1.34,
      z,
      0.43,
      0.43,
      0.12,
      materials.metal,
      10
    );
  }

  // Road signs.
  addBox(scene, -15, 2.1, -8, 0.12, 4.2, 0.12, materials.metal);
  addBox(scene, -15, 3.7, -8, 2.4, 0.8, 0.15, materials.greenPaint);

  // Parked car.
  makeCar(-18, 12, Math.PI / 2);
  makeCar(18, -55, -Math.PI / 2);
}

function makeCar(x, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  scene.add(group);

  const body = makeMaterial(0x454b50, 0.45, 0.25);
  const glass = materials.glass;

  addBox(group, 0, 0.8, 0, 4.3, 1, 2, body);
  addBox(group, 0, 1.55, -0.1, 2.4, 0.8, 1.7, body);
  addBox(group, 0, 1.58, -0.1, 2.1, 0.58, 1.5, glass);

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const wheel = addCylinder(
        group,
        end * 1.35,
        0.45,
        side * 1.05,
        0.42,
        0.42,
        0.2,
        materials.black,
        12
      );

      wheel.rotation.x = Math.PI / 2;
    }
  }

  addBox(group, 0, 0.85, 2.08, 0.8, 0.2, 0.08, materials.windowWarm);
  addBox(group, 0, 0.85, -2.08, 0.8, 0.2, 0.08, materials.rust);

  addCollider(x, z, 4.5, 2.5, 'Parked car');
}

// ============================================================
// ENVIRONMENTAL DETAILS
// ============================================================

function buildEnvironmentalDetails() {
  // Puddles.
  for (let i = 0; i < 35; i++) {
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(random(0.35, 1.2), 12),
      new THREE.MeshStandardMaterial({
        color: 0x59646b,
        roughness: 0.18,
        metalness: 0.25,
        transparent: true,
        opacity: 0.55
      })
    );

    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(
      random(-7.5, 7.5),
      0.025,
      random(-140, 110)
    );

    puddle.scale.y = random(0.35, 0.8);
    scene.add(puddle);
  }

  // Loose papers.
  for (let i = 0; i < 22; i++) {
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(
        random(0.25, 0.55),
        random(0.3, 0.7)
      ),
      materials.paper
    );

    paper.rotation.x = -Math.PI / 2;
    paper.rotation.z = random(0, Math.PI);
    paper.position.set(
      random(-8, 8),
      0.05,
      random(-140, 110)
    );

    scene.add(paper);
  }

  // Fences near the houses.
  for (const z of [-10, 42, 75]) {
    for (let i = 0; i < 12; i++) {
      addBox(
        scene,
        -44 + i * 1.1,
        0.7,
        z,
        0.12,
        1.4,
        0.12,
        materials.wood
      );
    }

    addBox(scene, -38, 0.45, z, 14, 0.12, 0.12, materials.wood);
    addBox(scene, -38, 1.05, z, 14, 0.12, 0.12, materials.wood);
  }

  // A town sign near the entrance.
  addBox(scene, -31, 2.5, 105, 0.18, 5, 0.18, materials.wood);
  addBox(scene, -27, 2.5, 105, 0.18, 5, 0.18, materials.wood);
  addBox(scene, -29, 4.4, 105, 4.5, 1.4, 0.3, materials.darkWood);

  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 180;

  const signContext = signCanvas.getContext('2d');
  signContext.fillStyle = '#3c493f';
  signContext.fillRect(0, 0, 512, 180);
  signContext.strokeStyle = '#c3b38e';
  signContext.lineWidth = 8;
  signContext.strokeRect(8, 8, 496, 164);

  signContext.fillStyle = '#e0d5b9';
  signContext.textAlign = 'center';
  signContext.font = 'bold 48px Georgia';
  signContext.fillText('BELLWETHER', 256, 72);
  signContext.font = '24px Georgia';
  signContext.fillText('A GOOD PLACE TO CALL HOME', 256, 120);

  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1.4),
    new THREE.MeshBasicMaterial({ map: signTexture })
  );

  signFace.position.set(-29, 4.4, 105.17);
  scene.add(signFace);
}

// ============================================================
// FLASHLIGHT
// ============================================================

function setupFlashlight() {
  flashlight = new THREE.SpotLight(
    0xffe5bd,
    4.5,
    28,
    Math.PI / 7,
    0.42,
    1.5
  );

  flashlight.position.set(0, 0, 0);
  flashlight.castShadow = false;

  flashlightTarget = new THREE.Object3D();
  scene.add(flashlightTarget);

  flashlight.target = flashlightTarget;

  camera.add(flashlight);
  camera.add(flashlightTarget);

  flashlightTarget.position.set(0, 0, -1);
  flashlight.position.set(0, -0.15, 0.05);

  flashlight.visible = true;
}

// ============================================================
// RESIDENT APPEARANCE
// ============================================================


function makeResidentModel(profile) {
  const group = new THREE.Group();

  // Materials.
  const skin = makeMaterial(profile.skin || 0xb58b72);
  const coat = makeMaterial(profile.coat || 0x45464b);
  const trousers = makeMaterial(profile.trousers || 0x303238);
  const hair = makeMaterial(profile.hair || 0x4a3b32);
  const shoes = materials.black;
  const dark = materials.black;

  const name = profile.name.toLowerCase();

  const isChild =
    name === 'oliver' ||
    name === 'maisie';

  const isWoman =
    name.includes('martha') ||
    name.includes('eleanor') ||
    name.includes('lucy') ||
    name.includes('margaret') ||
    name.includes('rachel') ||
    name.includes('june') ||
    name === 'maisie';

  const isDoctor = name.includes('bennett');
  const isNurse = name.includes('rachel');
  const isDeputy = name.includes('thomas');
  const isMayor = name.includes('margaret');
  const isTeacher = name.includes('eleanor');
  const isDinerWorker =
    name.includes('martha') ||
    name.includes('lucy') ||
    name.includes('june');

  const height = isChild ? 0.78 : 1;

  // Small helper for adding properly positioned 3D parts.
  function box(parent, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function sphere(parent, x, y, z, sx, sy, sz, material) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      material
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Body proportions.
  const bodyScale = height;

  // Legs are separate pivot groups so they can swing.
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17 * bodyScale, 1.02 * bodyScale, 0);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17 * bodyScale, 1.02 * bodyScale, 0);
  group.add(rightLeg);

  const legHeight = 0.88 * bodyScale;

  box(
    leftLeg, 0, -legHeight / 2, 0,
    0.24 * bodyScale, legHeight, 0.29 * bodyScale,
    trousers
  );

  box(
    rightLeg, 0, -legHeight / 2, 0,
    0.24 * bodyScale, legHeight, 0.29 * bodyScale,
    trousers
  );

  // Shoes.
  box(
    leftLeg, 0, -legHeight + 0.04, 0.10,
    0.29 * bodyScale, 0.17 * bodyScale, 0.43 * bodyScale,
    shoes
  );

  box(
    rightLeg, 0, -legHeight + 0.04, 0.10,
    0.29 * bodyScale, 0.17 * bodyScale, 0.43 * bodyScale,
    shoes
  );

  // Torso.
  const torsoWidth = isChild ? 0.75 : 0.88;
  const torsoHeight = isChild ? 0.85 : 1.05;

  box(
    group,
    0,
    1.62 * bodyScale,
    0,
    torsoWidth * bodyScale,
    torsoHeight * bodyScale,
    0.43 * bodyScale,
    coat
  );

  // Doctor's white coat details.
  if (isDoctor) {
    const shirt = makeMaterial(0xe5e1d7);

    box(group, 0, 1.64, 0.225, 0.20, 0.91, 0.025, shirt);
    box(group, -0.25, 1.55, 0.232, 0.17, 0.20, 0.025, shirt);
  }

  // Nurse's uniform details.
  if (isNurse) {
    const collar = makeMaterial(0xd8e4e5);
    box(group, 0, 2.02, 0.23, 0.34, 0.10, 0.025, collar);
  }

  // Diner apron.
  if (isDinerWorker) {
    const apron = makeMaterial(0xc6b9a5);

    box(group, 0, 1.49, 0.235, 0.48, 0.69, 0.035, apron);
    box(group, 0, 1.84, 0.26, 0.48, 0.09, 0.035, apron);
  }

  // Mayor's scarf.
  if (isMayor) {
    const scarf = makeMaterial(0x8d6b55);

    box(group, 0, 2.08, 0.02, 0.28, 0.16, 0.48, scarf);
    box(group, 0.13, 1.91, 0.23, 0.11, 0.45, 0.06, scarf);
  }

  // Deputy uniform badge.
  if (isDeputy) {
    const badge = makeMaterial(0xc3a45e);

    const badgeMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 12),
      badge
    );

    badgeMesh.position.set(-0.23, 1.83, 0.23);
    group.add(badgeMesh);
  }

  // Neck.
  box(
    group, 0, 2.20 * bodyScale, 0,
    0.18 * bodyScale, 0.25 * bodyScale, 0.18 * bodyScale,
    skin
  );

  // Head.
  const headY = 2.55 * bodyScale;

  sphere(
    group, 0, headY, 0,
    0.31 * bodyScale,
    0.39 * bodyScale,
    0.30 * bodyScale,
    skin
  );

  // Hair cap.
  if (profile.hairStyle !== 'bald') {
    sphere(
      group, 0, headY + 0.20 * bodyScale, -0.045,
      0.32 * bodyScale,
      0.20 * bodyScale,
      0.31 * bodyScale,
      hair
    );

    // Hair at the back of the head.
    sphere(
      group, 0, headY - 0.03 * bodyScale, -0.21 * bodyScale,
      0.29 * bodyScale,
      0.31 * bodyScale,
      0.13 * bodyScale,
      hair
    );

    // Front fringe.
    box(
      group, 0, headY + 0.09 * bodyScale, 0.255 * bodyScale,
      0.48 * bodyScale,
      0.13 * bodyScale,
      0.08 * bodyScale,
      hair
    );
  }

  // Eleanor's bun.
  if (isTeacher) {
    sphere(
      group, 0, headY + 0.15, -0.30,
      0.15, 0.17, 0.15,
      hair
    );
  }

  // Eyes.
  const eyeMaterial = makeMaterial(0x252321);

  sphere(
    group, -0.115 * bodyScale, headY + 0.015 * bodyScale,
    0.278 * bodyScale,
    0.035 * bodyScale, 0.045 * bodyScale,
    0.025 * bodyScale, eyeMaterial
  );

  sphere(
    group, 0.115 * bodyScale, headY + 0.015 * bodyScale,
    0.278 * bodyScale,
    0.035 * bodyScale, 0.045 * bodyScale,
    0.025 * bodyScale, eyeMaterial
  );

  // Nose.
  sphere(
    group, 0, headY - 0.065 * bodyScale, 0.30 * bodyScale,
    0.045 * bodyScale, 0.055 * bodyScale,
    0.06 * bodyScale, skin
  );

  // Arms also have pivots for walking animation.
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.51 * bodyScale, 2.00 * bodyScale, 0);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.51 * bodyScale, 2.00 * bodyScale, 0);
  group.add(rightArm);

  const armMaterial = coat;

  box(
    leftArm, 0, -0.40 * bodyScale, 0,
    0.21 * bodyScale, 0.79 * bodyScale,
    0.23 * bodyScale, armMaterial
  );

  box(
    rightArm, 0, -0.40 * bodyScale, 0,
    0.21 * bodyScale, 0.79 * bodyScale,
    0.23 * bodyScale, armMaterial
  );

  // Hands.
  sphere(
    leftArm, 0, -0.83 * bodyScale, 0.015,
    0.11 * bodyScale, 0.12 * bodyScale,
    0.11 * bodyScale, skin
  );

  sphere(
    rightArm, 0, -0.83 * bodyScale, 0.015,
    0.11 * bodyScale, 0.12 * bodyScale,
    0.11 * bodyScale, skin
  );

  // Glasses.
  if (profile.glasses) {
    const frame = makeMaterial(0x252525);

    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(
        new THREE.TorusGeometry(
          0.095 * bodyScale,
          0.014 * bodyScale,
          6,
          16
        ),
        frame
      );

      lens.position.set(
        side * 0.115 * bodyScale,
        headY + 0.015 * bodyScale,
        0.29 * bodyScale
      );

      group.add(lens);
    }

    box(
      group, 0, headY + 0.015 * bodyScale,
      0.30 * bodyScale,
      0.09 * bodyScale, 0.025, 0.025, frame
    );
  }

  // Hats.
  if (profile.hat || isDeputy) {
    const hat = makeMaterial(isDeputy ? 0x263442 : 0x393a3c);

    sphere(
      group, 0, headY + 0.29 * bodyScale, 0,
      0.34 * bodyScale, 0.10 * bodyScale,
      0.34 * bodyScale, hat
    );

    box(
      group, 0, headY + 0.25 * bodyScale,
      0.22 * bodyScale,
      0.42 * bodyScale, 0.045, 0.24, hat
    );
  }

  // Daniel's satchel.
  if (name.includes('daniel')) {
    const leather = makeMaterial(0x76543b);

    box(group, 0.58, 1.35, -0.08, 0.30, 0.38, 0.16, leather);
  }

  // Keep the moving parts accessible to the animation function.
  group.userData.walkParts = {
    leftLeg,
    rightLeg,
    leftArm,
    rightArm
  };

  group.userData.walkPhase = Math.random() * Math.PI * 2;

  return group;
}

// ============================================================
// RESIDENT DATA
// ============================================================

const residentProfiles = [
  {
    name: 'Arthur Bell',
    role: 'Editor of the Bellwether Gazette',
    description: 'A tired-looking man in a dark coat',
    x: -27,
    z: -14,
    coat: 0x353a40,
    hair: 0x5b5147,
    glasses: true,
    route: [[-27, -14], [-25, -14], [-27, -14]],
    topics: {
      identity: 'Arthur Bell. Editor. I have been here longer than I care to remember.',
      newspaper: 'The Gazette has served this town for decades. There are gaps in the archive, though. Years that should be there, but are not.',
      evelyn: 'I do not know that name. If I did, I would tell you.',
      town: 'Bellwether is a quiet place. People come and go. It is best not to make too much of it.',
      secrets: 'You have only just arrived. Perhaps give the town a chance before deciding it has secrets.',
      records: 'The newspaper archive is incomplete. I have asked the council about it more than once.',
      default: 'I have a paper to put together. If you have a question, make it a useful one.'
    }
  },
  {
    name: 'Martha Ellis',
    role: 'Owner of Martha’s Diner',
    description: 'A woman standing behind the diner counter',
    x: 25,
    z: -14,
    coat: 0x765a4c,
    hair: 0x8b7964,
    route: [[25, -14], [23, -14], [25, -14]],
    topics: {
      identity: 'Martha Ellis. I have owned this diner for twenty-six years.',
      evelyn: 'Evelyn... I remember someone by that name. She used to sit by the window. Always alone, as far as I could tell.',
      town: 'People here are kind, mostly. But they have a way of keeping things to themselves.',
      family: 'My husband passed some years ago. The diner keeps me occupied.',
      secrets: 'There are things people do not discuss. Not because they are cruel. Sometimes they are frightened.',
      default: 'I am not sure, dear. Have some coffee and tell me what is troubling you.'
    }
  },
  {
    name: 'Frank Miller',
    role: 'Gas station attendant',
    description: 'A broad-shouldered man in a work jacket',
    x: 34,
    z: 29,
    coat: 0x47504d,
    hair: 0x4b4037,
    route: [[34, 29], [32, 29], [34, 29]],
    topics: {
      identity: 'Frank Miller. I keep the station running. Someone has to.',
      evelyn: 'I heard that name once. There was a car on the old Briar Lane road. Came through late, then never came back.',
      town: 'Nothing happens here. That is what people like to say, anyway.',
      vehicle: 'Dark car. Could not tell you the make. It was raining, and I was half asleep.',
      secrets: 'Ask the deputy. He knows more than I do, and he gets paid to pretend otherwise.',
      default: 'Not much to tell you. You need petrol or conversation?'
    }
  },
  {
    name: 'Eleanor Price',
    role: 'Retired schoolteacher',
    description: 'An elderly woman carrying a handbag',
    x: 13,
    z: -99,
    coat: 0x68605b,
    hair: 0xb4aaa0,
    glasses: true,
    route: [[13, -99], [15, -99], [13, -99]],
    topics: {
      identity: 'Eleanor Price. I taught at the school for thirty-eight years.',
      evelyn: 'I taught a girl named Evelyn. A quiet child. Bright, too. I remember the name, but I cannot quite picture her face.',
      school: 'The old class photographs are kept in the school archive. I wonder if they are still there.',
      photograph: 'There was a class photograph. I remember standing at the back, beside the window.',
      town: 'A town is made of its people. It is strange when the people become difficult to remember.',
      default: 'I am sorry, dear. My memory is not what it used to be.'
    }
  },
  {
    name: 'Daniel Reed',
    role: 'Town records clerk',
    description: 'A nervous man with a leather satchel',
    x: 30,
    z: -64,
    coat: 0x4d5159,
    hair: 0x443b35,
    glasses: true,
    route: [[30, -64], [32, -64], [30, -64]],
    topics: {
      identity: 'Daniel Reed. I manage the municipal records. Births, property, permits. All the exciting things.',
      evelyn: 'I cannot find that name in the current register. It is possible the records are incomplete.',
      records: 'Some files have been amended. The dates do not always match the original entries.',
      documents: 'I would need authorisation to show you older records. The mayor is rather particular about that.',
      town: 'Everything is documented. At least, it is supposed to be.',
      default: 'I would rather not speculate. There are procedures for these things.'
    }
  },
  {
    name: 'Lucy Harris',
    role: 'Waitress at Martha’s Diner',
    description: 'A young woman in a faded cardigan',
    x: 20,
    z: -18,
    coat: 0x6b625d,
    hair: 0x4a3027,
    route: [[20, -18], [22, -18], [20, -18]],
    topics: {
      identity: 'Lucy Harris. I work here. Martha says I talk too much, but she keeps me around.',
      evelyn: 'I was younger, but I remember people arguing. A man and a woman. Near the diner, one evening.',
      argument: 'I could not hear every word. I remember the woman saying she wanted to leave.',
      martha: 'Martha knows more than she lets on. She notices everything.',
      town: 'It is boring here until it is not. Then everyone pretends nothing happened.',
      default: 'I might know something. Depends what you are asking.'
    }
  },
  {
    name: 'Mayor Margaret Whitmore',
    role: 'Mayor of Bellwether',
    description: 'A composed woman in an immaculate coat',
    x: 30,
    z: -63,
    coat: 0x343d48,
    hair: 0x8b8175,
    glasses: false,
    route: [[30, -63], [28, -63], [30, -63]],
    topics: {
      identity: 'Margaret Whitmore. Mayor of Bellwether.',
      evelyn: 'I am afraid I cannot help you with that name. The town has many former residents.',
      records: 'Municipal records are maintained carefully. If something is missing, there will be a reason.',
      town: 'Bellwether is a close community. We value stability and privacy.',
      secrets: 'I would caution you against confusing local gossip with evidence.',
      default: 'I have a great many responsibilities. I hope you understand.'
    }
  },
  {
    name: 'Deputy Thomas Hale',
    role: 'Deputy sheriff',
    description: 'A uniformed deputy standing near the town hall',
    x: 38,
    z: -65,
    coat: 0x303d4b,
    hair: 0x403a35,
    route: [[38, -65], [40, -65], [38, -65]],
    topics: {
      identity: 'Deputy Thomas Hale. What can I do for you?',
      evelyn: 'I do not discuss old cases with visitors.',
      police: 'There was a report. That is all I can say without a formal request.',
      report: 'The original report is not in the active case files. I kept a copy of something, though.',
      town: 'My job is to keep the peace. I would prefer you did not disturb it.',
      default: 'If you have a concern, put it in writing.'
    }
  },
  {
    name: 'Dr. Samuel Bennett',
    role: 'Town doctor',
    description: 'A doctor in a pale coat',
    x: -29,
    z: -84,
    coat: 0xb3b4ae,
    hair: 0x77736c,
    glasses: true,
    route: [[-29, -84], [-27, -84], [-29, -84]],
    topics: {
      identity: 'Samuel Bennett. I have practised medicine here for many years.',
      evelyn: 'I remember a patient with that name. I cannot discuss medical details.',
      medical: 'Some old medical records contain inconsistencies. I have never been able to explain them.',
      records: 'Patient records are confidential. I would not want you to mistake an incomplete file for proof of anything.',
      town: 'People here are not always comfortable asking for help.',
      default: 'I am afraid I cannot discuss that.'
    }
  },
  {
    name: 'Nurse Rachel Cole',
    role: 'Nurse at the medical clinic',
    description: 'A nurse in a blue uniform',
    x: -25,
    z: -85,
    coat: 0x526d79,
    hair: 0x3e332e,
    route: [[-25, -85], [-23, -85], [-25, -85]],
    topics: {
      identity: 'Rachel Cole. I work with Dr. Bennett at the clinic.',
      evelyn: 'I remember a woman who came in several times. She seemed frightened. I wrote something down at the time.',
      notes: 'I kept a private notebook. It is at home. I was not sure what else to do.',
      clinic: 'People come here when they have nowhere else to go. Sometimes they leave without telling anyone why.',
      default: 'I wish I could be more helpful.'
    }
  },
  {
    name: 'June Parker',
    role: 'Diner waitress',
    description: 'A young woman with a notebook',
    x: 28,
    z: -18,
    coat: 0x6b554e,
    hair: 0x49342c,
    route: [[28, -18], [29, -18], [28, -18]],
    topics: {
      identity: 'June Parker. I work the evening shift.',
      photograph: 'I found an old photograph behind one of the booths. I did not recognise everyone in it.',
      evelyn: 'There was a name on the back. Evelyn Shaw. I thought it was odd that nobody wanted it.',
      martha: 'Martha told me to leave the photograph alone. That only made me more curious.',
      default: 'I am still figuring out what I know.'
    }
  },
  {
    name: 'Oliver',
    role: 'Schoolchild',
    description: 'A boy in a red jumper',
    x: 24,
    z: -111,
    coat: 0x8b4c42,
    hair: 0x4a352b,
    route: [[24, -111], [25, -111], [24, -111]],
    topics: {
      identity: 'Oliver. I go to the school. I am not supposed to talk to strangers.',
      briar: 'I saw a light near Briar Lane. It was moving between the trees.',
      light: 'It looked like a torch. But it was too high up, like someone was carrying it.',
      default: 'I do not know. Maisie might know.'
    }
  },
  {
    name: 'Maisie',
    role: 'Schoolchild',
    description: 'A quiet girl holding a schoolbook',
    x: 29,
    z: -111,
    coat: 0x6a7180,
    hair: 0x6c4f3e,
    route: [[29, -111], [30, -111], [29, -111]],
    topics: {
      identity: 'I am Maisie.',
      briar: 'Oliver thinks he saw someone near Briar Lane. I saw a light too, but it was not a torch.',
      light: 'It was in a house. A house that is supposed to be empty.',
      house: 'The old house at the end of Briar Lane. Nobody goes there.',
      default: 'I do not like talking about it.'
    }
  }
];

function makeResident(profile) {
  const group = makeResidentModel(profile);
  group.position.set(profile.x, 0, profile.z);
  scene.add(group);

  const resident = {
    name: profile.name,
    role: profile.role,
    description: profile.description,
    profile,
    group,
    route: profile.route || [[profile.x, profile.z]],
    routeIndex: 0,
    wait: random(1, 4),
    trust: 0,
    knownName: false,
    topicsAsked: new Set(),
    lastTopic: null,
    lastReply: null,
    introduced: false
  };

  residents.push(resident);

  addInteractable({
    type: 'resident',
    name: profile.name,
    description: profile.description,
    x: profile.x,
    z: profile.z,
    radius: 3.4,
    resident
  });

  return resident;
}

function buildResidents() {
  for (const profile of residentProfiles) {
    makeResident(profile);
  }
}

// ============================================================
// STORY CLUES
// ============================================================

function buildClues() {
  const clues = [
    {
      name: 'Torn newspaper',
      x: -18,
      z: -19,
      clueId: 'torn-newspaper',
      title: 'A missing front page',
      text: 'The newspaper is dated several years ago. The front page has been carefully removed. The remaining pages contain no mention of Evelyn Shaw.'
    },
    {
      name: 'Old photograph',
      x: 15,
      z: -102,
      clueId: 'class-photograph',
      title: 'The class photograph',
      text: 'A faded school photograph. One face has been scratched away. On the back, in faded ink, someone has written: Evelyn Shaw.'
    },
    {
      name: 'Municipal file',
      x: 36,
      z: -67,
      clueId: 'municipal-file',
      title: 'An altered record',
      text: 'A municipal file contains a page where the paper has been replaced. The dates on the surrounding pages do not match.'
    },
    {
      name: 'Photograph behind the diner',
      x: 18,
      z: -27,
      clueId: 'diner-photograph',
      title: 'A photograph',
      text: 'A photograph of a woman sitting alone in the diner. On the back: Evelyn Shaw, winter 1998.'
    },
    {
      name: 'Old report',
      x: 42,
      z: -70,
      clueId: 'old-report',
      title: 'A deputy’s copy',
      text: 'A copy of an old police report. The final page is missing, but a handwritten note mentions Briar Lane.'
    }
  ];

  for (const clue of clues) {
    const object = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.035, 0.55),
      materials.paper
    );

    object.position.set(clue.x, 0.12, clue.z);
    object.rotation.x = -Math.PI / 2;
    object.rotation.z = random(-0.3, 0.3);
    object.castShadow = true;
    scene.add(object);

    addInteractable({
      type: 'clue',
      ...clue,
      radius: 2.3
    });
  }
}

// ============================================================
// INTERIOR ENTRY AND EXIT
// ============================================================

function getInteriorName(buildingName) {
  const map = {
    'Bellwether Gazette': 'office',
    'Martha’s Diner': 'diner',
    'Miller’s Hardware': 'shop',
    'Town Hall': 'hall',
    'Bellwether Medical Clinic': 'clinic',
    'Bellwether Service Station': 'station'
  };

  return map[buildingName] || null;
}

function enterBuilding(buildingName) {
  const interiorName = getInteriorName(buildingName);
  if (!interiorName || !interiors[interiorName]) {
    showMessage(
      buildingName,
      'The door is locked. You cannot go inside just yet.'
    );
    return;
  }

  playerPositionBeforeInterior = camera.position.clone();
  insideBuilding = true;

  for (const name in interiors) {
    interiors[name].visible = name === interiorName;
  }

  camera.position.set(0, 1.7, 5.8);
  yaw = Math.PI;
  pitch = 0;
  camera.rotation.set(0, yaw, 0, 'YXZ');

  colliders.push({
    x: 0,
    z: -9,
    width: 18,
    depth: 0.5,
    interior: true
  });

  addInteractable({
    type: 'exit',
    name: 'Exit',
    description: 'Leave the building',
    x: 0,
    z: 7,
    radius: 3
  });

  showMessage(
    buildingName,
    'The door closes behind you. The room is quiet.'
  );
}

function exitBuilding() {
  if (!insideBuilding || !playerPositionBeforeInterior) return;

  insideBuilding = false;

  for (const name in interiors) {
    interiors[name].visible = false;
  }

  camera.position.copy(playerPositionBeforeInterior);
  playerPositionBeforeInterior = null;

  for (let i = interactables.length - 1; i >= 0; i--) {
    if (interactables[i].type === 'exit') {
      interactables.splice(i, 1);
    }
  }

  for (let i = colliders.length - 1; i >= 0; i--) {
    if (colliders[i].interior) {
      colliders.splice(i, 1);
    }
  }

  showMessage(
    'Bellwether',
    'You step back out into the cold evening air.'
  );
}

// ============================================================
// CHARACTER DIALOGUE
// ============================================================

function getTopic(question) {
  const q = question.toLowerCase();

  const patterns = [
    ['identity', ['who are you', 'your name', 'what is your name', 'introduce yourself', 'who am i speaking']],
    ['evelyn', ['evelyn', 'shaw', 'missing woman', 'missing person', 'the woman']],
    ['newspaper', ['newspaper', 'gazette', 'edition', 'article', 'paper', 'archive']],
    ['records', ['record', 'file', 'document', 'register', 'archive', 'paperwork']],
    ['photograph', ['photo', 'photograph', 'picture', 'class photo', 'image']],
    ['school', ['school', 'teacher', 'student', 'class', 'pupil']],
    ['town', ['town', 'bellwether', 'people', 'residents', 'community']],
    ['family', ['family', 'husband', 'wife', 'children', 'parents']],
    ['secrets', ['secret', 'hiding', 'lie', 'lying', 'truth', 'cover up']],
    ['police', ['police', 'deputy', 'sheriff', 'case', 'investigation']],
    ['report', ['report', 'incident', 'statement', 'official record']],
    ['medical', ['doctor', 'medical', 'clinic', 'patient', 'hospital', 'health']],
    ['notes', ['notebook', 'notes', 'diary', 'writing']],
    ['argument', ['argument', 'fight', 'shouting', 'heard', 'conversation']],
    ['vehicle', ['car', 'vehicle', 'van', 'truck', 'road']],
    ['briar', ['briar', 'lane', 'old road', 'woods', 'forest']],
    ['light', ['light', 'torch', 'flash', 'glowing']],
    ['martha', ['martha', 'diner owner']],
    ['personal', ['you', 'yourself', 'feel', 'think', 'believe']]
  ];

  for (const [topic, words] of patterns) {
    if (words.some(word => q.includes(word))) {
      return topic;
    }
  }

  if (
    q.trim() === 'why' ||
    q.includes('tell me more') ||
    q.includes('what happened') ||
    q.includes('how do you know') ||
    q.includes('go on') ||
    q.includes('explain')
  ) {
    return 'followup';
  }

  return 'default';
}

function getResidentReply(resident, question) {
  const profile = resident.profile;
  const q = question.toLowerCase().trim();

  const greetings = ['hello', 'hi', 'good morning', 'good evening', 'hey'];
  if (greetings.some(word => q === word || q.startsWith(word + ' '))) {
    return resident.introduced
      ? 'Hello again. What did you want to ask?'
      : getFirstMeeting(resident);
  }

  const topic = getTopic(question);

  if (topic === 'followup' && resident.lastTopic) {
    const story = profile.topics[resident.lastTopic];

    if (story) {
      return story + ' I am not sure what else I can add.';
    }
  }

  if (topic === 'personal') {
    return 'That is a rather personal question. Why do you ask?';
  }

  let reply = profile.topics[topic];

  if (!reply) {
    reply = profile.topics.default ||
      'I am not sure I can help you with that.';
  }

  if (resident.topicsAsked.has(topic) && topic !== 'default') {
    const alternatives = [
      'I have already told you what I know about that.',
      'I am afraid I have nothing more to add.',
      'That is all I can remember at the moment.'
    ];

    reply += ' ' + alternatives[
      resident.topicsAsked.size % alternatives.length
    ];
  }

  resident.topicsAsked.add(topic);
  resident.lastTopic = topic;
  resident.lastReply = reply;
  resident.trust += 1;

  if (topic === 'identity') {
    resident.knownName = true;
  }

  // Story progression.
  if (topic === 'evelyn' && resident.name === 'Martha Ellis') {
    objective = 'Find out who Evelyn Shaw was.';
    updateObjective();
  }

  if (topic === 'photograph' && resident.name === 'Eleanor Price') {
    discoverClue(
      'class-photograph',
      'The class photograph',
      'Eleanor remembers a photograph of her former pupils. One face may belong to Evelyn Shaw.'
    );
  }

  if (topic === 'report' && resident.name === 'Deputy Thomas Hale') {
    discoverClue(
      'old-report',
      'A deputy’s copy',
      'The deputy admits that he kept a copy of an old report mentioning Briar Lane.'
    );
  }

  return reply;
}

function getFirstMeeting(resident) {
  const firstMeetings = {
    'Arthur Bell': 'You must be the new reporter. Arthur Bell. Come in. I have been expecting you.',
    'Martha Ellis': 'Coffee? Sorry, force of habit. Martha Ellis. You look like you could use some.',
    'Frank Miller': 'Frank Miller. Need something? The shop is open, if that is what you are wondering.',
    'Eleanor Price': 'Eleanor Price. You are new here. I do not believe I have seen you before.',
    'Daniel Reed': 'Daniel Reed. Town records. Car trouble? No? Then what brings you over here?',
    'Lucy Harris': 'Lucy Harris. Hello. Are you new? You do not look like you live around here.',
    'Mayor Margaret Whitmore': 'Margaret Whitmore. Welcome to Bellwether. I hope you find your stay pleasant.',
    'Deputy Thomas Hale': 'Thomas Hale. Deputy sheriff. Evening. Everything all right?',
    'Dr. Samuel Bennett': 'Samuel Bennett. The town doctor. Good evening. Are you looking for the clinic?',
    'Nurse Rachel Cole': 'Rachel Cole. I work at the clinic. Hello. Are you feeling quite all right?',
    'June Parker': 'June Parker. Hi. You look lost. Can I help?',
    'Oliver': 'I am Oliver. Are you the person who has just moved here?',
    'Maisie': 'Maisie. You are new, aren’t you?'
  };

  resident.introduced = true;
  resident.knownName = true;

  return firstMeetings[resident.name] || 'Hello. Can I help you?';
}

function getResidentTitle(resident) {
  if (resident.knownName) {
    return resident.name;
  }

  return resident.description;
}

// ============================================================
// DIALOGUE CAMERA
// ============================================================

function moveCameraToResident(resident) {
  if (dialogueCameraFrame) {
    cancelAnimationFrame(dialogueCameraFrame);
  }

  dialogueCameraOriginal = {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone()
  };

  const target = resident.group.position.clone();
  const direction = new THREE.Vector3(
    Math.sin(yaw),
    0,
    -Math.cos(yaw)
  );

  const desiredPosition = target.clone().add(
    direction.multiplyScalar(2.5)
  );

  desiredPosition.y = 2.1;

  const lookTarget = target.clone();
  lookTarget.y = 2.3;

  const desiredQuaternion = new THREE.Quaternion();

  const temporaryCamera = new THREE.Object3D();
  temporaryCamera.position.copy(desiredPosition);
  temporaryCamera.lookAt(lookTarget);
  desiredQuaternion.copy(temporaryCamera.quaternion);

  const startPosition = camera.position.clone();
  const startQuaternion = camera.quaternion.clone();
  const startTime = performance.now();
  const duration = 450;

  function animateCamera() {
    const elapsed = performance.now() - startTime;
    const t = clamp(elapsed / duration, 0, 1);
    const smooth = t * t * (3 - 2 * t);

    camera.position.lerpVectors(
      startPosition,
      desiredPosition,
      smooth
    );

    camera.quaternion.slerpQuaternions(
      startQuaternion,
      desiredQuaternion,
      smooth
    );

    if (t < 1) {
      dialogueCameraFrame = requestAnimationFrame(animateCamera);
    } else {
      dialogueCameraFrame = null;
    }
  }

  animateCamera();
}

function restoreDialogueCamera() {
  if (!dialogueCameraOriginal) return;

  if (dialogueCameraFrame) {
    cancelAnimationFrame(dialogueCameraFrame);
    dialogueCameraFrame = null;
  }

  const originalPosition = dialogueCameraOriginal.position.clone();
  const originalQuaternion = dialogueCameraOriginal.quaternion.clone();

  const startPosition = camera.position.clone();
  const startQuaternion = camera.quaternion.clone();
  const startTime = performance.now();
  const duration = 400;

  function animateRestore() {
    const elapsed = performance.now() - startTime;
    const t = clamp(elapsed / duration, 0, 1);
    const smooth = t * t * (3 - 2 * t);

    camera.position.lerpVectors(
      startPosition,
      originalPosition,
      smooth
    );

    camera.quaternion.slerpQuaternions(
      startQuaternion,
      originalQuaternion,
      smooth
    );

    if (t < 1) {
      dialogueCameraFrame = requestAnimationFrame(animateRestore);
    } else {
      dialogueCameraOriginal = null;
      dialogueCameraFrame = null;

      if (started && !journalOpen && !insideBuilding) {
        renderer.domElement.requestPointerLock();
      }
    }
  }

  animateRestore();
}

// ============================================================
// DIALOGUE INTERFACE
// ============================================================

function openResidentDialogue(resident) {
  if (dialogueOpen) return;

  dialogueOpen = true;
  currentResident = resident;
  dialogueHistory = [];

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  moveCameraToResident(resident);

  const firstLine = resident.introduced
    ? 'You approach ' + resident.name + '.'
    : getFirstMeeting(resident);

  currentMessage = {
    title: getResidentTitle(resident),
    text: firstLine
  };

  renderDialogue();
}

function respondToResident(question) {
  if (!currentResident || !question.trim()) return;

  const reply = getResidentReply(currentResident, question);

  dialogueHistory.push({
    question,
    reply
  });

  currentMessage = {
    title: getResidentTitle(currentResident),
    text: `You: ${question}\n\n${getResidentTitle(currentResident)}: ${reply}`
  };

  renderDialogue();
}

function closeDialogue() {
  dialogueOpen = false;
  currentResident = null;
  currentMessage = null;

  const panel = document.getElementById('dialogue-panel');

  if (panel) {
    panel.style.display = 'none';
  }

  restoreDialogueCamera();
}

function renderDialogue() {
  const panel = document.getElementById('dialogue-panel');
  if (!panel || !currentMessage) return;

  panel.style.display = 'flex';

  const title = document.getElementById('dialogue-title');
  const text = document.getElementById('dialogue-text');
  const input = document.getElementById('conversation-input');

  title.textContent = currentMessage.title;
  text.textContent = currentMessage.text;

  input.value = '';
  input.focus();
}

// ============================================================
// CLUE DISCOVERY
// ============================================================

function discoverClue(id, title, text) {
  if (discoveredClues.includes(id)) return;

  discoveredClues.push(id);

  addJournalEntry(title, text);

  showMessage(
    'Clue discovered',
    `${title}\n\n${text}\n\nThis has been added to your journal.`
  );

  if (discoveredClues.length === 1) {
    objective = 'Speak to the residents of Bellwether.';
  } else if (discoveredClues.length >= 3) {
    objective = 'Find out what happened to Evelyn Shaw.';
    currentChapter = 'The People Who Live Here';
  }

  updateObjective();
}

// ============================================================
// MESSAGE SYSTEM
// ============================================================

function showMessage(title, text) {
  const panel = document.getElementById('message-panel');
  const heading = document.getElementById('message-title');
  const body = document.getElementById('message-text');

  if (!panel || !heading || !body) return;

  heading.textContent = title;
  body.textContent = text;
  panel.style.display = 'flex';
}

function closeMessage() {
  const panel = document.getElementById('message-panel');

  if (panel) {
    panel.style.display = 'none';
  }

  if (started && !dialogueOpen && !journalOpen && !insideBuilding) {
    renderer.domElement.requestPointerLock();
  }
}

// ============================================================
// JOURNAL
// ============================================================

function toggleJournal() {
  if (dialogueOpen) return;

  journalOpen = !journalOpen;

  const panel = document.getElementById('journal-panel');

  if (journalOpen) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    panel.style.display = 'flex';
    updateJournal();
  } else {
    panel.style.display = 'none';

    if (started && !insideBuilding) {
      renderer.domElement.requestPointerLock();
    }
  }
}

function updateJournal() {
  const list = document.getElementById('journal-entries');
  if (!list) return;

  list.innerHTML = '';

  if (journalEntries.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'Your journal is empty.';
    list.appendChild(empty);
    return;
  }

  for (const entry of journalEntries) {
    const article = document.createElement('article');
    article.className = 'journal-entry';

    const heading = document.createElement('h3');
    heading.textContent = entry.title;

    const paragraph = document.createElement('p');
    paragraph.textContent = entry.text;

    const date = document.createElement('small');
    date.textContent = `Day ${entry.day}`;

    article.appendChild(heading);
    article.appendChild(paragraph);
    article.appendChild(date);

    list.appendChild(article);
  }
}

// ============================================================
// INTERACTION
// ============================================================

function nearestInteraction() {
  let nearest = null;
  let nearestDistance = Infinity;

  for (const item of interactables) {
    let x = item.x;
    let z = item.z;

    if (item.resident) {
      x = item.resident.group.position.x;
      z = item.resident.group.position.z;
    }

    const distance = Math.hypot(
      camera.position.x - x,
      camera.position.z - z
    );

    if (distance < item.radius && distance < nearestDistance) {
      nearest = item;
      nearestDistance = distance;
    }
  }

  return nearest;
}

function interact() {
  const item = nearestInteraction();

  if (!item) return;

  if (item.type === 'resident') {
    openResidentDialogue(item.resident);
    return;
  }

  if (item.type === 'building') {
    enterBuilding(item.name);
    return;
  }

  if (item.type === 'exit') {
    exitBuilding();
    return;
  }

  if (item.type === 'clue') {
    discoverClue(
      item.clueId,
      item.title,
      item.text
    );

    item.radius = 0;
    return;
  }
}

function updatePrompt() {
  const prompt = document.getElementById('interaction-prompt');
  if (!prompt) return;

  const item = nearestInteraction();

  if (!item || dialogueOpen || journalOpen) {
    prompt.style.display = 'none';
    return;
  }

  prompt.style.display = 'block';
  prompt.textContent = `[E] ${item.description || item.name}`;
}

// ============================================================
// COLLISION AND MOVEMENT
// ============================================================

function canMoveTo(x, z) {
  if (
    x < town.bounds.minX ||
    x > town.bounds.maxX ||
    z < town.bounds.minZ ||
    z > town.bounds.maxZ
  ) {
    return false;
  }

  for (const collider of colliders) {
    const closestX = clamp(
      x,
      collider.x - collider.width / 2,
      collider.x + collider.width / 2
    );

    const closestZ = clamp(
      z,
      collider.z - collider.depth / 2,
      collider.z + collider.depth / 2
    );

    const dx = x - closestX;
    const dz = z - closestZ;

    if (Math.hypot(dx, dz) < town.playerRadius) {
      return false;
    }
  }

  return true;
}

function updateMovement(delta) {
  if (
    !started ||
    dialogueOpen ||
    journalOpen ||
    !pointerLocked
  ) {
    return;
  }

  const forward = new THREE.Vector3(
    -Math.sin(yaw),
    0,
    -Math.cos(yaw)
  );

  const right = new THREE.Vector3(
    Math.cos(yaw),
    0,
    -Math.sin(yaw)
  );

  const movement = new THREE.Vector3();

  if (keys.KeyW || keys.ArrowUp) movement.add(forward);
  if (keys.KeyS || keys.ArrowDown) movement.sub(forward);
  if (keys.KeyD || keys.ArrowRight) movement.add(right);
  if (keys.KeyA || keys.ArrowLeft) movement.sub(right);

  if (movement.lengthSq() > 0) {
    movement.normalize();

    const speed = town.playerSpeed *
      (keys.ShiftLeft || keys.ShiftRight ? 1.55 : 1);

    const nextX = camera.position.x + movement.x * speed * delta;
    const nextZ = camera.position.z + movement.z * speed * delta;

    if (canMoveTo(nextX, camera.position.z)) {
      camera.position.x = nextX;
    }

    if (canMoveTo(camera.position.x, nextZ)) {
      camera.position.z = nextZ;
    }
  }

  // Jump.
  if (keys.Space && isOnGround) {
    velocityY = 5.3;
    isOnGround = false;
  }

  if (!isOnGround) {
    velocityY -= 14 * delta;
    camera.position.y += velocityY * delta;

    if (camera.position.y <= 1.7) {
      camera.position.y = 1.7;
      velocityY = 0;
      isOnGround = true;
    }
  }
}

// ============================================================
// RESIDENT MOVEMENT
// ============================================================


function updateResidents(delta) {
  for (const resident of residents) {
    const group = resident.group;
    const parts = group.userData.walkParts;

    if (!parts) continue;

    // Initialise movement animation state.
    if (resident.walkTime === undefined) {updateResidents
      resident.walkTime = group.userData.walkPhase || 0;
    }

    if (resident.wait === undefined) {
      resident.wait = 0;
    }

    if (resident.route.length < 2) {
      // Gentle idle movement.
      group.position.y = Math.sin(
        resident.walkTime * 1.5
      ) * 0.025;

      continue;
    }

    resident.wait -= delta;

    if (resident.wait > 0) {
      // Stop walking while waiting.
      group.position.y = 0;

      parts.leftLeg.rotation.x = 0;
      parts.rightLeg.rotation.x = 0;
      parts.leftArm.rotation.x = 0;
      parts.rightArm.rotation.x = 0;

      continue;
    }

    const target = resident.route[resident.routeIndex];

    const dx = target[0] - group.position.x;
    const dz = target[1] - group.position.z;

    const distance = Math.sqrt(dx * dx + dz * dz);

    // Reached the destination.
    if (distance < 0.35) {
      resident.routeIndex =
        (resident.routeIndex + 1) % resident.route.length;

      resident.wait = random(2, 6);

      group.position.x = target[0];
      group.position.z = target[1];

      continue;
    }

    // Direction of travel.
    const directionX = dx / distance;
    const directionZ = dz / distance;

    // Different residents walk at slightly different speeds.
    const speed = resident.profile.name === 'Oliver' ||
                  resident.profile.name === 'Maisie'
      ? 0.85
      : 0.65;

    const movement = Math.min(speed * delta, distance);

    group.position.x += directionX * movement;
    group.position.z += directionZ * movement;

    // Face the direction of travel.
    group.rotation.y = Math.atan2(directionX, directionZ);

    // Animate the legs and arms.
    resident.walkTime += delta * 8;

    const swing = Math.sin(resident.walkTime) * 0.42;

    parts.leftLeg.rotation.x = swing;
    parts.rightLeg.rotation.x = -swing;

    parts.leftArm.rotation.x = -swing * 0.65;
    parts.rightArm.rotation.x = swing * 0.65;

    // Slight body movement while walking.
    group.position.y = Math.abs(
      Math.sin(resident.walkTime * 2)
    ) * 0.035;
  }
}

// ============================================================
// ATMOSPHERIC ANIMATION
// ============================================================

function updateAtmosphere(delta) {
  town.time += delta;

  // Streetlight flicker.
  for (const item of worldObjects.streetLights) {
    const flicker = Math.sin(
      town.time * 5 + item.offset
    ) * 0.08;

    const occasionalFlicker =
      Math.sin(town.time * 17 + item.offset) > 0.97
        ? 0.45
        : 1;

    item.light.intensity =
      item.baseIntensity * (1 + flicker) * occasionalFlicker;
  }

  // Gentle window light variation.
  for (let i = 0; i < worldObjects.windows.length; i++) {
    const light = worldObjects.windows[i];

    light.intensity =
      1.1 + Math.sin(town.time * 0.3 + i) * 0.12;
  }
}

// ============================================================
// UI CREATION
// ============================================================

function createInterface() {
  const game = document.getElementById('game');

  game.innerHTML = '';
  game.style.position = 'fixed';
  game.style.inset = '0';
  game.style.width = '100%';
  game.style.height = '100%';
  game.style.minHeight = '0';
  game.style.padding = '0';
  game.style.display = 'block';
  game.style.overflow = 'hidden';
  game.style.background = '#111820';

  const style = document.createElement('style');

  style.textContent = `
    #game canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    .game-overlay {
      position: fixed;
      inset: 0;
      z-index: 20;
      pointer-events: none;
      color: #e9e1d2;
      font-family: Georgia, serif;
    }

    #title-screen {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 30px;
      background:
        linear-gradient(rgba(9,14,20,.45), rgba(9,14,20,.92)),
        radial-gradient(ellipse at center, #46505b, #111820 75%);
      text-align: center;
    }

    #title-screen h1 {
      max-width: 900px;
      margin: 0 0 25px;
      color: #e3d6bf;
      font: 38px Georgia, serif;
      letter-spacing: 7px;
      line-height: 1.5;
      text-shadow: 0 4px 25px #000;
    }

    #title-screen p {
      max-width: 600px;
      color: #c1b8aa;
      font: italic 18px Georgia, serif;
      line-height: 1.7;
    }

    .game-button {
      margin-top: 35px;
      padding: 15px 35px;
      border: 1px solid #a18b69;
      background: rgba(39,35,31,.88);
      color: #e8d8bc;
      font: 13px Georgia, serif;
      letter-spacing: 4px;
      cursor: pointer;
      transition: background .2s, border-color .2s;
    }

    .game-button:hover {
      background: #67553e;
      border-color: #e0c69b;
    }

    #hud {
      position: fixed;
      inset: 0;
      z-index: 30;
      pointer-events: none;
    }

    #objective-box {
      position: absolute;
      top: 28px;
      left: 30px;
      max-width: 320px;
      padding: 14px 18px;
      border-left: 2px solid #b79b70;
      background: rgba(12,17,22,.65);
      color: #e4d8c5;
      font: 14px Georgia, serif;
      line-height: 1.6;
    }

    #objective-label {
      display: block;
      margin-bottom: 6px;
      color: #bda47e;
      font: 10px Arial, sans-serif;
      letter-spacing: 3px;
      text-transform: uppercase;
    }

    #chapter-label {
      position: absolute;
      top: 30px;
      right: 30px;
      color: #c9c0b3;
      font: 11px Arial, sans-serif;
      letter-spacing: 3px;
      text-transform: uppercase;
      text-align: right;
    }

    #interaction-prompt {
      position: absolute;
      bottom: 14%;
      left: 50%;
      transform: translateX(-50%);
      display: none;
      padding: 10px 17px;
      background: rgba(12,16,20,.8);
      border: 1px solid #88775d;
      color: #e5d7bf;
      font: 13px Georgia, serif;
      white-space: nowrap;
    }

    #crosshair {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: rgba(239,229,210,.75);
      transform: translate(-50%,-50%);
    }

    #controls-hint {
      position: absolute;
      bottom: 22px;
      left: 25px;
      color: rgba(224,215,200,.65);
      font: 10px Arial, sans-serif;
      letter-spacing: 1px;
      line-height: 1.9;
    }

    #journal-panel,
    #dialogue-panel,
    #message-panel {
      position: fixed;
      inset: 0;
      z-index: 80;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 25px;
      background: rgba(5,8,12,.82);
      pointer-events: auto;
    }

    .paper-panel {
      width: min(760px, 100%);
      max-height: 82vh;
      overflow-y: auto;
      padding: 35px;
      background: #d3c7ae;
      color: #292723;
      border: 7px solid #463c32;
      box-shadow: 0 20px 70px #000a;
    }

    .paper-panel h2 {
      margin: 0 0 20px;
      color: #41382f;
      font: 28px Georgia, serif;
    }

    .paper-panel p {
      color: #38332d;
      font: 16px Georgia, serif;
      line-height: 1.8;
      white-space: pre-wrap;
    }

    .paper-panel button {
      margin-top: 22px;
      padding: 10px 20px;
      background: #453b32;
      color: #e8dcc5;
      border: 1px solid #88765e;
      font: 12px Arial, sans-serif;
      letter-spacing: 2px;
      cursor: pointer;
    }

    .journal-entry {
      padding: 15px 0;
      border-bottom: 1px solid #a99d88;
    }

    .journal-entry h3 {
      margin: 0 0 8px;
      color: #4b4035;
      font: bold 18px Georgia, serif;
    }

    .journal-entry p {
      margin: 0 0 8px;
    }

    .journal-entry small {
      color: #756a5b;
      font: 11px Arial, sans-serif;
    }

    .dialogue-box {
      width: min(850px, 100%);
      padding: 28px;
      background: rgba(15,18,22,.97);
      border: 1px solid #8b7655;
      box-shadow: 0 0 45px #000b;
    }

    #dialogue-title {
      margin: 0 0 18px;
      color: #d6b984;
      font: 24px Georgia, serif;
    }

    #dialogue-text {
      min-height: 75px;
      color: #e3ddd2;
      font: 17px Georgia, serif;
      line-height: 1.8;
      white-space: pre-wrap;
    }

    #conversation-form {
      display: flex;
      gap: 10px;
      margin-top: 22px;
    }

    #conversation-input {
      flex: 1;
      min-width: 0;
      padding: 13px;
      border: 1px solid #76674f;
      background: #25282a;
      color: #eee5d5;
      font: 15px Georgia, serif;
    }

    #conversation-send {
      padding: 0 22px;
      border: 1px solid #a38b66;
      background: #68543c;
      color: #f0e4d0;
      font: 12px Arial, sans-serif;
      letter-spacing: 2px;
      cursor: pointer;
    }

    .dialogue-hint {
      margin-top: 15px;
      color: #a99b82;
      font: 10px Arial, sans-serif;
      letter-spacing: 1px;
    }

    #vignette {
      position: fixed;
      inset: 0;
      z-index: 10;
      pointer-events: none;
      box-shadow: inset 0 0 150px 35px rgba(0,0,0,.5);
    }

    @media(max-width:600px) {
      #title-screen h1 {
        font-size: 25px;
        letter-spacing: 4px;
      }

      #objective-box {
        top: 12px;
        left: 12px;
        max-width: 230px;
        font-size: 12px;
      }

      #chapter-label {
        top: 15px;
        right: 12px;
        font-size: 9px;
      }

      .paper-panel {
        padding: 22px;
      }

      .dialogue-box {
        padding: 20px;
      }

      #conversation-form {
        flex-direction: column;
      }

      #conversation-send {
        padding: 13px;
      }

      #controls-hint {
        left: 12px;
        bottom: 12px;
        font-size: 9px;
      }
    }
  `;

  document.head.appendChild(style);

  const titleScreen = document.createElement('div');
  titleScreen.id = 'title-screen';

  titleScreen.innerHTML = `
    <h1>THE TOWN THAT FORGOT</h1>
    <p>Some towns keep secrets. This one has forgotten them.</p>
    <p style="font-size:12px;letter-spacing:2px;margin-top:22px">
      BELLWETHER, 8:42 PM
    </p>
    <button class="game-button" id="start-button">NEW GAME</button>
    <p style="font-size:11px;margin-top:35px">
      A FIRST-PERSON MYSTERY
    </p>
  `;

  game.appendChild(titleScreen);

  const hud = document.createElement('div');
  hud.id = 'hud';

  hud.innerHTML = `
    <div id="objective-box">
      <span id="objective-label">Current objective</span>
      <span id="objective-text">Find the Bellwether Gazette.</span>
    </div>

    <div id="chapter-label">Chapter 1 · A Fresh Start</div>
    <div id="interaction-prompt"></div>
    <div id="crosshair"></div>
    <div id="controls-hint">
      WASD — MOVE<br>
      MOUSE — LOOK<br>
      E — INTERACT<br>
      J — JOURNAL<br>
      F — FLASHLIGHT<br>
      SHIFT — RUN<br>
      ESC — RELEASE MOUSE
    </div>
  `;

  game.appendChild(hud);

  const vignette = document.createElement('div');
  vignette.id = 'vignette';
  game.appendChild(vignette);

  const dialoguePanel = document.createElement('div');
  dialoguePanel.id = 'dialogue-panel';

  dialoguePanel.innerHTML = `
    <div class="dialogue-box">
      <h2 id="dialogue-title"></h2>
      <div id="dialogue-text"></div>

      <form id="conversation-form">
        <input
          id="conversation-input"
          type="text"
          autocomplete="off"
          placeholder="Ask a question..."
        >
        <button id="conversation-send" type="submit">SEND</button>
      </form>

      <div class="dialogue-hint">
        ENTER TO SEND · ESC TO END CONVERSATION
      </div>
    </div>
  `;

  game.appendChild(dialoguePanel);

  const journalPanel = document.createElement('div');
  journalPanel.id = 'journal-panel';

  journalPanel.innerHTML = `
    <div class="paper-panel">
      <h2>Field Journal</h2>
      <div id="journal-entries"></div>
      <button id="journal-close">CLOSE JOURNAL</button>
    </div>
  `;

  game.appendChild(journalPanel);

  const messagePanel = document.createElement('div');
  messagePanel.id = 'message-panel';

  messagePanel.innerHTML = `
    <div class="paper-panel">
      <h2 id="message-title"></h2>
      <p id="message-text"></p>
      <button id="message-close">CONTINUE</button>
    </div>
  `;

  game.appendChild(messagePanel);

  document.getElementById('start-button').addEventListener('click', startGame);

  document.getElementById('conversation-form').addEventListener('submit', event => {
    event.preventDefault();

    const input = document.getElementById('conversation-input');
    const question = input.value.trim();

    if (question) {
      respondToResident(question);
    }
  });

  document.getElementById('journal-close').addEventListener('click', toggleJournal);
  document.getElementById('message-close').addEventListener('click', closeMessage);
}

// ============================================================
// OBJECTIVE DISPLAY
// ============================================================

function updateObjective() {
  const text = document.getElementById('objective-text');
  const chapter = document.getElementById('chapter-label');

  if (text) {
    text.textContent = objective;
  }

  if (chapter) {
    chapter.textContent = `Chapter ${dayNumber} · ${currentChapter}`;
  }
}

// ============================================================
// INPUT
// ============================================================

function setupInput() {
  document.addEventListener('keydown', event => {
    const typing = event.target &&
      (
        event.target.tagName === 'INPUT' ||
        event.target.tagName === 'TEXTAREA'
      );

    if (typing) {
      if (event.code === 'Escape' && dialogueOpen) {
        event.preventDefault();
        closeDialogue();
      }
      return;
    }

    if (dialogueOpen) {
      if (event.code === 'Escape') {
        event.preventDefault();
        closeDialogue();
      }
      return;
    }

    if (journalOpen) {
      if (event.code === 'Escape' || event.code === 'KeyJ') {
        toggleJournal();
      }
      return;
    }

    keys[event.code] = true;

    if (event.code === 'KeyE' && !event.repeat) {
      if (insideBuilding) {
        const exitItem = interactables.find(item => item.type === 'exit');
        if (exitItem) {
          const distance = Math.hypot(
            camera.position.x - exitItem.x,
            camera.position.z - exitItem.z
          );

          if (distance < exitItem.radius) {
            exitBuilding();
            return;
          }
        }
      }

      interact();
    }

    if (event.code === 'KeyJ' && !event.repeat) {
      toggleJournal();
    }

    if (event.code === 'KeyF' && !event.repeat && flashlight) {
      flashlightOn = !flashlightOn;
      flashlight.visible = flashlightOn;
    }

    if (event.code === 'Escape' && pointerLocked) {
      document.exitPointerLock();
    }
  }, true);

  document.addEventListener('keyup', event => {
    keys[event.code] = false;
  });

  document.addEventListener('mousemove', event => {
    if (!pointerLocked || dialogueOpen || journalOpen) return;

    yaw -= event.movementX * 0.0022;
    pitch -= event.movementY * 0.0022;
    pitch = clamp(pitch, -1.35, 1.35);

    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked =
      document.pointerLockElement === renderer.domElement;
  });

  window.addEventListener('resize', onResize);
}

// ============================================================
// GAME START
// ============================================================

function startGame() {
  if (started) return;

  started = true;

  const title = document.getElementById('title-screen');
  if (title) {
    title.style.display = 'none';
  }

  camera.position.set(0, 1.7, 95);
  yaw = 0;
  pitch = 0;
  camera.rotation.set(0, 0, 0, 'YXZ');

  renderer.domElement.requestPointerLock();

  addJournalEntry(
    'A new beginning',
    'I have moved to Bellwether to begin work at the local newspaper. The town seems quiet, almost sleepy. I should find the Gazette and meet my editor.'
  );

  objective = 'Find the Bellwether Gazette.';
  updateObjective();

  showMessage(
    'Bellwether, 8:42 PM',
    'The bus drops you at the edge of town. Your suitcase is heavier than you remember. Somewhere beyond the trees, a sign reads: BELLWETHER — A GOOD PLACE TO CALL HOME.\n\nYou have accepted a job at the Bellwether Gazette. Your new apartment is above a hardware store, and your editor is expecting you in the morning.'
  );
}

// ============================================================
// RESIZE
// ============================================================

function onResize() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );
}

// ============================================================
// WORLD CONSTRUCTION
// ============================================================

function buildWorld() {
  buildGround();

  buildNewspaperOffice();
  buildDiner();
  buildHardwareStore();
  buildTownHall();
  buildClinic();
  buildGasStation();
  buildSchool();

  buildInteriors();
  buildTrees();
  buildStreetFurniture();
  buildEnvironmentalDetails();
  buildResidents();
  buildClues();

  // Additional houses along the side streets.
  const houses = [
    [-48, -5, 10, 9, 6],
    [-49, 30, 11, 10, 6.5],
    [-49, 65, 12, 11, 7],
    [49, -10, 11, 10, 6],
    [49, 25, 10, 9, 6],
    [49, 65, 12, 10, 7],
    [-65, -45, 12, 10, 7],
    [65, -100, 13, 11, 7]
  ];

  for (let i = 0; i < houses.length; i++) {
    const [x, z, width, depth, height] = houses[i];

    makeBuilding({
      x,
      z,
      width,
      depth,
      height,
      wallMaterial: [
        materials.plaster,
        materials.brick,
        materials.bluePaint,
        materials.greenPaint
      ][i % 4],
      name: `Residential house ${i + 1}`,
      warmWindows: i % 2 === 0
    });
  }

  // Briar Lane: the road leading away from town.
  addBox(
    scene,
    -78,
    -0.03,
    -105,
    9,
    0.12,
    95,
    materials.asphalt
  );

  // Forest at the end of Briar Lane.
  for (let i = 0; i < 45; i++) {
    makeTree(
      random(-112, -52),
      random(-150, -75),
      random(0.9, 1.6)
    );
  }

  // Old abandoned house at Briar Lane.
  makeBuilding({
    x: -81,
    z: -143,
    width: 13,
    depth: 11,
    height: 7,
    wallMaterial: materials.darkBrick,
    roofMaterial: materials.roof,
    name: 'Abandoned house',
    warmWindows: false
  });

  // Add the old house as a story destination.
  addInteractable({
    type: 'clue',
    name: 'Abandoned house',
    description: 'Examine the abandoned house',
    x: -81,
    z: -135,
    radius: 4,
    clueId: 'abandoned-house',
    title: 'The house at Briar Lane',
    text: 'The house looks abandoned, but there are fresh marks in the mud near the entrance. One upstairs window is slightly open.'
  });
}

// ============================================================
// MAIN ANIMATION LOOP
// ============================================================

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (started) {
    updateMovement(delta);
    updateResidents(delta);
    updateAtmosphere(delta);
    updatePrompt();
  }

  renderer.render(scene, camera);
}

// ============================================================
// INITIALIZATION
// ============================================================

function init() {
  createInterface();

  scene = new THREE.Scene();
  clock = new THREE.Clock();

  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    600
  );

  camera.position.set(0, 1.7, 95);
  camera.rotation.order = 'YXZ';

  buildSky();
  createMaterials();
  buildLighting();

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';

  document.getElementById('game').prepend(renderer.domElement);

  setupFlashlight();
  buildWorld();
  setupInput();

  addJournalEntry(
    'A new beginning',
    'I have moved to Bellwether to begin work at the local newspaper. The town seems quiet, almost sleepy. I should find the Gazette and meet my editor.'
  );

  updateObjective();
  animate();
}

// ============================================================
// START THE GAME
// ============================================================

init();
