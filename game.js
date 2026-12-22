
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ============================================================
// THE TOWN THAT FORGOT
// A first-person narrative mystery
// ============================================================

const game = document.getElementById('game');

let scene, camera, renderer, clock;
let dialogueCameraOriginal = null;
let dialogueCameraFrame = null;
let flashlight;
let started = false;
let pointerLocked = false;
let yaw = 0;
let pitch = 0;
let velocityY = 0;
let isOnGround = true;
let flashlightOn = true;
let journalOpen = false;
let dialogueOpen = false;
let currentMessage = null;
let objective = 'Find the newspaper office.';
let currentChapter = 'A Fresh Start';
let dayNumber = 1;
let storyStep = 0;

const keys = {};
const colliders = [];
const interactables = [];
const residents = [];
const streetLights = [];
const discoveredClues = [];
const journalEntries = [];

function addJournalEntry(title, text) {
  journalEntries.push({
    title: title,
    text: text
  });

  updateJournal();
}

const materials = {};

const town = {
  playerSpeed: 7,
  playerRadius: 0.42,
  time: 0,
  weather: 'mist'
};

// ============================================================
// MATERIALS
// ============================================================

function material(colour, roughness = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: colour,
    roughness,
    ...extra
  });
}

function createMaterials() {
  materials.asphalt = material(0x30343a);
  materials.sidewalk = material(0x777875);
  materials.grass = material(0x424d3c);
  materials.darkGrass = material(0x303b30);
  materials.brick = material(0x79574e);
  materials.redBrick = material(0x68433e);
  materials.paleBrick = material(0xa28d78);
  materials.siding = material(0x9b9b87);
  materials.blueSiding = material(0x596d78);
  materials.whiteSiding = material(0xbab6a8);
  materials.roof = material(0x373a40);
  materials.roofBrown = material(0x51423b);
  materials.wood = material(0x654c3e);
  materials.darkWood = material(0x392f2a);
  materials.window = material(0xffd99a, 0.25, {
    emissive: 0xffa94d,
    emissiveIntensity: 0.65
  });
  materials.darkWindow = material(0x202c35, 0.25, {
    metalness: 0.15
  });
  materials.glass = material(0x607985, 0.2, {
    metalness: 0.15
  });
  materials.metal = material(0x555b60, 0.4, {
    metalness: 0.55
  });
  materials.white = material(0xd5d0c2);
  materials.black = material(0x17191c);
  materials.paper = material(0xd5c8a9);
  materials.red = material(0x873e37);
  materials.green = material(0x405b48);
  materials.blue = material(0x435a70);
  materials.yellow = material(0xb89b5e);
  materials.concrete = material(0x8b8981);
}

// ============================================================
// BASIC WORLD HELPERS
// ============================================================

function addBox(parent, x, y, z, width, height, depth, mat, cast = true) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, x, y, z, radiusTop, radiusBottom, height, mat, segments = 12) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, x, y, z, radius, mat) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTextSign(parent, text, x, y, z, width, height, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = options.background || '#282b2d';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = options.border || '#b9a77e';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.fillStyle = options.colour || '#e6d8b9';
  ctx.font = `bold ${options.fontSize ||  forty()}px Georgia`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 256, 65, 470);

  const texture = new THREE.CanvasTexture(canvas);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.8,
      emissive: options.emissive || 0x000000,
      side: THREE.DoubleSide
    })
  );

  sign.position.set(x, y, z);
  parent.add(sign);
  return sign;
}

function forty() {
  return 42;
}

function addCollider(x, z, width, depth) {
  colliders.push({ x, z, width, depth });
}

function addInteraction(x, z, radius, title, description, action) {
  const item = { x, z, radius, title, description, action };
  interactables.push(item);
  return item;
}

function addPointLight(parent, colour, intensity, distance, x, y, z) {
  const light = new THREE.PointLight(colour, intensity, distance, 2);
  light.position.set(x, y, z);
  parent.add(light);
  return light;
}

// ============================================================
// WORLD GROUND AND ROADS
// ============================================================

function buildGround() {
  addBox(scene, 0, -0.25, 0, 260, 0.5, 260, materials.grass, false);

  // Main roads.
  addBox(scene, 0, -0.02, 0, 15, 0.12, 250, materials.asphalt, false);
  addBox(scene, 0, 0.015, -35, 180, 0.12, 12, materials.asphalt, false);
  addBox(scene, 0, 0.015, 45, 180, 0.12, 12, materials.asphalt, false);
  addBox(scene, 0, 0.015, -105, 180, 0.12, 12, materials.asphalt, false);

  // Roadside pavements.
  for (const side of [-1, 1]) {
    addBox(scene, side * 9, 0.02, 0, 3, 0.18, 250, materials.sidewalk, false);
    addBox(scene, side * 9, 0.02, -35, 180, 0.18, 2.5, materials.sidewalk, false);
    addBox(scene, side * 9, 0.02, 45, 180, 0.18, 2.5, materials.sidewalk, false);
  }

  // Broken centre markings.
  for (let z = -118; z < 120; z += 13) {
    addBox(scene, 0, 0.06, z, 0.18, 0.025, 5, materials.yellow, false);
  }

  // Smaller connecting roads.
  addBox(scene, -45, 0.015, -70, 12, 0.12, 80, materials.asphalt, false);
  addBox(scene, 45, 0.015, -70, 12, 0.12, 80, materials.asphalt, false);
  addBox(scene, 0, 0.015, -135, 150, 0.12, 12, materials.asphalt, false);

  // Town square grass and paving.
  addBox(scene, 0, 0.04, -35, 42, 0.12, 27, materials.concrete, false);
  addBox(scene, 0, 0.12, -35, 34, 0.12, 20, materials.grass, false);

  // Walkways in the square.
  addBox(scene, 0, 0.2, -35, 3, 0.08, 20, materials.concrete, false);
  addBox(scene, 0, 0.2, -35, 34, 0.08, 2.5, materials.concrete, false);

  // Distant tree line.
  for (let i = 0; i < 75; i++) {
    const x = (Math.random() - 0.5) * 245;
    const z = -145 - Math.random() * 75;
    makeTree(x, z, 0.8 + Math.random() * 0.7);
  }
}

// ============================================================
// TREES, STREET FURNITURE AND LIGHTS
// ============================================================

function makeTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  addCylinder(tree, 0, 2, 0, 0.25, 0.38, 4, materials.wood);
  addSphere(tree, 0, 4.3, 0, 1.8, materials.darkGrass);
  addSphere(tree, -0.8, 4.6, 0.2, 1.15, materials.grass);
  addSphere(tree, 0.8, 4.8, -0.2, 1.2, materials.darkGrass);

  scene.add(tree);
}

function makeStreetLight(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  addCylinder(group, 0, 3.3, 0, 0.09, 0.13, 6.6, materials.metal);
  addBox(group, 0.45, 6.5, 0, 1.1, 0.12, 0.18, materials.metal);
  addBox(group, 0.9, 6.35, 0, 0.45, 0.2, 0.5, materials.window);

  const light = addPointLight(group, 0xffc77c, 1.1, 17, 0.9, 6.1, 0);
  streetLights.push(light);

  scene.add(group);
}

function makeBench(x, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;

  addBox(group, 0, 0.65, 0, 2.4, 0.18, 0.65, materials.wood);
  addBox(group, 0, 1.15, -0.27, 2.4, 0.85, 0.16, materials.wood);
  for (const side of [-0.85, 0.85]) {
    addBox(group, side, 0.3, 0, 0.14, 0.65, 0.14, materials.metal);
  }

  scene.add(group);
}

function makeMailbox(x, z) {
  addCylinder(scene, x, 0.65, z, 0.07, 0.07, 1.3, materials.metal);
  addBox(scene, x, 1.35, z, 0.65, 0.42, 0.42, materials.blue);
  addBox(scene, x + 0.25, 1.65, z, 0.25, 0.08, 0.05, materials.red);
}

// ============================================================
// BUILDINGS
// ============================================================

function makeBuilding(options) {
  const {
    x, z, width = 12, depth = 10, height = 6,
    wall = materials.paleBrick,
    roof = materials.roof,
    name = 'Building',
    sign = name,
    door = true,
    windows = true,
    lighted = false,
    detail = 'shop'
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Main structure.
  addBox(group, 0, height / 2, 0, width, height, depth, wall);

  // Roof.
  addBox(group, 0, height + 0.25, 0, width + 1, 0.5, depth + 1, roof);

  // Front fascia.
  addBox(group, 0, height - 0.35, depth / 2 + 0.08, width, 0.35, 0.2, materials.darkWood);

  // Windows on the front.
  if (windows) {
    const windowCount = Math.max(2, Math.floor(width / 3));
    for (let i = 0; i < windowCount; i++) {
      const wx = -width / 2 + (i + 0.5) * (width / windowCount);
      if (door && Math.abs(wx) < 1.5) continue;

      addBox(
        group, wx, height * 0.56, depth / 2 + 0.13,
        1.45, 1.55, 0.12,
        lighted && Math.random() > 0.35 ? materials.window : materials.darkWindow
      );

      addBox(group, wx, height * 0.56, depth / 2 + 0.22, 0.08, 1.7, 0.08, materials.wood);
      addBox(group, wx, height * 0.56, depth / 2 + 0.22, 1.55, 0.08, 0.08, materials.wood);
    }
  }

  // Entrance.
  if (door) {
    addBox(group, 0, 1.15, depth / 2 + 0.17, 1.45, 2.3, 0.18, materials.darkWood);
    addBox(group, 0, 1.3, depth / 2 + 0.28, 1.05, 1.45, 0.05, materials.wood);
    addSphere(group, 0.42, 1.2, depth / 2 + 0.34, 0.07, materials.yellow);

    addBox(group, 0, height + 0.75, depth / 2 + 0.3, width * 0.65, 0.75, 0.18, materials.darkWood);
    addTextSign(
      group, sign, 0, height + 0.75, depth / 2 + 0.41,
      width * 0.62, 0.55
    );
  } else {
    addTextSign(group, sign, 0, height + 0.7, depth / 2 + 0.2, width * 0.7, 0.6);
  }

  // Side details.
  addBox(group, -width / 2 - 0.08, 0.3, 0, 0.16, 0.6, depth, materials.darkWood);
  addBox(group, width / 2 + 0.08, 0.3, 0, 0.16, 0.6, depth, materials.darkWood);

  // Roof vent.
  addBox(group, width * 0.28, height + 0.8, -depth * 0.2, 0.8, 0.7, 0.8, materials.metal);

  scene.add(group);

  // Approximate building collision.
  addCollider(x, z, width + 0.6, depth + 0.6);

  if (lighted) {
    addPointLight(group, 0xffc77c, 0.65, 12, 0, height - 1, depth / 2 + 1);
  }

  // Door interaction.
  if (door) {
    addInteraction(
      x,
      z + depth / 2 + 2,
      3.3,
      name,
      `The entrance to ${name}.`,
      () => showMessage(name, 'The door is closed. You can hear faint movement inside.')
    );
  }

  return group;
}

function makeHouse(x, z, options = {}) {
  const {
    name = 'A house on Maple Street',
    colour = materials.whiteSiding,
    resident = false,
    number = '14'
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // House body.
  addBox(group, 0, 2.6, 0, 10, 5.2, 8, colour);

  // Sloped-looking roof, two roof planes.
  const roofLeft = addBox(group, -2.5, 5.55, 0, 5.8, 0.35, 9, materials.roof);
  roofLeft.rotation.z = -0.38;

  const roofRight = addBox(group, 2.5, 5.55, 0, 5.8, 0.35, 9, materials.roof);
  roofRight.rotation.z = 0.38;

  // Front porch.
  addBox(group, 0, 0.35, 4.8, 5.5, 0.35, 2.5, materials.wood);
  addBox(group, 0, 2.6, 5.85, 5.7, 0.18, 2.4, materials.roofBrown);

  for (const px of [-2.4, 2.4]) {
    addBox(group, px, 1.55, 5.7, 0.16, 2.9, 0.16, materials.white);
  }

  // Front door.
  addBox(group, 0, 1.35, 4.12, 1.25, 2.7, 0.16, materials.darkWood);
  addSphere(group, 0.42, 1.3, 4.25, 0.07, materials.yellow);

  // Windows.
  for (const wx of [-3.1, 3.1]) {
    addBox(group, wx, 2.9, 4.12, 1.55, 1.65, 0.12, Math.random() > 0.5 ? materials.window : materials.darkWindow);
    addBox(group, wx, 2.9, 4.22, 0.09, 1.75, 0.08, materials.white);
    addBox(group, wx, 2.9, 4.22, 1.65, 0.09, 0.08, materials.white);
  }

  // Number plate.
  addBox(group, -1.2, 1.6, 4.2, 0.65, 0.35, 0.08, materials.black);

  scene.add(group);
  addCollider(x, z, 10.8, 9);

  // Garden.
  addBox(scene, x, 0.02, z + 7, 14, 0.08, 5, materials.grass, false);
  makeMailbox(x - 5, z + 7.8);

  // House interaction.
  addInteraction(
    x,
    z + 6,
    3.2,
    name,
    `House number ${number}.`,
    () => showMessage(name, resident
      ? 'You hear a television playing inside. Nobody answers the door.'
      : 'The curtains are drawn. There is no answer.')
  );

  // Small garden shrubs.
  for (let i = 0; i < 4; i++) {
    addSphere(
      scene,
      x - 5 + i * 3.2,
      0.65,
      z + 9.3,
      0.7,
      materials.darkGrass
    );
  }

  return group;
}

// ============================================================
// TOWN LOCATIONS
// ============================================================

function buildTownSquare() {
  // Fountain.
  addCylinder(scene, 0, 0.55, -35, 4.2, 4.6, 1.1, materials.concrete, 32);
  addCylinder(scene, 0, 1.1, -35, 2.6, 2.6, 0.15, materials.glass, 32);
  addCylinder(scene, 0, 1.9, -35, 0.45, 0.7, 1.6, materials.concrete, 16);
  addSphere(scene, 0, 2.85, -35, 0.45, materials.glass);

  makeBench(-11, -29, Math.PI / 2);
  makeBench(11, -29, -Math.PI / 2);
  makeBench(-11, -41, Math.PI / 2);
  makeBench(11, -41, -Math.PI / 2);

  // Noticeboard.
  addBox(scene, -15, 1.7, -35, 0.25, 3.4, 0.25, materials.wood);
  addBox(scene, -15, 2.7, -35, 3.2, 2, 0.2, materials.darkWood);
  addTextSign(scene, 'BELLWETHER', -15, 2.7, -34.86, 2.9, 1.3);

  addInteraction(
    -15, -32.5, 3,
    'Town noticeboard',
    'A collection of community notices.',
    () => {
      showMessage(
        'Town noticeboard',
        'COMMUNITY MEETING — THURSDAY, 7 PM. LOST: A brown dog named Jasper. The bottom half of an older notice has been torn away.'
      );
      discoverClue('Town noticeboard', 'An old notice has been deliberately torn from the board.');
    }
  );

  makeStreetLight(-16, -24);
  makeStreetLight(16, -24);
  makeStreetLight(-16, -46);
  makeStreetLight(16, -46);
}

function buildDiner() {
  const diner = makeBuilding({
    x: -25, z: -35,
    width: 18, depth: 13, height: 6,
    wall: materials.whiteSiding,
    roof: materials.roof,
    name: 'The Bluebird Diner',
    sign: 'BLUEBIRD DINER',
    lighted: true
  });

  // Large front windows.
  for (const x of [-31, -19]) {
    addBox(diner, x + 25, 3.2, 6.65, 3.4, 2.1, 0.15, materials.window);
  }

  // Neon-style sign.
  addTextSign(diner, 'OPEN ALL DAY', 0, 7.4, 6.8, 6.5, 0.8, {
    background: '#26333a',
    colour: '#f3c58b',
    border: '#b87960',
    emissive: 0x39200d
  });

  addInteraction(
    -25, -26, 4,
    'The Bluebird Diner',
    'The lights are on. People are talking inside.',
    () => {
      showMessage(
        'The Bluebird Diner',
        'The smell of coffee and frying onions drifts through the door. You can hear a waitress calling out an order.'
      );
      discoverClue('The Bluebird Diner', 'The diner appears to be the centre of everyday life in Bellwether.');
    }
  );

  // Parking lot.
  addBox(scene, -25, 0.02, -23, 25, 0.1, 8, materials.asphalt, false);
  makeCar(-33, -22, 0x59636a);
  makeCar(-24, -22, 0x8b4039);
  makeCar(-15, -22, 0x343b43);

  // Outdoor bins.
  addBox(scene, -35, 0.8, -29, 1, 1.6, 1, materials.green);
}

function buildGasStation() {
  makeBuilding({
    x: 48, z: -20,
    width: 17, depth: 12, height: 5.5,
    wall: materials.paleBrick,
    name: 'Miller’s Gas & Grocery',
    sign: 'MILLER’S GAS',
    lighted: true
  });

  // Canopy.
  addBox(scene, 48, 5.2, -7, 25, 0.55, 13, materials.whiteSiding);
  for (const x of [37, 59]) {
    for (const z of [-12, -2]) {
      addBox(scene, x, 2.6, z, 0.35, 5.2, 0.35, materials.metal);
    }
  }

  // Fuel pumps.
  for (const x of [42, 50, 58]) {
    addBox(scene, x, 1.2, -7, 1.5, 2.4, 1.2, materials.red);
    addBox(scene, x, 2.15, -7, 0.95, 0.45, 0.08, materials.black);
    addBox(scene, x + 0.8, 1.2, -7, 0.12, 1.3, 0.12, materials.black);
  }

  makeCar(34, 0, 0x414c55);

  addInteraction(
    48, -5, 4,
    'Gas station',
    'A small bell rings somewhere inside.',
    () => {
      showMessage(
        'Miller’s Gas & Grocery',
        'The owner, Frank Miller, has worked here for thirty years. At least, that is what the faded sign above the counter claims.'
      );
      discoverClue('Miller’s Gas & Grocery', 'The gas station owner has been here for decades.');
    }
  );
}

function buildNewspaperOffice() {
  makeBuilding({
    x: -48, z: -20,
    width: 17, depth: 12, height: 6,
    wall: materials.redBrick,
    roof: materials.roofBrown,
    name: 'Bellwether Gazette',
    sign: 'THE BELLWETHER GAZETTE',
    lighted: true
  });

  addInteraction(
    -48, -11, 4,
    'The Bellwether Gazette',
    'Your new workplace.',
    () => {
      if (storyStep === 0) {
        storyStep = 1;
        objective = 'Meet your editor, Arthur Bell.';
        showMessage(
          'The Bellwether Gazette',
          'Your first day. The editor has left a note on your desk: “Come and see me when you arrive. — Arthur.”'
        );
        addJournalEntry('First day', 'I have arrived at the Bellwether Gazette. I should find Arthur Bell, the editor.');
      } else {
        showMessage(
          'The Bellwether Gazette',
          'The office is quiet. A typewriter sits on a desk beside a stack of old editions.'
        );
      }
    }
  );
}

function buildOtherBuildings() {
  makeBuilding({
    x: 25, z: -35,
    width: 14, depth: 12,
    wall: materials.blueSiding,
    name: 'Bellwether Pharmacy',
    sign: 'PHARMACY',
    lighted: true
  });

  makeBuilding({
    x: 48, z: -65,
    width: 16, depth: 12,
    wall: materials.brick,
    name: 'Harrison Hardware',
    sign: 'HARRISON HARDWARE'
  });

  makeBuilding({
    x: -48, z: -65,
    width: 17, depth: 13,
    wall: materials.paleBrick,
    name: 'Bellwether Town Hall',
    sign: 'TOWN HALL',
    lighted: true
  });

  makeBuilding({
    x: -25, z: -110,
    width: 19, depth: 13,
    wall: materials.whiteSiding,
    name: 'St. Agnes Church',
    sign: 'ST. AGNES',
    lighted: false
  });

  makeBuilding({
    x: 48, z: -110,
    width: 22, depth: 14,
    wall: materials.redBrick,
    name: 'Bellwether Motel',
    sign: 'BELLWETHER MOTEL',
    lighted: true
  });

  // Church steeple.
  addBox(scene, -25, 10, -110, 2, 8, 2, materials.whiteSiding);
  addCylinder(scene, -25, 15, -110, 0, 1.5, 4, materials.roof, 4);

  // Cemetery behind church.
  addBox(scene, -25, 0.03, -128, 28, 0.08, 14, materials.darkGrass, false);
  for (let i = 0; i < 10; i++) {
    const x = -37 + (i % 5) * 5.5;
    const z = -123 - Math.floor(i / 5) * 5;
    addBox(scene, x, 0.65, z, 1.2, 1.3, 0.25, materials.concrete);
  }
}

function buildResidentialStreets() {
  makeHouse(-35, 5, {
    name: 'The house opposite the square',
    colour: materials.whiteSiding,
    resident: true,
    number: '14'
  });

  makeHouse(-15, 5, {
    name: 'The yellow house',
    colour: materials.yellow,
    resident: true,
    number: '16'
  });

  makeHouse(20, 5, {
    name: 'The blue house',
    colour: materials.blueSiding,
    resident: true,
    number: '21'
  });

  makeHouse(42, 5, {
    name: 'The house with the red door',
    colour: materials.red,
    resident: true,
    number: '23'
  });

  makeHouse(-35, 62, {
    name: 'The house at the end of Maple Street',
    colour: materials.paleBrick,
    resident: true,
    number: '31'
  });

  makeHouse(-15, 62, {
    name: 'The empty house',
    colour: materials.siding,
    resident: false,
    number: '33'
  });

  makeHouse(20, 62, {
    name: 'The corner house',
    colour: materials.blueSiding,
    resident: true,
    number: '35'
  });

  makeHouse(42, 62, {
    name: 'The Miller house',
    colour: materials.whiteSiding,
    resident: true,
    number: '37'
  });

  // A few more trees and garden details.
  for (const [x, z] of [
    [-45, 15], [-25, 15], [-5, 15], [30, 15], [52, 15],
    [-45, 72], [-25, 72], [30, 72], [52, 72]
  ]) {
    makeTree(x, z, 0.65);
  }
}

// ============================================================
// CARS
// ============================================================

function makeCar(x, z, colour = 0x58636a) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const carBody = material(colour, 0.35, { metalness: 0.35 });
  const rubber = material(0x17191b);
  const glass = material(0x293c48, 0.15, { metalness: 0.2 });

  addBox(group, 0, 0.8, 0, 4.3, 1.1, 2.1, carBody);
  addBox(group, 0, 1.55, -0.15, 2.4, 0.85, 1.75, carBody);
  addBox(group, 0, 1.6, 0.78, 2.1, 0.65, 0.08, glass);
  addBox(group, 0, 1.6, -1.03, 2.1, 0.65, 0.08, glass);

  for (const wx of [-1.35, 1.35]) {
    for (const wz of [-0.85, 0.85]) {
      const wheel = addCylinder(group, wx, 0.55, wz, 0.48, 0.48, 0.28, rubber, 16);
      wheel.rotation.z = Math.PI / 2;
    }
  }

  addBox(group, 0, 0.85, 1.08, 0.5, 0.25, 0.08, materials.window);
  addBox(group, 0, 0.85, -1.08, 0.5, 0.25, 0.08, materials.red);

  scene.add(group);
  return group;
}

// ============================================================
// RESIDENTS
// ============================================================

const residentProfiles = {
  'Arthur Bell': {
    description: 'A thin, middle-aged man with round glasses',
    coat: 0x454d48, skin: 0xc18c70, hair: 0x77746b,
    pants: 0x292d30, hairStyle: 'short', glasses: true,
    height: 1.0, build: 0.9, nameOpen: true, roleOpen: true
  },
  'Martha Ellis': {
    description: 'A middle-aged woman with grey hair pinned up',
    coat: 0x765047, skin: 0xd0a080, hair: 0xaaa49a,
    pants: 0x39322f, hairStyle: 'bun', apron: 0xe0d6c3,
    height: 0.96, build: 1.12, nameOpen: false, roleOpen: false
  },
  'Frank Miller': {
    description: 'A broad man with a weathered face and a cap',
    coat: 0x52616a, skin: 0xb98468, hair: 0x44372d,
    pants: 0x303338, hairStyle: 'short', hat: true,
    beard: true, height: 1.02, build: 1.22,
    nameOpen: true, roleOpen: false
  },
  'Eleanor Price': {
    description: 'A small elderly woman with silver hair',
    coat: 0x77716a, skin: 0xc18c6a, hair: 0xc1b9a7,
    pants: 0x514b48, hairStyle: 'bun', glasses: true,
    height: 0.9, build: 0.88, nameOpen: false, roleOpen: false
  },
  'Daniel Reed': {
    description: 'A tall man in a worn mechanic’s jacket',
    coat: 0x394b45, skin: 0x966b52, hair: 0x28221f,
    pants: 0x25292b, hairStyle: 'short', beard: true,
    height: 1.12, build: 1.08, nameOpen: false, roleOpen: true
  },
  'Lucy Harris': {
    description: 'A young girl with long dark hair',
    coat: 0x9a8653, skin: 0xd3a17f, hair: 0x28221f,
    pants: 0x424d60, hairStyle: 'ponytail',
    height: 0.76, build: 0.75, nameOpen: false, roleOpen: false
  },
  'Mayor Margaret Whitmore': {
    description: 'An elegantly dressed woman with silver-blonde hair',
    coat: 0x573c49, skin: 0xd2a17f, hair: 0xb2a58e,
    pants: 0x34313a, hairStyle: 'bob', glasses: false,
    necklace: true, height: 1.0, build: 0.96,
    nameOpen: true, roleOpen: false
  },
  'Deputy Thomas Hale': {
    description: 'A square-shouldered man in a dark uniform',
    coat: 0x344b5b, skin: 0xc18c6a, hair: 0x302923,
    pants: 0x202c37, hairStyle: 'short', hat: true,
    height: 1.08, build: 1.2, nameOpen: true, roleOpen: true
  },
  'Dr. Samuel Bennett': {
    description: 'An older man in a pale coat with thinning grey hair',
    coat: 0xc5c6bd, skin: 0xd1a17c, hair: 0x77736a,
    pants: 0x41434a, hairStyle: 'receding', glasses: true,
    height: 1.04, build: 1.0, nameOpen: true, roleOpen: true
  },
  'Nurse Rachel Cole': {
    description: 'A woman with long dark auburn hair',
    coat: 0x668b83, skin: 0x966b52, hair: 0x542b25,
    pants: 0x3d6662, hairStyle: 'long',
    height: 1.0, build: 0.94, nameOpen: true, roleOpen: false
  },
  'June Parker': {
    description: 'A young woman with long reddish-brown hair',
    coat: 0x8b5145, skin: 0xe0b28c, hair: 0x75432d,
    pants: 0x393b45, hairStyle: 'long', apron: 0xe1d2b8,
    height: 0.98, build: 0.9, nameOpen: true, roleOpen: false
  },
  'Oliver and Maisie': {
    description: 'Two children standing close together',
    coat: 0x526b83, skin: 0xd3a17f, hair: 0x6a4935,
    pants: 0x343b4a, hairStyle: 'short',
    height: 0.78, build: 0.76, nameOpen: false, roleOpen: false
  }
};


const residentStories = {
  'Arthur Bell': {
    secret: 'He removed an old newspaper article about Evelyn from the Gazette archive.',
    evelyn: 'I have already told you what I know. Evelyn Shaw does not appear in the records I have checked.',
    family: 'I never had much of a family. The Gazette became my life, which is probably not something to be proud of.',
    town: 'Bellwether has survived difficult years. People here prefer not to reopen old wounds.',
    personal: 'I hired you because an outsider might notice things the rest of us have stopped seeing.'
  },

  'Martha Ellis': {
    secret: 'She remembers Evelyn as a regular diner customer, but has deliberately avoided mentioning that Evelyn had a daughter.',
    evelyn: 'Evelyn used to sit by the window. She always ordered tea. There was a little girl with her sometimes.',
    family: 'The diner belonged to my parents. I took it over when my mother became ill. I still use her recipes.',
    town: 'People tell me things over coffee that they would never tell the police.',
    personal: 'I have spent most of my life looking after other people. Sometimes I wonder what my own life might have been.'
  },

  'Frank Miller': {
    secret: 'He once drove someone out of town at the request of the former sheriff.',
    evelyn: 'I remember a car stopping here late one night. I do not remember who was driving it.',
    family: 'The station has been in my family for years. My father used to say that leaving Bellwether was bad luck.',
    town: 'You would be surprised how many people pass through without ever appearing in the town records.',
    personal: 'I am not proud of everything I have done. That is all I will say.'
  },

  'Eleanor Price': {
    secret: 'She kept an old class photograph in which one child has been scratched out.',
    evelyn: 'I taught Evelyn. I remember her handwriting and the way she held her pencil. I cannot picture her face.',
    family: 'My husband died twelve years ago. I still catch myself setting the table for two.',
    town: 'I taught generations of children. Some names have disappeared from the school registers.',
    personal: 'Memory is a strange thing. You can remember a voice long after you have forgotten the person.'
  },

  'Daniel Reed': {
    secret: 'He and Deputy Hale were involved in an incident years ago that they both deny.',
    evelyn: 'I knew the name. I am not sure I should tell you more.',
    family: 'My father taught me to repair engines. He also taught me when to keep my mouth shut.',
    town: 'There are things buried in this town that have nothing to do with the cemetery.',
    personal: 'I used to think I would leave. Then something happened, and I stayed.'
  },

  'Lucy Harris': {
    secret: 'Her mother has forbidden her from visiting the old house on Briar Lane.',
    evelyn: 'I heard my mother say that name once. She became very upset afterwards.',
    family: 'My mother gets frightened when I ask about when she was little.',
    town: 'The children at school have a game. We draw houses that nobody is allowed to visit.',
    personal: 'I do not think adults tell the truth when they say everything is fine.'
  },

  'Mayor Margaret Whitmore': {
    secret: 'She has been quietly removing references to Evelyn from municipal documents.',
    evelyn: 'That is an old matter. The town has moved on, and I would encourage you to do the same.',
    family: 'My family has lived here for three generations. Public service is practically a family tradition.',
    town: 'Bellwether is a close community. We have worked hard to protect its reputation.',
    personal: 'Being mayor means knowing which problems can be solved and which ones should be left alone.'
  },

  'Deputy Thomas Hale': {
    secret: 'He has an unofficial list of residents whose records do not match their histories.',
    evelyn: 'I would not recommend turning a missing-person rumour into a newspaper story.',
    family: 'My father was sheriff before me. He believed the badge mattered more than the person wearing it.',
    town: 'We do not have much crime here. Most of what happens is ordinary, domestic, and private.',
    personal: 'You should be careful about who you trust. Especially people who ask too many questions.'
  },

  'Dr. Samuel Bennett': {
    secret: 'He treated a patient whose medical file later disappeared.',
    evelyn: 'I remember a patient by that name. I cannot discuss medical details, but I remember the case.',
    family: 'I have spent thirty years looking after this town. It becomes difficult to separate your work from your life.',
    town: 'People think a small town means everybody knows everybody. That is not quite true.',
    personal: 'There are things medicine can explain. There are other things I have no explanation for.'
  },

  'Nurse Rachel Cole': {
    secret: 'She found an old patient register with names that do not appear in the current hospital system.',
    evelyn: 'I have seen that name in an old register. It was not in the computer system.',
    family: 'My mother was a nurse too. She told me that records are only useful if someone bothers to keep them.',
    town: 'People come to the clinic frightened, lonely, and sometimes unable to explain what is wrong.',
    personal: 'I notice things. It is part of the job. Sometimes I wish I noticed less.'
  },

  'June Parker': {
    secret: 'She found a photograph of Evelyn behind a loose panel in the diner storeroom.',
    evelyn: 'I found something with that name on it. Martha told me to put it back and forget about it.',
    family: 'I live with my grandmother. I am saving money to get out of Bellwether.',
    town: 'Everybody watches everybody. You cannot even have a bad day without it becoming gossip.',
    personal: 'I want to see somewhere bigger. Somewhere nobody knows my name.'
  },

  'Oliver and Maisie': {
    secret: 'The children have a drawing of a house on Briar Lane that neither of them has visited.',
    evelyn: 'We heard that name in a story. The grown-ups stopped talking when we asked about it.',
    family: 'Our parents say we have to be home before dark.',
    town: 'We play a game where we count the houses with lights on. Sometimes the number changes.',
    personal: 'Do you think grown-ups forget things on purpose?'
  }
};

function makeResident(name, role, x, z, route, dialogue, appearance = {}) {
  const profile = {
    ...(residentProfiles[name] || {}),
    ...appearance
  };

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const coat = material(profile.coat || 0x4a5d68);
  const skin = material(profile.skin || 0xb98468);
  const hair = material(profile.hair || 0x30221e);
  const pants = material(profile.pants || 0x30343a);

  const height = profile.height || 1;
  const build = profile.build || 1;

  const addPersonBox = (parent, px, py, pz, w, h, d, mat) => {
    return addBox(
      parent, px, py * height, pz,
      w * build, h * height, d,
      mat
    );
  };

  // Legs.
  const leftLeg = addPersonBox(
    group, -0.14, 0.48, 0, 0.22, 0.95, 0.25, pants
  );
  const rightLeg = addPersonBox(
    group, 0.14, 0.48, 0, 0.22, 0.95, 0.25, pants
  );

  // Torso and head.
  const torso = addPersonBox(
    group, 0, 1.35, 0, 0.75, 1.05, 0.42, coat
  );

  addSphere(group, 0, 2.15 * height, 0, 0.34, skin);

  // Hair.
  if (profile.hairStyle !== 'receding') {
    addSphere(group, 0, 2.38 * height, -0.03, 0.36, hair);
  } else {
    addSphere(group, 0, 2.3 * height, -0.08, 0.3, hair);
  }

  if (profile.hairStyle === 'long' || profile.hairStyle === 'bob') {
    const length = profile.hairStyle === 'long' ? 1.0 : 0.65;

    addPersonBox(group, -0.29, 1.98, -0.02, 0.16, length, 0.28, hair);
    addPersonBox(group, 0.29, 1.98, -0.02, 0.16, length, 0.28, hair);
    addPersonBox(group, 0, 2.0, -0.2, 0.52, length, 0.16, hair);
  }

  if (profile.hairStyle === 'bun') {
    addSphere(group, 0, 2.55 * height, -0.3, 0.2, hair);
    addPersonBox(group, -0.28, 1.98, -0.02, 0.14, 0.65, 0.25, hair);
    addPersonBox(group, 0.28, 1.98, -0.02, 0.14, 0.65, 0.25, hair);
  }

  if (profile.hairStyle === 'ponytail') {
    addSphere(group, 0.05, 2.05 * height, -0.35, 0.13, hair);
    addPersonBox(group, 0, 1.95, -0.2, 0.42, 0.75, 0.16, hair);
  }

  // Hat.
  if (profile.hat) {
    addSphere(group, 0, 2.48 * height, -0.02, 0.39, coat);
    addPersonBox(group, 0, 2.35, 0.12, 0.65, 0.08, 0.48, coat);
  }

  // Face details.
  const eyeMat = material(0x252321);

  addSphere(group, -0.12, 2.18 * height, 0.29, 0.035, eyeMat);
  addSphere(group, 0.12, 2.18 * height, 0.29, 0.035, eyeMat);
  addSphere(group, 0, 2.08 * height, 0.33, 0.045, skin);

  // Glasses.
  if (profile.glasses) {
    const frame = material(0x292725);

    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.018, 6, 16),
        frame
      );
      lens.position.set(side * 0.12, 2.18 * height, 0.31);
      group.add(lens);
    }

    addBox(group, 0, 2.18 * height, 0.32, 0.12, 0.025, 0.025, frame);
  }

  // Facial hair.
  if (profile.beard) {
    addSphere(group, 0, 1.99 * height, 0.17, 0.2, hair);
  }

  // Arms.
  const leftArm = addPersonBox(
    group, -0.48, 1.35, 0, 0.2, 0.95, 0.22, coat
  );
  const rightArm = addPersonBox(
    group, 0.48, 1.35, 0, 0.2, 0.95, 0.22, coat
  );

  // Apron.
  if (profile.apron) {
    addPersonBox(
      group, 0, 1.25, 0.225, 0.55, 0.85, 0.04,
      material(profile.apron)
    );
  }

  // Necklace.
  if (profile.necklace) {
    addSphere(
      group, 0, 1.85 * height, 0.24, 0.07,
      material(0xc4a76a, 0.35, { metalness: 0.5 })
    );
  }

  // Give the two children separate silhouettes.
  if (name === 'Oliver and Maisie') {
    const companion = group.clone(true);
    companion.position.set(0.8, 0, 0);
    companion.scale.setScalar(0.86);
    group.add(companion);
  }

  scene.add(group);

  const resident = {
    name,
    role,
    group,
    route,
    routeIndex: 0,
    speed: 0.65 + Math.random() * 0.25,
    dialogue,
    waitTimer: 1 + Math.random() * 3,
    activity: 'Going about their day',
    walking: false,
    phase: Math.random() * 10,
    idlePhase: Math.random() * 10,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso,
    homeX: x,
    homeZ: z,

    // The player starts knowing nothing about this person.
    knownName: false,
    knownRole: false,
    description: profile.description || 'An unfamiliar resident',
    nameOpen: profile.nameOpen || false,
    roleOpen: profile.roleOpen || false,
    profile,

    trust: 0,
    conversationCount: 0,
    askedAbout: [],
    story: residentStories[name] || {}
  };

  residents.push(resident);

  const personInteraction = addInteraction(
    x, z, 3.2,
    resident.description,
    'An unfamiliar person.',
    () => talkToResident(resident)
  );

  personInteraction.resident = resident;

  return resident;
}

function buildResidents() {
  makeResident(
    'Arthur Bell',
    'Editor of the Bellwether Gazette',
    -47,
    -8,
    [[-47, -8], [-43, -8], [-47, -8]],
    [
      'You must be the new reporter. Arthur Bell. Editor, publisher, occasional janitor.',
      'We mostly cover council meetings, school events, the usual. People here like their privacy.',
      'Actually, there is something you could look into. A woman called Evelyn Shaw. I cannot find her in the current records.'
    ]
  );

  makeResident(
    'Martha Ellis',
    'Owner of the Bluebird Diner',
    -25,
    -25,
    [[-25, -25], [-22, -30], [-27, -32], [-25, -25]],
    [
      'Coffee? Sorry, force of habit. You are the new person, are you not?',
      'Everyone comes through here eventually. You learn a lot just by listening.',
      'Evelyn? I think I remember that name. Or perhaps I am thinking of someone else.'
    ]
  );

  makeResident(
    'Frank Miller',
    'Owner of Miller’s Gas & Grocery',
    48,
    -4,
    [[48, -4], [51, -2], [48, -4]],
    [
      'Morning. Need petrol? The pump on the left is temperamental.',
      'I have been here a long time. Longer than I care to think about.',
      'People leave Bellwether all the time. Funny thing is, nobody ever seems to remember them leaving.'
    ]
  );

  makeResident(
    'Eleanor Price',
    'Retired schoolteacher',
    5,
    -40,
    [[5, -40], [8, -38], [5, -40]],
    [
      'You are new. I can always tell.',
      'I taught children here for thirty-seven years. Some of their names are becoming difficult to remember.',
      'There was a girl in one of my classes. Evelyn. I remember her handwriting, but not her face.'
    ]
  );

  makeResident(
    'Daniel Reed',
    'Local mechanic',
    35,
    4,
    [[35, 4], [38, 7], [35, 4]],
    [
      'Car trouble? I can take a look.',
      'You work for the paper? Better be careful what you print. People around here have long memories.',
      'Except, apparently, when it matters.'
    ]
  );

  makeResident(
    'Lucy Harris',
    'Local resident',
    -15,
    16,
    [[-15, 16], [-12, 19], [-15, 16]],
    [
      'Hello. Are you the journalist?',
      'My mother says I should not talk to strangers. But you live here now, I suppose.',
      'Sometimes I hear someone walking around outside our house at night. When I look, the street is empty.'
    ]
  );

  
  makeResident(
    'Mayor Margaret Whitmore',
    'Mayor of Bellwether',
    -48, -59,
    [[-48, -59], [-43, -59], [-48, -59]],
    [
      'Good evening. Margaret Whitmore, mayor of Bellwether. Welcome to our town.',
      'I understand you are working for the Gazette. We appreciate responsible journalism here.',
      'Evelyn Shaw is not a matter for the town administration.'
    ],
    { coat: 0x343e4c, skin: 0xd2a17f, hair: 0x81796c, longHair: true }
  );

  makeResident(
    'Deputy Thomas Hale',
    'Deputy Sheriff',
    -39, -58,
    [[-39, -58], [-35, -55], [-39, -58]],
    [
      'Evening. Deputy Hale. Let me know if you need anything.',
      'The mayor handles town business. I handle keeping the peace.',
      'You should be careful about the stories you decide to pursue.'
    ],
    { coat: 0x344b5b, skin: 0xc18c6a, hair: 0x302923 }
  );

  makeResident(
    'Dr. Samuel Bennett',
    'Town doctor',
    25, -29,
    [[25, -29], [29, -29], [25, -29]],
    [
      'Good evening. Doctor Bennett. The clinic is usually quieter at this hour.',
      'I have treated several generations of Bellwether families.',
      'Some old patient records are missing. I cannot explain why.'
    ],
    { coat: 0xc5c6bd, skin: 0xd1a17c, hair: 0x77736a }
  );

  makeResident(
    'Nurse Rachel Cole',
    'Nurse at Bellwether Clinic',
    31, -27,
    [[31, -27], [33, -30], [31, -27]],
    [
      'Hello. Rachel Cole. Are you settling in all right?',
      'I work with the doctor. You would be surprised what people tell nurses.',
      'I found an old register with names that do not exist in our current system.'
    ],
    { coat: 0x668b83, skin: 0x966b52, hair: 0x211b19, longHair: true }
  );

  makeResident(
    'June Parker',
    'Waitress at the Bluebird Diner',
    -20, -26,
    [[-20, -26], [-18, -29], [-20, -26]],
    [
      'Hi. You must be the new journalist. I am June.',
      'Martha says I talk too much. I think people here just do not talk enough.',
      'I found something in the diner storeroom. A photograph. Martha did not want me looking at it.'
    ],
    { coat: 0x8b5145, skin: 0xe0b28c, hair: 0x75432d, longHair: true }
  );

  makeResident(
    'Oliver and Maisie',
    'Local schoolchildren',
    -8, -29,
    [[-8, -29], [-5, -31], [-8, -29]],
    [
      'Are you the newspaper person?',
      'We know a story about a house where nobody lives, but somebody leaves the lights on.',
      'We drew it at school. Our teacher took the picture away.'
    ],
    { coat: 0x526b83, skin: 0xd3a17f, hair: 0x6a4935 }
  );
}


function getPersonLabel(person) {
  return person.knownName ? person.name : person.description;
}

function getPersonTitle(person) {
  if (!person.knownName) return person.description;

  if (person.knownRole) {
    return `${person.name} · ${person.role}`;
  }

  return person.name;
}

function moveCameraForDialogue(person) {
  if (dialogueCameraFrame) {
    cancelAnimationFrame(dialogueCameraFrame);
  }

  // Save the player's original camera position and orientation.
  dialogueCameraOriginal = {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone()
  };

  const residentPosition = person.group.position;

  // Position the camera in front of the resident.
  const direction = new THREE.Vector3(
    camera.position.x - residentPosition.x,
    0,
    camera.position.z - residentPosition.z
  ).normalize();

  const targetPosition = new THREE.Vector3(
    residentPosition.x + direction.x * 2.3,
    residentPosition.y + 1.65,
    residentPosition.z + direction.z * 2.3
  );

  const lookTarget = new THREE.Vector3(
    residentPosition.x,
    residentPosition.y + 1.65,
    residentPosition.z
  );

  const lookObject = new THREE.Object3D();
  lookObject.position.copy(targetPosition);
  lookObject.lookAt(lookTarget);

  const targetQuaternion = lookObject.quaternion.clone();

  animateDialogueCamera(
    targetPosition,
    targetQuaternion,
    650
  );
}

function restoreDialogueCamera() {
  if (!dialogueCameraOriginal) return;

  if (dialogueCameraFrame) {
    cancelAnimationFrame(dialogueCameraFrame);
  }

  const originalPosition = dialogueCameraOriginal.position.clone();
  const originalQuaternion = dialogueCameraOriginal.quaternion.clone();

  animateDialogueCamera(
    originalPosition,
    originalQuaternion,
    450,
    () => {
      dialogueCameraOriginal = null;

      if (started && !journalOpen) {
        renderer.domElement.requestPointerLock();
      }
    }
  );
}

function animateDialogueCamera(targetPosition, targetQuaternion, duration, onComplete) {
  if (dialogueCameraFrame) {
    cancelAnimationFrame(dialogueCameraFrame);
  }

  const startPosition = camera.position.clone();
  const startQuaternion = camera.quaternion.clone();
  const startTime = performance.now();

  function animateCamera(now) {
    const progress = Math.min((now - startTime) / duration, 1);

    // Smooth ease-in/ease-out.
    const eased = progress * progress * (3 - 2 * progress);

    camera.position.lerpVectors(
      startPosition,
      targetPosition,
      eased
    );

    camera.quaternion.slerpQuaternions(
      startQuaternion,
      targetQuaternion,
      eased
    );

    if (progress < 1) {
      dialogueCameraFrame = requestAnimationFrame(animateCamera);
    } else {
      dialogueCameraFrame = null;

      if (onComplete) onComplete();
    }
  }

  dialogueCameraFrame = requestAnimationFrame(animateCamera);
}

function talkToResident(person) {
  document.exitPointerLock();

  person.conversationCount++;

  const firstMeeting = person.conversationCount === 1;
  const opening = firstMeeting
    ? getFirstMeeting(person)
    : getOpeningLine(person);

  // Some residents introduce themselves during the first conversation.
  const introductions = {
    'Arthur Bell': false,
    'Martha Ellis': false,
    'Frank Miller': false,
    'Eleanor Price': false,
    'Daniel Reed': false,
    'Lucy Harris': false,
    'Mayor Margaret Whitmore': true,
    'Deputy Thomas Hale': true,
    'Dr. Samuel Bennett': true,
    'Nurse Rachel Cole': true,
    'June Parker': true,
    'Oliver and Maisie': false
  };

  if (firstMeeting && introductions[person.name]) {
    person.knownName = true;
  }

  currentMessage = {
    title: getPersonTitle(person),
    text: opening,
    person
  };

  dialogueOpen = true;

  moveCameraForDialogue(person);
  renderDialogue();

  if (person.name === 'Arthur Bell' && storyStep >= 1) {
    objective = 'Speak to residents about Evelyn Shaw.';

    addJournalEntry(
      'An assignment from Arthur',
      'The editor mentioned a woman named Evelyn Shaw. I should ask around town.'
    );

    updateObjective();
  }
}

function getFirstMeeting(person) {
  const firstMeetings = {
    'Arthur Bell': 'You must be the new reporter. Come in. I have been expecting you.',
    'Martha Ellis': 'Coffee? Sorry, force of habit. You look like you could use some.',
    'Frank Miller': 'Need something? The shop is open, if that is what you are wondering.',
    'Eleanor Price': 'You are new here. I do not believe I have seen you before.',
    'Daniel Reed': 'Car trouble? No? Then what brings you over here?',
    'Lucy Harris': 'Hello. Are you new? You do not look like you live around here.',
    'Mayor Margaret Whitmore': 'Welcome to Bellwether. I hope you find your stay pleasant.',
    'Deputy Thomas Hale': 'Evening. Everything all right?',
    'Dr. Samuel Bennett': 'Good evening. Are you looking for the clinic?',
    'Nurse Rachel Cole': 'Hello. Are you feeling quite all right?',
    'June Parker': 'Hi. You look lost. Can I help?',
    'Oliver and Maisie': 'Are you the person who has just moved here?'
  };

  return firstMeetings[person.name] || 'Hello. Can I help you?';
}

function getOpeningLine(person) {
  const openings = {
    'Arthur Bell': 'Back again? Have you found anything worth printing?',
    'Martha Ellis': 'Coffee? Or have you come to ask me more questions?',
    'Frank Miller': 'Back again. Something else you need?',
    'Eleanor Price': 'I have been thinking about our conversation.',
    'Daniel Reed': 'I hope you are not getting yourself into trouble.',
    'Lucy Harris': 'Hello again. Did you find anything?',
    'Mayor Margaret Whitmore': 'I hope you are settling into Bellwether.',
    'Deputy Thomas Hale': 'You again. What is it this time?',
    'Dr. Samuel Bennett': 'I am between appointments. What would you like to know?',
    'Nurse Rachel Cole': 'Hello. I was wondering when you might come back.',
    'June Parker': 'Oh, good. Someone interesting to talk to.',
    'Oliver and Maisie': 'It is you again!'
  };

  return openings[person.name] || 'What would you like to know?';
}

function getResidentReply(person, question) {
  const q = question
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const story = person.story || {};

  if (!q) return 'Sorry, I missed that. What were you asking?';

  if (!person.conversationContext) {
    person.conversationContext = {
      lastTopic: null,
      lastQuestion: '',
      lastReply: ''
    };
  }

  const context = person.conversationContext;

  const has = (...words) => words.some(word => q.includes(word));

  const followUp = has(
    'why', 'how', 'when', 'where', 'who', 'what happened',
    'what do you mean', 'tell me more', 'go on',
    'explain', 'really', 'are you sure', 'and then',
    'what else', 'can you explain', 'how do you know'
  );

  // Identity.
  if (has(
    'your name', 'who are you', 'what is your name',
    'whats your name', 'introduce yourself',
    'may i know your name', 'who am i talking to'
  )) {
    if (!person.knownName && (person.nameOpen || person.trust >= 1)) {
      person.knownName = true;
      return `My name is ${person.name}.`;
    }

    if (person.knownName) {
      return `I told you before. My name is ${person.name}.`;
    }

    return 'I do not usually give my name to people I have only just met.';
  }

  // Occupation.
  if (has(
    'what do you do', 'your occupation', 'your profession',
    'where do you work', 'what is your job',
    'what is your role', 'what is your position'
  )) {
    if (!person.knownRole && person.roleOpen) {
      person.knownRole = true;
      return `I work as ${person.role.toLowerCase()}.`;
    }

    if (person.knownRole) {
      return `As I mentioned, I am ${person.role.toLowerCase()}.`;
    }

    return 'I would rather not discuss my work with someone I barely know.';
  }

  let topic = null;

  // Evelyn and her disappearance.
  if (has(
    'evelyn', 'shaw', 'missing woman', 'missing girl',
    'that woman', 'the woman', 'the girl who disappeared',
    'the missing person'
  )) {
    topic = 'evelyn';
  }

  // Family.
  else if (has(
    'family', 'mother', 'father', 'parents', 'husband',
    'wife', 'daughter', 'son', 'children', 'sister',
    'brother', 'relatives', 'grandmother', 'grandfather'
  )) {
    topic = 'family';
  }

  // Town.
  else if (has(
    'bellwether', 'this town', 'the town', 'townspeople',
    'locals', 'community', 'residents', 'village',
    'population', 'people here'
  )) {
    topic = 'town';
  }

  // Secrets.
  else if (has(
    'secret', 'hiding', 'cover up', 'covering up',
    'lie', 'lying', 'truth', 'what happened',
    'what are you hiding', 'conspiracy', 'suspicious',
    'not telling me', 'keeping from me', 'honest with me'
  )) {
    topic = 'secret';
  }

  // Personal life.
  else if (has(
    'yourself', 'your life', 'your past', 'your job',
    'how are you', 'what about you', 'your story',
    'childhood', 'your childhood', 'your memories',
    'your experience', 'your feelings'
  )) {
    topic = 'personal';
  }

  // A short follow-up should refer to the last subject.
  if (!topic && followUp && context.lastTopic) {
    topic = context.lastTopic;
  }

  if (topic) {
    if (!person.askedAbout.includes(topic)) {
      person.askedAbout.push(topic);
    }

    person.trust += 1;

    const answer = story[topic];

    if (topic === 'secret' && person.trust < 2) {
      context.lastTopic = topic;
      return 'That is rather personal. We hardly know each other. Perhaps ask me something else first.';
    }

    if (answer) {
      context.lastTopic = topic;
      context.lastQuestion = question;
      context.lastReply = answer;
      return answer;
    }
  }

  // Photographs and physical evidence.
  if (has(
    'photo', 'photograph', 'picture', 'image',
    'portrait', 'class photo', 'old photograph'
  )) {
    context.lastTopic = 'photograph';

    if (person.name === 'June Parker') {
      return 'It was old. Really old. A woman was standing outside the diner. There was writing on the back, but I could not make all of it out. Martha was furious when she found me looking.';
    }

    if (person.name === 'Eleanor Price') {
      return 'There was a class photograph. One of the children had been scratched out. I remember because I used to keep that photograph on my desk.';
    }

    if (person.name === 'Martha Ellis') {
      return 'I remember someone leaving a photograph behind. I did not think much of it at the time.';
    }

    return 'A photograph? I cannot think of one in particular. Why do you ask?';
  }

  // Memory and forgetting.
  if (has(
    'remember', 'forget', 'forgotten', 'memory',
    'memories', 'recall', 'recognise', 'recognize',
    'remembering', 'forgetting'
  )) {
    context.lastTopic = 'memory';

    if (person.name === 'Eleanor Price') {
      return 'I remember the handwriting. I remember the classroom. But the face is gone. It is as though somebody rubbed it out.';
    }

    if (person.name === 'Dr. Samuel Bennett') {
      return 'I have seen people forget things they should have remembered perfectly well. I cannot explain it clinically.';
    }

    if (person.name === 'Oliver and Maisie') {
      return 'Sometimes grown-ups forget things we all know happened. But we remember. We write things down.';
    }

    return 'People forget things. That is ordinary enough. What is strange is when everybody forgets the same thing.';
  }

  // Police and authorities.
  if (has(
    'police', 'sheriff', 'deputy', 'law', 'arrest',
    'investigation', 'officer', 'crime', 'report',
    'case', 'missing persons'
  )) {
    context.lastTopic = 'police';

    if (person.name === 'Deputy Thomas Hale') {
      return 'I am the deputy. If you have a specific concern, you can tell me. But I cannot promise you will like what I have to say.';
    }

    if (person.name === 'Daniel Reed') {
      return 'Hale and I have known each other a long time. There are things between us that are best left alone.';
    }

    if (person.name === 'Mayor Margaret Whitmore') {
      return 'The police department is perfectly capable of handling its own affairs. I would not involve yourself unnecessarily.';
    }

    return 'You would have to ask the deputy about that. I try not to get involved in police business.';
  }

  // Records and newspapers.
  if (has(
    'record', 'records', 'document', 'documents',
    'archive', 'archives', 'register', 'file',
    'files', 'paperwork', 'newspaper', 'gazette',
    'edition', 'article', 'old paper', 'newspaper office'
  )) {
    context.lastTopic = 'records';

    if (person.name === 'Arthur Bell') {
      return 'I have spent years going through the Gazette archives. There are gaps where there should be complete editions. I cannot tell you why.';
    }

    if (person.name === 'Nurse Rachel Cole') {
      return 'That is exactly what troubles me. The old register exists, but some of those names are nowhere in the current system.';
    }

    if (person.name === 'Dr. Samuel Bennett') {
      return 'Medical records are supposed to be carefully maintained. I have never been comfortable with what went missing.';
    }

    if (person.name === 'Mayor Margaret Whitmore') {
      return 'Municipal records are not always as straightforward as people imagine. Some things are archived, some are amended.';
    }

    if (person.name === 'Eleanor Price') {
      return 'The school registers were kept for decades. I remember names that I cannot find in the newer books.';
    }

    return 'I do not know much about the records. You might want to ask someone who works with them.';
  }

  // People leaving or disappearing.
  if (has(
    'leave', 'leaving', 'left town', 'disappear',
    'disappeared', 'gone away', 'moved away',
    'vanished', 'where did they go', 'where did she go',
    'where did he go', 'run away', 'ran away'
  )) {
    context.lastTopic = 'disappearance';

    if (person.name === 'Frank Miller') {
      return 'People come and go. I have seen plenty of cars leave this town. What bothers me is how quickly everyone stops asking where they went.';
    }

    if (person.name === 'Daniel Reed') {
      return 'I have thought about leaving myself. Sometimes staying is easier than explaining why you want to go.';
    }

    if (person.name === 'June Parker') {
      return 'I am saving up to leave. I do not want to spend my whole life here. Is that so terrible?';
    }

    if (person.name === 'Lucy Harris') {
      return 'My mother says people who leave have their reasons. But she gets upset whenever I ask about the people who used to live here.';
    }

    return 'People leave for all sorts of reasons. At least, that is what everyone says.';
  }

  // Follow-up questions about the previous answer.
  if (followUp && context.lastTopic) {
    const followUps = {
      evelyn: 'I wish I could tell you more. I have already said what I remember about Evelyn.',
      family: 'It is not something I talk about very often. Some things are easier left in the past.',
      town: 'There is more to this town than you might think. But you will have to discover that for yourself.',
      secret: 'I have said enough for now. Please do not push me.',
      personal: 'I do not often talk about myself. I hope you understand.',
      photograph: 'I have told you what I know about that photograph. I am not sure what else I can add.',
      memory: 'That is the strange part. I know something happened, but the details are slipping away.',
      police: 'I would be careful about asking too many questions about the police.',
      records: 'You should look at the original documents if you can find them.',
      disappearance: 'I do not know where they went. That is what makes it so unsettling.'
    };

    return followUps[context.lastTopic] ||
      'I am not sure what else I can tell you about that.';
  }

  // Character-specific fallback responses.
  const fallback = {
    'Arthur Bell': 'Look, I have a newspaper to run. But if you find something interesting, bring it to me. I would rather hear it from you than read about it somewhere else.',
    'Martha Ellis': 'You know, you can ask me things. I might not answer everything, but I am a better listener than people give me credit for.',
    'Frank Miller': 'I am not much of a talker. If you have a particular question, ask it plainly.',
    'Eleanor Price': 'That is an interesting question. I am afraid I need a little more to go on. My memory is not what it used to be.',
    'Daniel Reed': 'You journalists always want a straight answer. Sometimes there is not one.',
    'Lucy Harris': 'I do not really know. You could ask me something else, though. I like talking to someone who listens.',
    'Mayor Margaret Whitmore': 'I am afraid I have other matters to attend to. If you have a question about town business, be specific.',
    'Deputy Thomas Hale': 'Could you be more specific? I would not want to give you the wrong impression.',
    'Dr. Samuel Bennett': 'I would be happy to discuss that, but I am not quite sure what you are asking.',
    'Nurse Rachel Cole': 'I might know something about that. Could you explain what you mean?',
    'June Parker': 'I could tell you a few things, actually. Just ask me properly. I am not as discreet as Martha would like.',
    'Oliver and Maisie': 'Can you ask that in a different way? We know lots of things. Just not always the grown-up words for them.'
  };

  return fallback[person.name] ||
    'I am not quite sure what you mean. Could you explain a little more?';
}

function respondToResident(person, question) {
  const reply = getResidentReply(person, question);

  const speaker = person.knownName
    ? person.name
    : person.description;

  currentMessage = {
    title: getPersonTitle(person),
    text: `You: ${question}\n\n${speaker}: ${reply}`,
    person
  };

  renderDialogue();
}

function discoverClue(title, text) {
  if (discoveredClues.some(clue => clue.title === title)) return;

  discoveredClues.push({ title, text });

  addJournalEntry(`Clue: ${title}`, text);
}

function showMessage(title, text) {
  dialogueOpen = true;
  currentMessage = { title, text };
  renderDialogue();
}



function renderDialogue() {
  let panel = document.getElementById('dialogue-panel');

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'dialogue-panel';
    document.body.appendChild(panel);
  }

  const person = currentMessage.person;

  const dialogueTitle = person
  ? getPersonTitle(person)
  : currentMessage.title;

  panel.innerHTML = `
    <div class="dialogue-inner">
      <div class="dialogue-title">
        ${escapeHTML(dialogueTitle)}
      </div>

      <div class="dialogue-text">
        ${escapeHTML(currentMessage.text).replace(/\n/g, '<br>')}
      </div>

      ${
        person
          ? `
            <form id="conversation-form">
              <input
                id="conversation-input"
                type="text"
                maxlength="300"
                autocomplete="off"
                placeholder="Ask this person something..."
              >
              <button type="submit" id="conversation-send">SEND</button>
            </form>
            <div class="dialogue-hint">
              TYPE YOUR QUESTION · ENTER TO SEND · ESC TO CLOSE
            </div>
          `
          : `
            <div class="dialogue-hint">
              PRESS E OR ENTER TO CONTINUE
            </div>
          `
      }
    </div>
  `;

  panel.style.display = 'flex';

  if (person) {
    const form = document.getElementById('conversation-form');
    const input = document.getElementById('conversation-input');

    form.addEventListener('submit', event => {
      event.preventDefault();
      event.stopPropagation();

      const question = input.value.trim();

      if (!question) {
        input.focus();
        return;
      }

      respondToResident(person, question);
    });

    input.focus();
  }
}

function closeDialogue() {
  dialogueOpen = false;

  const panel = document.getElementById('dialogue-panel');

  if (panel) {
    panel.style.display = 'none';
  }

  restoreDialogueCamera();
}

  // Restore mouse control after closing dialogue.
  if (started && !journalOpen) {
    renderer.domElement.requestPointerLock();
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}


function nearestInteraction() {
  let nearest = null;
  let best = Infinity;

  for (const item of interactables) {
    const x = item.resident
      ? item.resident.group.position.x
      : item.x;

    const z = item.resident
      ? item.resident.group.position.z
      : item.z;

    const distance = Math.hypot(
      camera.position.x - x,
      camera.position.z - z
    );

    if (distance < item.radius && distance < best) {
      best = distance;
      nearest = item;
    }
  }

  return nearest;
}

function interact() {
  if (dialogueOpen) {
    closeDialogue();
    return;
  }

  const item = nearestInteraction();

  if (item) {
    item.action();
  }
}

function updatePrompt() {
  const prompt = document.getElementById('interaction-prompt');
  if (!prompt) return;

  if (dialogueOpen || journalOpen) {
    prompt.style.display = 'none';
    return;
  }

  const item = nearestInteraction();

  if (item) {
    prompt.textContent = `[ E ]  ${
  item.resident ? getPersonLabel(item.resident) : item.title
}`;
    prompt.style.display = 'block';
  } else {
    prompt.style.display = 'none';
  }
}

function updateJournal() {
  const panel = document.getElementById('journal-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="journal-inner">
      <div class="journal-heading">FIELD NOTES</div>
      <div class="journal-subheading">THE BELLWETHER GAZETTE · DAY ${dayNumber}</div>
      <div class="journal-section">CURRENT OBJECTIVE</div>
      <p>${escapeHTML(objective)}</p>
      <div class="journal-section">OBSERVATIONS</div>
      ${
        journalEntries.length
          ? journalEntries.map(entry => `
              <div class="journal-entry">
                <strong>${escapeHTML(entry.title)}</strong>
                <p>${escapeHTML(entry.text)}</p>
              </div>
            `).join('')
          : '<p>Your notebook is empty.</p>'
      }
      <div class="journal-hint">PRESS J TO CLOSE</div>
    </div>
  `;
}

function toggleJournal() {
  if (dialogueOpen) return;

  journalOpen = !journalOpen;
  const panel = document.getElementById('journal-panel');

  if (panel) panel.style.display = journalOpen ? 'flex' : 'none';
  if (journalOpen) updateJournal();

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
}

// ============================================================
// INTERFACE
// ============================================================

function createInterface() {
  const style = document.createElement('style');
  style.textContent = `
    #game {
      position: fixed;
      inset: 0;
      overflow: hidden;
      background: #111820;
    }

    #game canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    #game-hud {
      position: fixed;
      inset: 0;
      pointer-events: none;
      color: #e8dfcd;
      font-family: Georgia, serif;
      z-index: 5;
    }

    #objective-hud {
      position: absolute;
      top: 28px;
      left: 32px;
      max-width: 320px;
      font-size: 14px;
      line-height: 1.6;
      text-shadow: 0 2px 5px #000;
    }

    #objective-hud small {
      display: block;
      color: #c1a77c;
      letter-spacing: 2px;
      font: 10px Arial, sans-serif;
      margin-bottom: 7px;
    }

    #interaction-prompt {
      display: none;
      position: absolute;
      bottom: 16%;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 18, 21, 0.82);
      border: 1px solid rgba(220, 205, 175, 0.4);
      padding: 12px 20px;
      font: 12px Arial, sans-serif;
      letter-spacing: 1px;
    }

    #crosshair {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 4px;
      height: 4px;
      background: rgba(240, 232, 211, 0.8);
      border-radius: 50%;
      transform: translate(-50%, -50%);
    }

    #controls-hud {
      position: absolute;
      bottom: 24px;
      left: 30px;
      font: 10px Arial, sans-serif;
      letter-spacing: 1px;
      line-height: 1.9;
      color: rgba(230, 222, 205, 0.65);
    }

    #dialogue-panel, #journal-panel {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 20;
      align-items: flex-end;
      justify-content: center;
      background: rgba(0,0,0,0.28);
      pointer-events: auto;
    }

    .dialogue-inner {
      width: min(760px, calc(100% - 40px));
      margin-bottom: 8vh;
      padding: 28px 34px;
      background: rgba(18, 21, 23, 0.96);
      border: 1px solid #74654e;
      color: #e8dfcd;
      box-shadow: 0 10px 50px #0009;
    }

    .dialogue-title {
      color: #d5b982;
      font-size: 19px;
      margin-bottom: 14px;
    }

    .dialogue-text {
      white-space: normal;
      font-size: 16px;
      line-height: 1.75;
    }

    .dialogue-hint, .journal-hint {
      margin-top: 22px;
      color: #a99b81;
      font: 10px Arial, sans-serif;
      letter-spacing: 2px;
    }

    #journal-panel {
      align-items: center;
      background: rgba(7, 9, 11, 0.88);
    }

    .journal-inner {
      width: min(700px, calc(100% - 44px));
      max-height: 80vh;
      overflow-y: auto;
      padding: 38px 44px;
      background: #d8ccb0;
      color: #29251f;
      box-shadow: 0 12px 70px #000;
    }

    .journal-heading {
      font: bold 29px Georgia, serif;
      letter-spacing: 3px;
    }

    .journal-subheading {
      margin-top: 8px;
      font: 10px Arial, sans-serif;
      letter-spacing: 2px;
      color: #70634d;
    }

    .journal-section {
      margin-top: 28px;
      padding-bottom: 7px;
      border-bottom: 1px solid #9d9076;
      font: bold 11px Arial, sans-serif;
      letter-spacing: 2px;
    }

    .journal-entry {
      margin-top: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #b8aa8f;
    }

    .journal-entry p, .journal-inner p {
      font: 14px/1.65 Georgia, serif;
    }

    .journal-hint {
      color: #655944;
    }

    #title-screen {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      color: #e9dfcc;
      background:
        linear-gradient(rgba(9,13,18,.45), rgba(9,13,18,.92)),
        radial-gradient(ellipse at 50% 60%, #46505a, #111820 70%);
      font-family: Georgia, serif;
    }

    .title-content {
      width: min(650px, calc(100% - 40px));
    }

    .title-eyebrow {
      color: #c1a77c;
      font: 11px Arial, sans-serif;
      letter-spacing: 5px;
      margin-bottom: 25px;
    }

    .title-content h1 {
      font-size: clamp(36px, 7vw, 70px);
      font-weight: normal;
      line-height: 1.05;
      letter-spacing: 2px;
      margin: 0;
    }

    .title-tagline {
      color: #b7b1a6;
      font-size: 15px;
      font-style: italic;
      margin: 24px 0 38px;
    }

    #start-game {
      pointer-events: auto;
      cursor: pointer;
      padding: 15px 32px;
      border: 1px solid #b79b6d;
      color: #e9dfcc;
      background: rgba(20, 24, 27, .7);
      font: 11px Arial, sans-serif;
      letter-spacing: 3px;
    }

    #start-game:hover {
      background: #6c5840;
    }

    .title-foot {
      margin-top: 38px;
      color: #88877f;
      font: 10px Arial, sans-serif;
      letter-spacing: 2px;
    }
  `;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.id = 'game-hud';
  hud.innerHTML = `
    <div id="objective-hud">
      <small id="chapter-label">CHAPTER ONE · A FRESH START</small>
      <span id="objective-text">${objective}</span>
    </div>
    <div id="crosshair"></div>
    <div id="interaction-prompt"></div>
    <div id="controls-hud">
      WASD — MOVE<br>
      MOUSE — LOOK<br>
      E — INTERACT<br>
      J — FIELD NOTES<br>
      F — FLASHLIGHT<br>
      ESC — RELEASE MOUSE
    </div>
  `;
  document.body.appendChild(hud);

  const journal = document.createElement('div');
  journal.id = 'journal-panel';
  document.body.appendChild(journal);

  const title = document.createElement('div');
  title.id = 'title-screen';
  title.innerHTML = `
    <div class="title-content">
      <div class="title-eyebrow">A PLACE THAT SHOULD NOT EXIST</div>
      <h1>THE TOWN<br>THAT FORGOT</h1>
      <div class="title-tagline">Some towns keep secrets. This one has forgotten them.</div>
      <button id="start-game">BEGIN YOUR STORY</button>
      <div class="title-foot">A NARRATIVE MYSTERY · BELLWETHER, USA</div>
    </div>
  `;
  document.body.appendChild(title);

  document.getElementById('start-game').addEventListener('click', startGame);
}

// ============================================================
// SKY, LIGHTING AND ATMOSPHERE
// ============================================================

function buildSky() {
  scene.background = new THREE.Color(0x66717c);
  scene.fog = new THREE.FogExp2(0x66717c, 0.0038);

  const skyGeometry = new THREE.SphereGeometry(400, 32, 24);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColour: { value: new THREE.Color(0x202c3d) },
      middleColour: { value: new THREE.Color(0x77818a) },
      horizonColour: { value: new THREE.Color(0xb1a18d) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColour;
      uniform vec3 middleColour;
      uniform vec3 horizonColour;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 colour = mix(middleColour, topColour, smoothstep(0.05, 0.8, h));
        colour = mix(horizonColour, colour, smoothstep(-0.12, 0.12, h));
        gl_FragColor = vec4(colour, 1.0);
      }
    `
  });

  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.renderOrder = -10;
  scene.add(sky);

  // Distant moon.
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xe1ded2 })
  );
  moon.position.set(-90, 90, -260);
  scene.add(moon);

  // A subtle moon halo, fixed in the world.
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const ctx = haloCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(220,225,230,0.18)');
  gradient.addColorStop(1, 'rgba(220,225,230,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(haloCanvas),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  halo.position.copy(moon.position);
  halo.lookAt(0, 0, 0);
  scene.add(halo);

  // Stars.
  const starPositions = [];
  for (let i = 0; i < 650; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const radius = 350;
    starPositions.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
  );

  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: 0xe4e5e8,
      size: 1.1,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.65
    })
  );
  scene.add(stars);
}

function buildLighting() {
  const ambient = new THREE.HemisphereLight(0xc2c8d0, 0x555044, 1.35);
  scene.add(ambient);

  const moonlight = new THREE.DirectionalLight(0xc3cbd6, 1.1);
  moonlight.position.set(-50, 90, -70);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(2048, 2048);
  moonlight.shadow.camera.left = -130;
  moonlight.shadow.camera.right = 130;
  moonlight.shadow.camera.top = 130;
  moonlight.shadow.camera.bottom = -130;
  moonlight.shadow.camera.near = 1;
  moonlight.shadow.camera.far = 240;
  moonlight.shadow.bias = -0.0002;
  scene.add(moonlight);

  // Flashlight attached to the camera.
  flashlight = new THREE.SpotLight(0xe5e9ee, 3.2, 32, Math.PI / 7, 0.35, 1.2);
  flashlight.position.set(0, -0.12, 0.1);
  flashlight.target.position.set(0, -0.2, -8);
  camera.add(flashlight);
  camera.add(flashlight.target);

  const fill = new THREE.PointLight(0xffd6a1, 0.3, 18);
  fill.position.set(0, 2.5, -2);
  scene.add(fill);
}

// ============================================================
// PLAYER AND MOVEMENT
// ============================================================

function setupPlayer() {
  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    650
  );

  // Start on the road entering town.
  camera.position.set(0, 1.7, 105);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
}

function canMoveTo(x, z) {
  // Keep player inside the town.
  if (x < -118 || x > 118 || z < -150 || z > 120) return false;

  for (const c of colliders) {
    const closestX = Math.max(c.x - c.width / 2, Math.min(x, c.x + c.width / 2));
    const closestZ = Math.max(c.z - c.depth / 2, Math.min(z, c.z + c.depth / 2));
    const dx = x - closestX;
    const dz = z - closestZ;

    if (Math.hypot(dx, dz) < town.playerRadius) return false;
  }

  return true;
}

function updateMovement(delta) {
  if (!started || dialogueOpen || journalOpen) return;

  const direction = new THREE.Vector3();

  if (keys.KeyW || keys.ArrowUp) direction.z -= 1;
  if (keys.KeyS || keys.ArrowDown) direction.z += 1;
  if (keys.KeyA || keys.ArrowLeft) direction.x -= 1;
  if (keys.KeyD || keys.ArrowRight) direction.x += 1;

  if (direction.lengthSq() > 0) {
    direction.normalize();
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

    const step = town.playerSpeed * delta;
    const nextX = camera.position.x + direction.x * step;
    const nextZ = camera.position.z + direction.z * step;

    if (canMoveTo(nextX, camera.position.z)) camera.position.x = nextX;
    if (canMoveTo(camera.position.x, nextZ)) camera.position.z = nextZ;
  }

  // A small gravity system keeps the camera grounded.
  velocityY -= 18 * delta;
  camera.position.y += velocityY * delta;

  if (camera.position.y < 1.7) {
    camera.position.y = 1.7;
    velocityY = 0;
    isOnGround = true;
  }
}

// ============================================================
// GAME START AND INPUT
// ============================================================

function startGame() {
  if (started) return;
  started = true;

  const title = document.getElementById('title-screen');
  if (title) title.style.display = 'none';

  renderer.domElement.requestPointerLock();
  showMessage(
    'Bellwether, 8:42 PM',
    'The bus drops you at the edge of town. Your suitcase is heavier than you remember. Somewhere beyond the trees, a sign reads: BELLWETHER — A GOOD PLACE TO CALL HOME.\n\nYou have accepted a job at the Bellwether Gazette. Your new apartment is above a hardware store, and your editor is expecting you in the morning.'
  );

  objective = 'Find the Bellwether Gazette.';
  updateObjective();
}



function setupInput() {
  document.addEventListener('keydown', event => {
    // Resident conversations must never trigger gameplay controls.
    if (dialogueOpen && currentMessage?.person) {
      if (event.code === 'Escape') {
        event.preventDefault();
        closeDialogue();
      }
      return;
    }

    const typing = event.target &&
      (event.target.tagName === 'INPUT' ||
       event.target.tagName === 'TEXTAREA');

    if (typing) return;

    keys[event.code] = true;

    if (event.code === 'KeyE' && !event.repeat) {
      if (dialogueOpen) {
        closeDialogue();
      } else {
        interact();
      }
    }

    if (event.code === 'KeyJ' && !event.repeat) {
      toggleJournal();
    }

    if (event.code === 'KeyF' && !event.repeat && flashlight) {
      flashlightOn = !flashlightOn;
      flashlight.visible = flashlightOn;
    }

    if (
      event.code === 'Enter' &&
      dialogueOpen &&
      !currentMessage?.person
    ) {
      closeDialogue();
    }

    if (event.code === 'Escape' && dialogueOpen) {
      closeDialogue();
    }
  }, true);

  document.addEventListener('keyup', event => {
    keys[event.code] = false;
  });

  document.addEventListener('mousemove', event => {
    if (!pointerLocked || dialogueOpen || journalOpen) return;

    yaw -= event.movementX * 0.0022;
    pitch -= event.movementY * 0.0022;
    pitch = Math.max(-1.35, Math.min(1.35, pitch));

    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  });

  document.addEventListener('click', () => {
    if (started && !pointerLocked && !dialogueOpen && !journalOpen) {
      renderer.domElement.requestPointerLock();
    }
  });

  window.addEventListener('resize', onResize);
}

function onResize() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============================================================
// OBJECTIVE DISPLAY
// ============================================================

function updateObjective() {
  const objectiveText = document.getElementById('objective-text');
  const chapterLabel = document.getElementById('chapter-label');

  if (objectiveText) objectiveText.textContent = objective;
  if (chapterLabel) chapterLabel.textContent =
    `CHAPTER ONE · ${currentChapter.toUpperCase()}`;
}

// ============================================================
// MAIN SCENE
// ============================================================

function buildWorld() {
  buildGround();
  buildTownSquare();
  buildDiner();
  buildGasStation();
  buildNewspaperOffice();
  buildOtherBuildings();
  buildResidentialStreets();

  // Streetlights along the main roads.
  for (let z = -115; z <= 100; z += 28) {
    makeStreetLight(-11, z);
    makeStreetLight(11, z);
  }

  // Extra parked cars around town.
  makeCar(-41, -52, 0x414a54);
  makeCar(35, -52, 0x59616a);
  makeCar(53, 48, 0x7a493c);

  buildResidents();

  // A notice near the town entrance.
  addBox(scene, 0, 2, 87, 0.25, 4, 0.25, materials.wood);
  addBox(scene, 0, 3.5, 87, 5.2, 1.8, 0.25, materials.darkWood);
  addTextSign(scene, 'WELCOME TO BELLWETHER', 0, 3.5, 87.16, 4.8, 1.25);

  addInteraction(
    0, 83, 4,
    'Town entrance sign',
    'A sign welcoming visitors to Bellwether.',
    () => {
      showMessage(
        'Welcome to Bellwether',
        'POPULATION 4,812. “A GOOD PLACE TO CALL HOME.” Someone has scratched a line through the population figure.'
      );
      discoverClue(
        'The town sign',
        'The population figure has been scratched out and written over several times.'
      );
    }
  );
}

// ============================================================
// ANIMATION
// ============================================================

function updateResidents(delta) {
  // NPC movement will go here.
}
function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (started) {
    updateMovement(delta);
    updateResidents(delta);
    updatePrompt();
  }

  renderer.render(scene, camera);
}

// ============================================================
// INITIALISE
// ============================================================

function init() {
  createInterface();

  scene = new THREE.Scene();
  clock = new THREE.Clock();

  setupPlayer();
  buildSky();
  createMaterials();
  buildLighting();

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  game.innerHTML = '';
  game.appendChild(renderer.domElement);

  // Build after materials and renderer are ready.
buildWorld();
setupInput();

addJournalEntry(
  'A new beginning',
  'I have moved to Bellwether to begin work at the local newspaper. The town seems quiet, almost sleepy. I should find the Gazette and meet my editor.'
);

updateObjective();
animate();
}

init();
