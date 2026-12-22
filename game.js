import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/*
  THE TOWN THAT FORGOT
  A first-person atmospheric mystery.
  Replace the contents of game.js with this complete file.

  Controls:
    WASD / arrows  Move
    Mouse          Look (click the game to capture the mouse)
    E              Interact
    J              Journal
    I              Inventory
    F              Flashlight
    ESC            Release mouse
*/

const game = document.getElementById('game');

let scene, camera, renderer, clock, flashlight;
let playerRotation = 0;
let playerPitch = 0;
let pointerLocked = false;
let gameStarted = false;
let currentChapter = 'The Last Road';
let activeInteraction = null;
let messageTimer = null;
let objective = 'Investigate your car.';
let journalOpen = false;
let inventoryOpen = false;
let messageOpen = false;
let flashlightOn = true;
let dinerDoorOpen = false;
let recordsDoorOpen = false;
let motelDoorOpen = false;
let roomNineUnlocked = false;

let insideRoomNine = false;
let roomNineBuilt = false;

const keys = Object.create(null);
const colliders = [];
const interactables = [];
const inventory = [];
const discoveredClues = [];

const storyFlags = {
  readMessage: false,
  foundPhotograph: false,
  leftCar: false,
  examinedSign: false,
  enteredTown: false,
  enteredDiner: false,
  heardRadio: false,
  readLedger: false,
  openedRecords: false,
  readFile: false,
  foundKey: false,
  openedRoomNine: false,
  examinedRoomPhoto: false,
  readRoomNote: false,
  heardTelephone: false,
  visitedChurch: false,
  foundGrave: false,
  readTownNotice: false
};

const playerRadius = 0.38;
const movementSpeed = 4.35;
const clockTime = () => new Date();

let objectiveBox, interactionPrompt, messageBox, journalPanel, inventoryPanel;
let chapterBox, crosshair, hintBox;

const mat = (color, roughness = 0.92, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const materials = {
  ground: mat(0x34343a),
  grass: mat(0x222b25),
  road: mat(0x24262d),
  pavement: mat(0x514e4b),
  brick: mat(0x66504a),
  brickLight: mat(0x71645a),
  wood: mat(0x49372c),
  darkWood: mat(0x2b211d),
  fadedWood: mat(0x76604b),
  roof: mat(0x25262a),
  metal: mat(0x41464a, 0.55, 0.45),
  glass: new THREE.MeshStandardMaterial({
    color: 0x293a42,
    roughness: 0.28,
    metalness: 0.25,
    transparent: true,
    opacity: 0.68
  }),
  windowGlow: new THREE.MeshStandardMaterial({
    color: 0xb58b55,
    emissive: 0x6d421b,
    emissiveIntensity: 0.65
  }),
  interiorWall: mat(0x8b8173),
  floor: mat(0x4a4038),
  ceiling: mat(0x373331),
  counter: mat(0x563b2d),
  tile: mat(0x77736b),
  paper: mat(0xc8bda5),
  paperDark: mat(0x968b77),
  cloth: mat(0x464a49),
  red: mat(0x762e2b),
  green: mat(0x39483c),
  blue: mat(0x344b5a),
  yellow: mat(0x95804a),
  white: mat(0xbdb8ad),
  black: mat(0x111315)
};

function box(parent, x, y, z, w, h, d, material, castShadow = true) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(
  parent,
  x,
  y,
  z,
  top,
  bottom,
  height,
  material,
  sides = 12
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, sides),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCollider(x, z, halfWidth, halfDepth) {
  colliders.push({
    minX: x - halfWidth,
    maxX: x + halfWidth,
    minZ: z - halfDepth,
    maxZ: z + halfDepth
  });
}

function addPointLight(parent, color, intensity, distance, x, y, z) {
  const light = new THREE.PointLight(color, intensity, distance);
  light.position.set(x, y, z);
  light.castShadow = true;
  parent.add(light);
  return light;
}

function makeTextTexture(text, options = {}) {
  const canvas = document.createElement('canvas');
  const width = options.width || 1024;
  const height = options.height || 512;

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  context.fillStyle = options.background || '#d2c6ad';
  context.fillRect(0, 0, width, height);

  if (options.border !== false) {
    context.strokeStyle = options.borderColor || '#493b30';
    context.lineWidth = options.borderWidth || 12;
    context.strokeRect(12, 12, width - 24, height - 24);
  }

  context.textAlign = options.align || 'center';
  context.textBaseline = 'middle';
  context.fillStyle = options.color || '#30271f';

  const lines = String(text).split('\n');
  const fontSize = options.fontSize || 64;
  const lineHeight = options.lineHeight || fontSize * 1.25;

  context.font = `${options.weight || 'bold'} ${fontSize}px Georgia`;

  const startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    context.fillText(line, width / 2, startY + index * lineHeight);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addSign(parent, text, x, y, z, width, height, options = {}) {
  const texture = makeTextTexture(text, options);

  const signMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.85
  });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    signMaterial
  );

  sign.position.set(x, y, z);
  parent.add(sign);
  return sign;
}

function addInteraction(
  name,
  x,
  y,
  z,
  radius,
  action,
  description = 'Examine'
) {
  interactables.push({
    name,
    position: new THREE.Vector3(x, y, z),
    radius,
    action,
    description
  });
}

function nearestInteraction() {
  if (!camera) return null;

  let nearest = null;
  let nearestDistance = Infinity;

  for (const item of interactables) {
    const distance = camera.position.distanceTo(item.position);

    if (distance < item.radius && distance < nearestDistance) {
      const direction = item.position.clone().sub(camera.position);
      direction.y = 0;

      const forward = new THREE.Vector3(
        -Math.sin(playerRotation),
        0,
        -Math.cos(playerRotation)
      );

      if (direction.lengthSq() > 0.001) {
        direction.normalize();

        if (direction.dot(forward) > -0.15) {
          nearest = item;
          nearestDistance = distance;
        }
      }
    }
  }

  return nearest;
}

function addClue(title, text) {
  if (!discoveredClues.includes(title)) {
    discoveredClues.push(title);
  }

  updateJournal();
  showMessage(text, 6500);
}

function addItem(name, description) {
  if (!inventory.some(item => item.name === name)) {
    inventory.push({ name, description });
    updateInventory();
  }
}

function updateObjective(text) {
  objective = text;

  if (objectiveBox) {
    objectiveBox.textContent = text;
  }
}

function showMessage(text, duration = 5000) {
  if (!messageBox) return;

  messageBox.innerHTML = text.replace(/\n/g, '<br>');
  messageBox.classList.add('visible');
  messageOpen = true;

  clearTimeout(messageTimer);

  messageTimer = setTimeout(() => {
    messageBox.classList.remove('visible');
    messageOpen = false;
  }, duration);
}

function updateJournal() {
  if (!journalPanel) return;

  const clues = discoveredClues.length
    ? discoveredClues.map(clue => `<li>${clue}</li>`).join('')
    : '<li>You have not discovered anything yet.</li>';

  journalPanel.innerHTML = `
    <div class="panel-heading">JOURNAL</div>
    <p class="journal-chapter">${currentChapter}</p>
    <p class="journal-objective">${objective}</p>
    <div class="journal-divider"></div>
    <h3>Things you remember</h3>
    <ul>${clues}</ul>
    <p class="panel-close">Press J to close</p>
  `;
}

function updateInventory() {
  if (!inventoryPanel) return;

  const items = inventory.length
    ? inventory.map(item => `
        <li>
          <strong>${item.name}</strong>
          <span>${item.description}</span>
        </li>
      `).join('')
    : '<li>Your pockets are empty.</li>';

  inventoryPanel.innerHTML = `
    <div class="panel-heading">INVENTORY</div>
    <ul>${items}</ul>
    <p class="panel-close">Press I to close</p>
  `;
}

function toggleJournal() {
  journalOpen = !journalOpen;

  if (journalPanel) {
    journalPanel.classList.toggle('visible', journalOpen);
  }

  if (journalOpen) {
    updateJournal();
    document.exitPointerLock?.();
  }
}

function toggleInventory() {
  inventoryOpen = !inventoryOpen;

  if (inventoryPanel) {
    inventoryPanel.classList.toggle('visible', inventoryOpen);
  }

  if (inventoryOpen) {
    updateInventory();
    document.exitPointerLock?.();
  }
}

function interact() {
  const target = nearestInteraction();

  if (!target) {
    showMessage('There is nothing close enough to examine.');
    return;
  }

  target.action();
}

function createInterface() {
  game.innerHTML = `
    <div id="game-world"></div>

    <div id="game-ui">
      <div id="chapter-label"></div>
      <div id="objective-box"></div>
      <div id="interaction-prompt"></div>
      <div id="crosshair">+</div>
      <div id="hint-box">
        WASD MOVE &nbsp; · &nbsp; MOUSE LOOK &nbsp; · &nbsp; E INTERACT
      </div>
      <div id="message-box"></div>
      <div id="journal-panel"></div>
      <div id="inventory-panel"></div>
    </div>
  `;

  chapterBox = document.getElementById('chapter-label');
  objectiveBox = document.getElementById('objective-box');
  interactionPrompt = document.getElementById('interaction-prompt');
  crosshair = document.getElementById('crosshair');
  hintBox = document.getElementById('hint-box');
  messageBox = document.getElementById('message-box');
  journalPanel = document.getElementById('journal-panel');
  inventoryPanel = document.getElementById('inventory-panel');

  chapterBox.textContent = `PROLOGUE — ${currentChapter}`;
  objectiveBox.textContent = objective;

  updateJournal();
  updateInventory();
}

function showTitle() {
  game.innerHTML = `
    <div class="title-screen">
      <p class="eyebrow">A PLACE THAT SHOULD NOT EXIST</p>
      <h1>THE TOWN THAT FORGOT</h1>
      <p class="title-tagline">
        Some towns keep secrets. This one has forgotten them.
      </p>
      <button id="start-button">NEW GAME</button>
      <p class="title-footer">A FIRST-PERSON MYSTERY</p>
    </div>
  `;

  document.getElementById('start-button').addEventListener('click', startGame);
}

function createNightSky() {

  // PASTE THE COMPLETE SKY CODE HERE.
  // Sky dome, stars, moon glow and moon.

} // End createNightSky()

function buildPrologue() {
  // The roadside ground and the dark country road.
  box(scene, 0, -0.35, 0, 180, 0.5, 180, materials.grass);
  box(scene, 0, -0.08, 0, 13, 0.12, 180, materials.road);

  // Road markings.
  for (let z = -75; z < 80; z += 12) {
    box(scene, 0, 0.005, z, 0.13, 0.025, 5.2, materials.yellow);
  }

  // Roadside gravel.
  box(scene, -8.3, -0.17, 0, 3.5, 0.15, 180, materials.pavement);
  box(scene, 8.3, -0.17, 0, 3.5, 0.15, 180, materials.pavement);

  // The protagonist's abandoned car.
  const car = new THREE.Group();
  car.position.set(-3.5, 0, 31);
  scene.add(car);

  box(car, 0, 0.85, 0, 2.5, 0.95, 5.1, materials.red);
  box(car, 0, 1.55, -0.25, 2.1, 0.85, 2.5, materials.red);
  box(car, 0, 1.58, -0.25, 2.0, 0.68, 2.35, materials.glass);

  box(car, 0, 0.75, -2.58, 2.1, 0.3, 0.12, materials.metal);
  box(car, 0, 0.75, 2.58, 2.1, 0.3, 0.12, materials.metal);

  for (const x of [-1.25, 1.25]) {
    for (const z of [-1.65, 1.65]) {
      cylinder(
        car,
        x,
        0.52,
        z,
        0.48,
        0.48,
        0.22,
        materials.black,
        16
      );
    }
  }

  for (const x of [-0.85, 0.85]) {
    box(car, x, 0.92, -2.64, 0.48, 0.25, 0.08, materials.yellow);
  }

  addCollider(-3.5, 31, 1.5, 3.0);

  // A faint pool of light near the broken-down car.
  const carLight = new THREE.PointLight(0xb58b70, 0.55, 11);
  carLight.position.set(-3.5, 3.5, 31);
  scene.add(carLight);

  // Roadside sign.
  const sign = new THREE.Group();
  sign.position.set(6, 0, 5);
  scene.add(sign);

  box(sign, 0, 1.8, 0, 0.22, 3.6, 0.22, materials.darkWood);
  box(sign, 0, 3.25, 0, 4.4, 1.65, 0.22, materials.darkWood);
  addSign(
    sign,
    'WELCOME TO\nASHFORD',
    0,
    3.25,
    0.13,
    4.05,
    1.35,
    {
      background: '#a99b7d',
      color: '#30271f',
      fontSize: 78
    }
  );

  addCollider(6, 5, 2.3, 0.3);

  // A telephone pole and sagging wires.
  for (const z of [-20, 2, 24, 47, 70]) {
    cylinder(
      scene,
      9.2,
      4.2,
      z,
      0.13,
      0.16,
      8.4,
      materials.darkWood,
      8
    );

    box(scene, 9.2, 7.5, z, 1.5, 0.13, 0.16, materials.darkWood);
  }

  // Trees along the roadside.
  for (let i = 0; i < 32; i++) {
    const z = -75 + i * 4.7;
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (12 + (i % 4) * 2.2);

    cylinder(
      scene,
      x,
      2.1,
      z,
      0.35,
      0.5,
      4.2,
      materials.darkWood,
      7
    );

    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(2.5 + (i % 3) * 0.4, 6.2, 7),
      materials.green
    );

    foliage.position.set(x, 6.2, z);
    foliage.castShadow = true;
    scene.add(foliage);
  }

  // The glovebox note.
  addInteraction(
    'Glovebox note',
    -6.5,
    1.4,
    31,
    5,
    () => {
      if (!storyFlags.readMessage) {
        storyFlags.readMessage = true;

        addClue(
          'The message',
          'A folded note in the glovebox carries a message: “If you remember me, come before midnight.”'
        );

        showMessage(
          'The handwriting is familiar, but you cannot place it.\n\n“If you remember me, come before midnight.”',
          8000
        );

        updateObjective('Find out where the photograph was taken.');
      } else {
        showMessage(
          'The note is still in your hand. The ink has begun to run.'
        );
      }
    },
    'Read note'
  );

  // The photograph beside the car.
  addInteraction(
    'Photograph',
    -1.0,
    1.5,
    28.4,
    5,
    () => {
      if (!storyFlags.foundPhotograph) {
        storyFlags.foundPhotograph = true;

        addClue(
          'The photograph',
          'The photograph shows you standing outside the Ashford diner. You do not remember ever visiting this town.'
        );

        showMessage(
          'A photograph. You are standing outside a diner.\n\nBehind you, a sign reads ASHFORD.\n\nYou have never been here. You are almost certain.',
          8500
        );

        updateObjective('Examine the roadside sign.');
      } else {
        showMessage(
          'Your own face stares back from the photograph. The diner behind you looks familiar in a way you cannot explain.'
        );
      }
    },
    'Examine photograph'
  );

  // A distant light suggests the town is just beyond the road.
  addPointLight(scene, 0xd19b63, 0.8, 45, 0, 7, -48);

  addInteraction(
    'Ashford sign',
    6,
    2.4,
    5,
    5,
    () => {
      if (!storyFlags.examinedSign) {
        storyFlags.examinedSign = true;

        addClue(
          'The Ashford sign',
          'The sign welcomes visitors to Ashford. Someone has scratched a second line into the wood: “YOU HAVE BEEN HERE BEFORE.”'
        );

        showMessage(
          'ASHFORD\n\nSomeone has carved words into the back of the sign:\n\nYOU HAVE BEEN HERE BEFORE.',
          8000
        );

        updateObjective('Walk down the road towards Ashford.');
      } else {
        showMessage('The sign creaks softly in the wind.');
      }
    },
    'Examine sign'
  );

  // A telephone beside the road.
  const telephone = new THREE.Group();
  telephone.position.set(5.5, 0, 17);
  scene.add(telephone);

  box(telephone, 0, 1.35, 0, 0.85, 2.7, 0.55, materials.red);
  box(telephone, 0, 2.3, -0.31, 0.65, 0.55, 0.08, materials.paperDark);
  box(telephone, 0, 1.35, -0.31, 0.55, 0.85, 0.08, materials.black);

  addInteraction(
    'Roadside telephone',
    5.5,
    1.5,
    17,
    4,
    () => {
      if (!storyFlags.heardTelephone) {
        storyFlags.heardTelephone = true;

        addClue(
          'The roadside telephone',
          'The disconnected telephone rings once. A voice whispers your name, then says: “Room nine. Before you arrive.”'
        );

        showMessage(
          'The telephone rings.\n\nYou lift the receiver.\n\nA voice whispers your name.\n\n“Room nine. Before you arrive.”\n\nThe line goes dead.',
          9000
        );
      } else {
        showMessage('The receiver is silent. There is no dial tone.');
      }
    },
    'Answer telephone'
  );
}

function toggleBuildingDoor(building) {
  const door = building?.userData?.door;

  if (!door) {
    showMessage('There is no working door here.');
    return;
  }

  door.userData.open = !door.userData.open;

  // Rotate around the hinge rather than the centre of the door.
  door.rotation.y = door.userData.open ? -Math.PI / 2 : 0;

  showMessage(
    door.userData.open
      ? 'The door swings open.'
      : 'The door closes.'
  );
}


function makeBuilding(options = {}) {
  const {
    x = 0,
    z = 0,
    width = 10,
    depth = 8,
    height = 5,
    style = 'brick',
    name = 'Building',
    sign = name.toUpperCase(),
    floors = 1,
    frontDoor = true,
    doorX = 0,
    doorWidth = 1.8,
    windows = true
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  const wallMaterial =
    style === 'brick' || style === 'diner'
      ? materials.brick
      : style === 'wood'
        ? materials.fadedWood
        : materials.interiorWall;

  const roofMaterial =
    style === 'wood'
      ? materials.darkWood
      : materials.roof;

  const frontZ = depth / 2;
  const backZ = -depth / 2;

  // Floor.
  box(
    group,
    0, 0.12, 0,
    width, 0.24, depth,
    materials.floor
  );

  // Back wall.
  box(
    group,
    0,
    height / 2 + 0.12,
    backZ,
    width,
    height,
    0.3,
    wallMaterial
  );

  // Left and right walls.
  box(
    group,
    -width / 2,
    height / 2 + 0.12,
    0,
    0.3,
    height,
    depth,
    wallMaterial
  );

  box(
    group,
    width / 2,
    height / 2 + 0.12,
    0,
    0.3,
    height,
    depth,
    wallMaterial
  );

  // Front wall, with a genuine doorway gap.
  if (frontDoor) {
    const doorLeft = doorX - doorWidth / 2;
    const doorRight = doorX + doorWidth / 2;

    const leftWidth = doorLeft + width / 2;
    const rightWidth = width / 2 - doorRight;

    if (leftWidth > 0.1) {
      box(
        group,
        -width / 2 + leftWidth / 2,
        height / 2 + 0.12,
        frontZ,
        leftWidth,
        height,
        0.3,
        wallMaterial
      );
    }

    if (rightWidth > 0.1) {
      box(
        group,
        doorRight + rightWidth / 2,
        height / 2 + 0.12,
        frontZ,
        rightWidth,
        height,
        0.3,
        wallMaterial
      );
    }

    // Wall above the doorway.
    box(
      group,
      doorX,
      height - 0.35,
      frontZ,
      doorWidth,
      0.7,
      0.3,
      wallMaterial
    );
  } else {
    box(
      group,
      0,
      height / 2 + 0.12,
      frontZ,
      width,
      height,
      0.3,
      wallMaterial
    );
  }

  // Roof.
  box(
    group,
    0,
    height + 0.42,
    0,
    width + 0.6,
    0.55,
    depth + 0.6,
    roofMaterial
  );

  // Front roof trim.
  box(
    group,
    0,
    height + 0.12,
    frontZ + 0.18,
    width + 0.45,
    0.18,
    0.4,
    materials.darkWood
  );

  // Front windows.
  if (windows) {
    const windowCount = Math.max(2, Math.floor(width / 3.3));
    const spacing = width / windowCount;
    const winW = Math.min(1.65, spacing * 0.58);
    const windowY = floors > 1 ? 2.25 : 2.15;

    for (let i = 0; i < windowCount; i++) {
      const wx = -width / 2 + spacing * (i + 0.65);

      // Leave the central diner entrance clear.
      if (style === 'diner' && Math.abs(wx - doorX) < 1.8) {
        continue;
      }

      box(
        group,
        wx,
        windowY,
        frontZ + 0.17,
        winW + 0.22,
        1.75,
        0.12,
        materials.darkWood
      );

      box(
        group,
        wx,
        windowY,
        frontZ + 0.25,
        winW,
        1.53,
        0.07,
        materials.windowGlow
      );

      box(
        group,
        wx,
        windowY,
        frontZ + 0.3,
        0.07,
        1.55,
        0.08,
        materials.darkWood
      );

      box(
        group,
        wx,
        windowY,
        frontZ + 0.3,
        winW,
        0.07,
        0.08,
        materials.darkWood
      );
    }
  }

  // Door and frame.
  if (frontDoor) {
    const door = new THREE.Group();

    // The group origin is the hinge.
    door.position.set(
      doorX - doorWidth / 2,
      0.12,
      frontZ + 0.22
    );

    group.add(door);

    // Door itself.
    box(
      door,
      doorWidth / 2,
      height / 2 - 0.05,
      0,
      doorWidth - 0.12,
      height - 0.2,
      0.16,
      materials.darkWood
    );

    // Decorative door panel.
    box(
      door,
      doorWidth / 2,
      height / 2 - 0.05,
      0.1,
      doorWidth - 0.35,
      height - 0.5,
      0.04,
      materials.fadedWood
    );

    // Door handle.
    cylinder(
      door,
      doorWidth - 0.32,
      1.2,
      0.17,
      0.07,
      0.07,
      0.08,
      materials.yellow,
      8
    );

    // Door frame.
    box(
      group,
      doorX - doorWidth / 2 - 0.08,
      height / 2 + 0.12,
      frontZ + 0.25,
      0.15,
      height + 0.2,
      0.25,
      materials.darkWood
    );

    box(
      group,
      doorX + doorWidth / 2 + 0.08,
      height / 2 + 0.12,
      frontZ + 0.25,
      0.15,
      height + 0.2,
      0.25,
      materials.darkWood
    );

    box(
      group,
      doorX,
      height + 0.15,
      frontZ + 0.25,
      doorWidth + 0.3,
      0.2,
      0.25,
      materials.darkWood
    );

    door.userData.isDoor = true;
    door.userData.open = false;

    group.userData.door = door;
  }

  // Building sign.
  box(
    group,
    0,
    height - 0.25,
    frontZ + 0.35,
    Math.min(width - 1, 7),
    0.9,
    0.2,
    materials.darkWood
  );

  addSign(
    group,
    sign,
    0,
    height - 0.25,
    frontZ + 0.47,
    Math.min(width - 1.2, 6.8),
    0.7,
    {
      background: '#b5a17e',
      color: '#30271f',
      fontSize: 58
    }
  );

    // Building collision.
  addCollider(
    x,
    z - depth / 2,
    width / 2 + 0.2,
    0.25
  );

  addCollider(
    x - width / 2,
    z,
    0.25,
    depth / 2
  );

  addCollider(
    x + width / 2,
    z,
    0.25,
    depth / 2
  );

  // Front-wall collision: leave a gap where the entrance door is.
  if (frontDoor) {
    const left = doorX - doorWidth / 2;
    const right = doorX + doorWidth / 2;

    if (left > -width / 2) {
      addCollider(
        x + (-width / 2 + left) / 2,
        z + frontZ,
        (left + width / 2) / 2,
        0.25
      );
    }

    if (right < width / 2) {
      addCollider(
        x + (right + width / 2) / 2,
        z + frontZ,
        (width / 2 - right) / 2,
        0.25
      );
    }
  } else {
    addCollider(
      x,
      z + frontZ,
      width / 2,
      0.25
    );
  }

  return group;
}

function buildDinerInterior(diner) {
  // Floor and ceiling.
  box(
    diner,
    0, 0.13, 0,
    14.5, 0.2, 10.5,
    materials.tile
  );

  box(
    diner,
    0, 5.35, 0,
    14.5, 0.2, 10.5,
    materials.ceiling
  );

  // Interior walls.
  box(
    diner,
    0, 2.65, -5.1,
    14.5, 5.1, 0.18,
    materials.interiorWall
  );

  box(
    diner,
    -7.15, 2.65, 0,
    0.18, 5.1, 10.2,
    materials.interiorWall
  );

  box(
    diner,
    7.15, 2.65, 0,
    0.18, 5.1, 10.2,
    materials.interiorWall
  );

  // Counter.
  box(
    diner,
    0, 1, -3.7,
    10.5, 1.7, 1.0,
    materials.counter
  );

  box(
    diner,
    0, 1.9, -3.7,
    10.8, 0.18, 1.25,
    materials.darkWood
  );

  // Counter stools.
  for (let i = 0; i < 7; i++) {
    const x = -4.5 + i * 1.5;

    cylinder(
      diner,
      x, 0.65, -2.7,
      0.35, 0.35, 0.18,
      materials.red
    );

    cylinder(
      diner,
      x, 0.32, -2.7,
      0.07, 0.07, 0.65,
      materials.metal
    );

    cylinder(
      diner,
      x, 0.12, -2.7,
      0.28, 0.28, 0.08,
      materials.metal
    );
  }

  // Booths and tables.
  for (const x of [-4.5, 0, 4.5]) {
    box(
      diner,
      x, 0.7, 2.5,
      3.5, 1.25, 0.5,
      materials.red
    );

    box(
      diner,
      x, 0.7, 4.0,
      3.5, 1.25, 0.5,
      materials.red
    );

    box(
      diner,
      x, 1.05, 3.25,
      2.1, 0.16, 1.3,
      materials.darkWood
    );

    cylinder(
      diner,
      x, 0.55, 3.25,
      0.09, 0.09, 0.9,
      materials.metal
    );
  }

  // Kitchen partition.
  box(
    diner,
    -3.5, 1.4, -3.65,
    0.18, 2.8, 2.5,
    materials.interiorWall
  );

  box(
    diner,
    0, 2.8, -3.65,
    7.2, 0.18, 2.5,
    materials.interiorWall
  );

  // Kitchen equipment.
  box(
    diner,
    0, 1, -8,
    6.8, 1.8, 1.2,
    materials.metal
  );

  box(
    diner,
    0, 2, -8,
    6.8, 0.15, 1.2,
    materials.darkWood
  );

  for (let i = 0; i < 4; i++) {
    box(
      diner,
      -2.4 + i * 1.6,
      1.9,
      -8,
      1.0, 0.1, 0.8,
      materials.black
    );
  }

  // Shelves and bottles.
  for (let i = 0; i < 5; i++) {
    const shelfX = -4 + i * 2;

    box(
      diner,
      shelfX, 3.2, -9.8,
      1.5, 0.18, 0.5,
      materials.darkWood
    );

    cylinder(
      diner,
      shelfX, 3.65, -9.8,
      0.25, 0.25, 0.75,
      materials.green
    );
  }

  // Ceiling lights.
  for (const x of [-5, 0, 5]) {
    cylinder(
      diner,
      x, 5.15, -1,
      0.45, 0.45, 0.12,
      materials.yellow
    );

    addPointLight(
      diner,
      0xffd49a,
      1.0,
      10,
      x,
      4.8,
      -1
    );
  }

  // Menu board.
  box(
    diner,
    0, 3.5, -5.45,
    5.5, 1.6, 0.15,
    materials.darkWood
  );

  addSign(
    diner,
    'ASHFORD DINER\nCOFFEE · PIE · BREAKFAST',
    0,
    3.5,
    -5.34,
    5.2,
    1.35,
    {
      background: '#d1c4a7',
      color: '#33251d',
      fontSize: 47
    }
  );

  // Radio.
  box(
    diner,
    -5.5, 2.05, -3.65,
    0.9, 0.6, 0.6,
    materials.black
  );

  box(
    diner,
    -5.5, 2.1, -3.31,
    0.6, 0.25, 0.05,
    materials.metal
  );

  addInteraction(
    'Diner radio',
    -25.5,
    2.1,
    -34.65,
    4,
    () => {
      if (!storyFlags.heardRadio) {
        storyFlags.heardRadio = true;

        addClue(
          'The diner broadcast',
          'The radio announces that Ashford has no missing persons. The announcer then says: “There is no one here by that name.”'
        );

        showMessage(
          'A burst of static.\n\n“...the county office confirms there are no missing persons in Ashford.”\n\nA pause.\n\n“There is no one here by that name.”\n\nThe broadcast ends.',
          9000
        );

        updateObjective('Examine the diner ledger.');
      } else {
        showMessage('Only static comes from the radio.');
      }
    },
    'Listen to radio'
  );

  // Ledger.
  box(
    diner,
    5.5, 1.1, -3.5,
    0.9, 0.08, 0.65,
    materials.paper
  );

  addInteraction(
    'Diner ledger',
    -14.5,
    1.2,
    -34.5,
    4,
    () => {
      if (!storyFlags.readLedger) {
        storyFlags.readLedger = true;

        addClue(
          'The diner ledger',
          'The ledger contains names and dates, but every entry for the current month has been crossed out. One name remains: yours.'
        );

        showMessage(
          'The ledger is old and stained.\n\nMost of the pages are filled with ordinary names, dates and orders.\n\nThe current month has been crossed out.\n\nAt the bottom of the page, one name remains untouched.\n\nYour name.',
          9500
        );

        updateObjective('Find the county records office.');
      } else {
        showMessage(
          'Your name is still written at the bottom of the ledger.'
        );
      }
    },
    'Read ledger'
  );

  // Working diner entrance.
  addInteraction(
    'Diner entrance',
    -20,
    1.5,
    -25.1,
    4,
    () => toggleBuildingDoor(diner),
    'Open or close door'
  );
}


function makeRecordsOffice() {
  const office = makeBuilding({
    x: -20,
    z: -12,
    width: 13,
    depth: 10,
    height: 5.2,
    style: 'brick',
    name: 'County Records Office',
    sign: 'COUNTY RECORDS',
    doorX: 0,
    doorWidth: 2
  });

  // Floor and ceiling.
  box(
    office,
    0, 0.15, 0,
    12.6, 0.18, 9.6,
    materials.floor
  );

  box(
    office,
    0, 5.2, 0,
    12.6, 0.18, 9.6,
    materials.ceiling
  );

  // Reception desk.
  box(
    office,
    0, 1.0, 1.5,
    7.0, 1.5, 1.2,
    materials.darkWood
  );

  box(
    office,
    0, 1.8, 1.5,
    7.2, 0.15, 1.35,
    materials.fadedWood
  );

  // Desk chair.
  box(
    office,
    0, 0.8, -0.2,
    0.8, 1.2, 0.8,
    materials.cloth
  );

  cylinder(
    office,
    0, 0.2, -0.2,
    0.08, 0.08, 0.8,
    materials.metal
  );

  // Filing cabinets.
  for (let i = 0; i < 4; i++) {
    const x = -4.5 + i * 3.0;

    box(
      office,
      x, 1.6, -3.8,
      2.3, 3.0, 0.9,
      materials.metal
    );

    for (let drawer = 0; drawer < 4; drawer++) {
      box(
        office,
        x,
        0.55 + drawer * 0.72,
        -3.29,
        2.0,
        0.55,
        0.08,
        materials.darkWood
      );

      box(
        office,
        x,
        0.55 + drawer * 0.72,
        -3.22,
        0.25,
        0.08,
        0.06,
        materials.yellow
      );
    }
  }

  // Folders and paperwork.
  for (let i = 0; i < 8; i++) {
    box(
      office,
      -2.8 + (i % 4) * 1.7,
      1.9 + Math.floor(i / 4) * 0.12,
      1.35,
      1.1,
      0.12,
      0.75,
      i % 2 ? materials.paperDark : materials.paper
    );
  }

  // Wall clock.
  cylinder(
    office,
    5.2, 3.7, -4.75,
    0.6, 0.6, 0.15,
    materials.darkWood,
    24
  );

  cylinder(
    office,
    5.2, 3.7, -4.65,
    0.48, 0.48, 0.05,
    materials.paper,
    24
  );

  box(
    office,
    5.2, 3.7, -4.58,
    0.04, 0.55, 0.04,
    materials.black
  );

  box(
    office,
    5.4, 3.7, -4.57,
    0.4, 0.04, 0.04,
    materials.black
  );

  addPointLight(
    office,
    0xffd7a0,
    0.9,
    12,
    0,
    4.5,
    0
  );

  // Reception desk interaction.
  addInteraction(
    'County records desk',
    -20,
    1.2,
    -10.5,
    4,
    () => {
      if (!storyFlags.readFile) {
        showMessage(
          'A handwritten note lies on the desk.\n\n“Records for the current year have been transferred to the lower cabinet.”',
          7000
        );
      } else {
        showMessage(
          'The desk is covered in old paperwork.'
        );
      }
    },
    'Examine desk'
  );

  // File interaction.
  addInteraction(
    'County records file',
    -24.8,
    1.5,
    -15.3,
    4,
    () => {
      if (!storyFlags.readFile) {
        storyFlags.readFile = true;

        addClue(
          'The county file',
          'The file contains a photograph of the town square. Several people are visible, but the corresponding names have been removed from the records.'
        );

        showMessage(
          'The folder is labelled with the current year.\n\nInside are photographs of Ashford residents.\n\nThe names beside the photographs have been cut out of the paper.\n\nOne photograph is dated tomorrow.',
          9500
        );

        updateObjective('Search the records office for a key.');
      } else {
        showMessage(
          'The photographs are still inside the folder.'
        );
      }
    },
    'Read file'
  );

  // Brass key interaction.
  addInteraction(
    'Lower filing cabinet',
    -16.8,
    1.2,
    -15.3,
    4,
    () => {
      if (!storyFlags.foundKey) {
        storyFlags.foundKey = true;

        addItem(
          'Brass room key',
          'A small brass key stamped with the number 9.'
        );

        addClue(
          'The brass key',
          'A brass key stamped with the number 9 was hidden inside the lower filing cabinet.'
        );

        showMessage(
          'Behind a row of old folders, you find a brass key.\n\nA small number has been engraved into it.\n\n9.',
          7000
        );

        updateObjective('Find the motel and open Room 9.');
      } else {
        showMessage('The cabinet is empty.');
      }
    },
    'Search cabinet'
  );

  // Working records-office entrance.
  addInteraction(
    'Records office entrance',
    -20,
    1.5,
    -6.9,
    4,
    () => toggleBuildingDoor(office),
    'Open or close door'
  );

  return office;
}


function buildTown() {
  // Main street.
  box(
    scene,
    0, -0.25, -50,
    100, 0.35, 125,
    materials.road
  );

  box(
    scene,
    -11, -0.05, -50,
    5, 0.2, 125,
    materials.pavement
  );

  box(
    scene,
    11, -0.05, -50,
    5, 0.2, 125,
    materials.pavement
  );

  // Road markings.
  for (let z = -108; z < 15; z += 12) {
    box(
      scene,
      0, -0.04, z,
      0.12, 0.03, 5,
      materials.yellow
    );
  }

  // Town square.
  box(
    scene,
    21, -0.05, -34,
    27, 0.25, 25,
    materials.pavement
  );

  // Fountain.
  cylinder(
    scene,
    21, 0.3, -34,
    4.5, 4.5, 0.6,
    materials.darkWood,
    24
  );

  cylinder(
    scene,
    21, 0.65, -34,
    3.8, 3.8, 0.15,
    materials.metal,
    24
  );

  cylinder(
    scene,
    21, 1.15, -34,
    0.5, 0.7, 1.0,
    materials.metal,
    16
  );

  cylinder(
    scene,
    21, 1.8, -34,
    0.15, 0.2, 0.5,
    materials.metal,
    12
  );

  addCollider(21, -34, 2.4, 2.4);

  // ------------------------------------------------
  // ASHFORD DINER
  // ------------------------------------------------

  const diner = makeBuilding({
    x: -20,
    z: -31,
    width: 15,
    depth: 11,
    height: 5.3,
    style: 'diner',
    name: 'Ashford Diner',
    sign: 'ASHFORD DINER',
    doorX: 0,
    doorWidth: 2
  });

  buildDinerInterior(diner);

  // ------------------------------------------------
  // COUNTY RECORDS OFFICE
  // ------------------------------------------------

  makeRecordsOffice();

  // ------------------------------------------------
  // MERCANTILE
  // ------------------------------------------------

  makeBuilding({
    x: 20,
    z: -55,
    width: 13,
    depth: 10,
    height: 5,
    style: 'wood',
    name: 'Mercantile',
    sign: 'ASHFORD MERCANTILE',
    doorX: 0,
    doorWidth: 1.8
  });

  addInteraction(
    'Mercantile door',
    20,
    1.5,
    -49.8,
    4,
    () => {
      showMessage(
        'The mercantile is locked. A faded notice reads: “CLOSED UNTIL FURTHER NOTICE.”'
      );
    },
    'Examine door'
  );

  // ------------------------------------------------
  // PHARMACY
  // ------------------------------------------------

  makeBuilding({
    x: 20,
    z: -12,
    width: 12,
    depth: 9,
    height: 5,
    style: 'brick',
    name: 'Ashford Pharmacy',
    sign: 'PHARMACY',
    doorX: 0,
    doorWidth: 1.8
  });

  addInteraction(
    'Pharmacy door',
    20,
    1.5,
    -7.3,
    4,
    () => {
      showMessage(
        'The pharmacy is dark. A handwritten sign says: “WE HAVE NO RECORD OF THIS BUSINESS.”'
      );
    },
    'Examine door'
  );

  // ------------------------------------------------
  // HARDWARE STORE
  // ------------------------------------------------

  makeBuilding({
    x: 45,
    z: -55,
    width: 12,
    depth: 10,
    height: 5,
    style: 'wood',
    name: 'Hardware Store',
    sign: 'HARDWARE',
    doorX: 0,
    doorWidth: 1.8
  });

  addInteraction(
    'Hardware store door',
    45,
    1.5,
    -49.8,
    4,
    () => {
      showMessage(
        'The hardware store has been boarded up from the inside.'
      );
    },
    'Examine door'
  );

  // ------------------------------------------------
  // CHURCH
  // ------------------------------------------------

  const church = makeBuilding({
    x: -45,
    z: -90,
    width: 16,
    depth: 20,
    height: 8,
    style: 'wood',
    name: 'Ashford Church',
    sign: 'ST. AGNES',
    doorX: 0,
    doorWidth: 2.2,
    windows: true
  });

  // Steeple base.
  box(
    church,
    0, 9.1, -6,
    3, 2.5, 3,
    materials.darkWood
  );

  const steeple = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 5.5, 4),
    materials.roof
  );

  steeple.position.set(0, 13, -6);
  steeple.castShadow = true;
  church.add(steeple);

  // ------------------------------------------------
  // CEMETERY
  // ------------------------------------------------

  for (let i = 0; i < 12; i++) {
    const x = -54 + (i % 4) * 4.0;
    const z = -104 + Math.floor(i / 4) * 4.5;

    box(
      scene,
      x, 0.65, z,
      0.9, 1.3, 0.22,
      materials.paperDark
    );

    box(
      scene,
      x, 1.35, z,
      1.25, 0.18, 0.22,
      materials.paperDark
    );
  }

  addInteraction(
    'Old grave',
    -50,
    1.1,
    -108.5,
    4,
    () => {
      if (!storyFlags.foundGrave) {
        storyFlags.foundGrave = true;

        addClue(
          'The unmarked grave',
          'One grave has no name. Its date is tomorrow, and the earth around it looks freshly disturbed.'
        );

        showMessage(
          'The stone has no name.\n\nOnly a date.\n\nTomorrow.\n\nThe soil around the grave is dark and freshly turned.',
          8500
        );
      } else {
        showMessage('The grave remains unmarked.');
      }
    },
    'Examine grave'
  );

  addInteraction(
    'Church entrance',
    -45,
    1.5,
    -79.8,
    4,
    () => {
      if (!storyFlags.visitedChurch) {
        storyFlags.visitedChurch = true;

        addClue(
          'The church',
          'The church noticeboard lists a service for tomorrow. Every name in the congregation has been crossed out.'
        );

        showMessage(
          'The church is empty.\n\nA noticeboard lists tomorrow’s service.\n\nEvery name in the congregation has been crossed out.',
          8000
        );
      } else {
        showMessage('The church is silent.');
      }
    },
    'Examine church'
  );

  // ------------------------------------------------
  // ASHFORD MOTEL
  // ------------------------------------------------

  const motel = makeBuilding({
    x: 43,
    z: -95,
    width: 18,
    depth: 13,
    height: 5,
    style: 'brick',
    name: 'Ashford Motel',
    sign: 'ASHFORD MOTEL',
    doorX: 0,
    doorWidth: 2
  });

  // Five motel room doors, numbered 5 to 9.
  // Their world X positions are 36, 39.4, 42.8, 46.2 and 49.6.
  const roomDoorPositions = [];

  for (let i = 0; i < 5; i++) {
    const localX = -7 + i * 3.4;
    const roomNumber = i + 5;

    roomDoorPositions.push({
      number: roomNumber,
      x: 43 + localX,
      z: -95 + 1.5
    });

    box(
      motel,
      localX,
      1.5,
      1.5,
      2.5,
      2.8,
      0.16,
      materials.darkWood
    );

    addSign(
      motel,
      String(roomNumber),
      localX,
      2.65,
      1.62,
      0.65,
      0.4,
      {
        background: '#b9a17b',
        color: '#30271f',
        fontSize: 100
      }
    );
  }

  // Motel office.
  addInteraction(
    'Motel office',
    43,
    1.5,
    -88.2,
    4,
    () => {
      showMessage(
        'The motel office is empty. A bell sits on the counter, but there is no one to answer it.'
      );
    },
    'Examine office'
  );

  // Room 9 is the fifth door, at x = 49.6.
  // Its interaction is placed directly in front of that door.
  const roomNineDoor = roomDoorPositions.find(
    room => room.number === 9
  );

  addInteraction(
    'Room 9',
    roomNineDoor.x,
    1.5,
    roomNineDoor.z + 0.6,
    5,
    () => {
      if (!roomNineUnlocked) {
        const hasKey = inventory.some(
          item => item.name === 'Brass room key'
        );

        if (hasKey) {
          roomNineUnlocked = true;
          storyFlags.openedRoomNine = true;

          showMessage(
            'The brass key turns.\n\nThe door opens.'
          );

          buildRoomNine();
          updateObjective('Explore Room 9.');
        } else {
          showMessage(
            'The door is locked. A small brass number 9 is fixed beside the handle.'
          );
        }
      } else {
        showMessage(
          'The door to Room 9 is already unlocked.'
        );
      }
    },
    'Open Room 9'
  );

  // ------------------------------------------------
  // GAS STATION
  // ------------------------------------------------

  makeBuilding({
    x: 43,
    z: -25,
    width: 14,
    depth: 11,
    height: 5,
    style: 'brick',
    name: 'Gas Station',
    sign: 'ASHFORD FUEL',
    doorX: 0,
    doorWidth: 1.8
  });

  // Fuel pumps.
  for (const x of [38, 43, 48]) {
    box(
      scene,
      x, 1.3, -17.2,
      1.2, 2.6, 1.2,
      materials.red
    );

    box(
      scene,
      x, 2.55, -17.2,
      0.9, 0.5, 0.9,
      materials.white
    );

    cylinder(
      scene,
      x + 0.7, 1.2, -17.2,
      0.08, 0.08, 1.4,
      materials.black
    );
  }

  addInteraction(
    'Gas station pump',
    43,
    1.5,
    -17.2,
    4,
    () => {
      showMessage(
        'The pump display is blank. There is no electricity, but the screen briefly flickers with the number 9.'
      );
    },
    'Examine pump'
  );

  // ------------------------------------------------
  // TOWN HALL
  // ------------------------------------------------

  makeBuilding({
    x: -45,
    z: -48,
    width: 17,
    depth: 12,
    height: 6,
    style: 'brick',
    name: 'Town Hall',
    sign: 'ASHFORD TOWN HALL',
    doorX: 0,
    doorWidth: 2
  });

  addInteraction(
    'Town hall notice',
    -45,
    1.5,
    -41.8,
    4,
    () => {
      if (!storyFlags.readTownNotice) {
        storyFlags.readTownNotice = true;

        addClue(
          'Town hall notice',
          'A notice says the town council has been dissolved. The date is tomorrow.'
        );

        showMessage(
          'A notice has been pinned to the door.\n\n“By order of the county, the Ashford Town Council is hereby dissolved.”\n\nThe date is tomorrow.',
          8500
        );
      } else {
        showMessage(
          'The notice is still pinned to the door.'
        );
      }
    },
    'Read notice'
  );

  // ------------------------------------------------
  // STREET LIGHTS
  // ------------------------------------------------

  for (const [x, z] of [
    [-10, -28],
    [10, -28],
    [-10, -55],
    [10, -55],
    [-10, -82],
    [10, -82],
    [30, -42],
    [30, -72],
    [-35, -35],
    [-35, -65]
  ]) {
    cylinder(
      scene,
      x, 3.2, z,
      0.09, 0.12, 6.4,
      materials.metal
    );

    box(
      scene,
      x, 6.3, z,
      1.2, 0.12, 0.12,
      materials.metal
    );

    addPointLight(
      scene,
      0xffc887,
      0.8,
      13,
      x,
      6.0,
      z
    );
  }

  // ------------------------------------------------
  // PARKED CARS
  // ------------------------------------------------

  for (const [x, z, color] of [
    [-7, -44, 0x4c5052],
    [8, -72, 0x555047],
    [31, -30, 0x3f484c],
    [-34, -90, 0x55413b]
  ]) {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    scene.add(car);

    const bodyMaterial = mat(color);

    box(
      car,
      0, 0.8, 0,
      2.4, 0.8, 4.6,
      bodyMaterial
    );

    box(
      car,
      0, 1.4, -0.2,
      1.9, 0.7, 2.2,
      materials.glass
    );

    for (const wheelX of [-1.2, 1.2]) {
      for (const wheelZ of [-1.5, 1.5]) {
        cylinder(
          car,
          wheelX,
          0.45,
          wheelZ,
          0.42,
          0.42,
          0.2,
          materials.black,
          16
        );
      }
    }

    addCollider(x, z, 1.5, 2.5);
  }

  // ------------------------------------------------
  // TREES AND VEGETATION
  // ------------------------------------------------

  for (let i = 0; i < 45; i++) {
    const angle = i * 2.399;
    const radius = 54 + (i % 5) * 4;

    const x = Math.cos(angle) * radius;
    const z = -55 + Math.sin(angle) * radius;

    cylinder(
      scene,
      x,
      2.2,
      z,
      0.3,
      0.42,
      4.4,
      materials.darkWood,
      7
    );

    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 6.5, 7),
      materials.green
    );

    foliage.position.set(x, 6.5, z);
    foliage.castShadow = true;
    scene.add(foliage);
  }
}

// ============================================================
// ROOM 9 — THE MOTEL ROOM
// ============================================================

function buildRoomNine() {
  if (roomNineBuilt) {
    enterRoomNine();
    return;
  }

  roomNineBuilt = true;

  const room = new THREE.Group();

  // The room occupies the space behind the fifth motel door.
  room.position.set(49.6, 0, -97.2);
  scene.add(room);

  const roomWidth = 3.2;
  const roomDepth = 6.4;
  const roomHeight = 3.7;

  const wallpaper = mat(0x74695d);
  const fadedWallpaper = mat(0x8b7968);
  const carpet = mat(0x463d39);
  const furniture = mat(0x392a24);
  const mattress = mat(0x77716a);
  const blanket = mat(0x553d3a);

  // Floor and ceiling.
  box(
    room,
    0, 0.08, 0,
    roomWidth, 0.16, roomDepth,
    carpet
  );

  box(
    room,
    0, roomHeight, 0,
    roomWidth, 0.16, roomDepth,
    materials.ceiling
  );

  // Side walls.
  box(
    room,
    -roomWidth / 2, roomHeight / 2, 0,
    0.16, roomHeight, roomDepth,
    wallpaper
  );

  box(
    room,
    roomWidth / 2, roomHeight / 2, 0,
    0.16, roomHeight, roomDepth,
    wallpaper
  );

  // Back wall.
  box(
    room,
    0, roomHeight / 2, -roomDepth / 2,
    roomWidth, roomHeight, 0.16,
    fadedWallpaper
  );

  // Decorative wallpaper strips.
  for (const y of [0.8, 1.5, 2.2, 2.9]) {
    box(
      room,
      0, y, -roomDepth / 2 + 0.1,
      roomWidth - 0.2, 0.035, 0.025,
      materials.darkWood,
      false
    );
  }

  // ----------------------------------------------------------
  // BED
  // ----------------------------------------------------------

  box(
    room,
    -0.65, 0.45, -1.4,
    1.8, 0.55, 3.1,
    furniture
  );

  box(
    room,
    -0.65, 0.85, -1.4,
    1.75, 0.3, 3.0,
    mattress
  );

  box(
    room,
    -0.65, 1.04, -2.45,
    1.65, 0.12, 0.65,
    materials.paper
  );

  box(
    room,
    -0.65, 1.03, -0.75,
    1.75, 0.12, 1.6,
    blanket
  );

  box(
    room,
    -0.65, 1.12, -0.95,
    1.7, 0.05, 0.08,
    materials.red
  );

  // Bedside table.
  box(
    room,
    1.05, 0.65, -2.35,
    0.8, 1.2, 0.8,
    furniture
  );

  box(
    room,
    1.05, 1.28, -2.35,
    0.9, 0.12, 0.9,
    materials.darkWood
  );

  // Bedside lamp.
  cylinder(
    room,
    1.05, 1.55, -2.35,
    0.2, 0.28, 0.45,
    materials.yellow
  );

  addPointLight(
    room,
    0xffc17c,
    0.65,
    5,
    1.05,
    1.8,
    -2.35
  );

  // ----------------------------------------------------------
  // WARDROBE
  // ----------------------------------------------------------

  box(
    room,
    1.15, 1.55, 0.1,
    0.85, 3.0, 1.0,
    furniture
  );

  box(
    room,
    0.68, 1.55, 0.1,
    0.05, 2.85, 0.9,
    materials.darkWood
  );

  box(
    room,
    1.15, 1.55, 0.1,
    0.05, 2.85, 0.9,
    materials.darkWood
  );

  cylinder(
    room,
    0.85, 1.5, 0.65,
    0.055, 0.055, 0.08,
    materials.yellow,
    8
  );

  // ----------------------------------------------------------
  // WRITING DESK
  // ----------------------------------------------------------

  box(
    room,
    -0.65, 1.0, 1.7,
    1.7, 0.15, 0.8,
    materials.darkWood
  );

  for (const x of [-1.35, 0.05]) {
    for (const z of [1.4, 2.0]) {
      box(
        room,
        x, 0.5, z,
        0.1, 1.0, 0.1,
        furniture
      );
    }
  }

  // Old typewriter.
  box(
    room,
    -0.65, 1.2, 1.65,
    0.8, 0.25, 0.5,
    materials.metal
  );

  box(
    room,
    -0.65, 1.36, 1.42,
    0.7, 0.15, 0.1,
    materials.black
  );

  // Loose papers.
  box(
    room,
    -0.65, 1.12, 2.0,
    0.65, 0.025, 0.35,
    materials.paper
  );

  // ----------------------------------------------------------
  // WINDOW
  // ----------------------------------------------------------

  box(
    room,
    0, 2.0, -3.08,
    1.5, 1.5, 0.12,
    materials.darkWood
  );

  box(
    room,
    0, 2.0, -3.0,
    1.25, 1.25, 0.06,
    materials.glass
  );

  box(
    room,
    0, 2.0, -2.95,
    0.06, 1.25, 0.06,
    materials.darkWood
  );

  box(
    room,
    0, 2.0, -2.95,
    1.25, 0.06, 0.06,
    materials.darkWood
  );

  // ----------------------------------------------------------
  // MIRROR
  // ----------------------------------------------------------

  box(
    room,
    1.45, 2.1, 1.4,
    0.08, 1.5, 0.85,
    materials.darkWood
  );

  box(
    room,
    1.39, 2.1, 1.4,
    0.04, 1.3, 0.65,
    materials.glass
  );

  // ----------------------------------------------------------
  // CEILING LIGHT
  // ----------------------------------------------------------

  cylinder(
    room,
    0, 3.55, 0,
    0.35, 0.35, 0.12,
    materials.yellow
  );

  addPointLight(
    room,
    0xffd09a,
    0.5,
    7,
    0,
    3.2,
    0
  );

  // ----------------------------------------------------------
  // PHOTOGRAPH ON THE BEDSIDE TABLE
  // ----------------------------------------------------------

  const photograph = box(
    room,
    1.05, 1.38, -2.35,
    0.48, 0.035, 0.34,
    materials.paper
  );

  photograph.rotation.x = -0.08;

  addSign(
    room,
    'ASHFORD',
    1.05,
    1.405,
    -2.35,
    0.4,
    0.23,
    {
      background: '#a99b7d',
      color: '#30271f',
      fontSize: 50
    }
  );

  // ----------------------------------------------------------
  // ROOM 9 NOTE
  // ----------------------------------------------------------

  addInteraction(
    'Room 9 note',
    49.0,
    1.3,
    -95.5,
    3.2,
    () => {
      if (!storyFlags.readRoomNote) {
        storyFlags.readRoomNote = true;

        addClue(
          'The note in Room 9',
          'The note reads: “You came back. You always come back. This time, try to remember what happened before the photograph.”'
        );

        showMessage(
          'A folded piece of paper lies on the desk.\n\nThe handwriting is unmistakably familiar.\n\n“You came back.\n\nYou always come back.\n\nThis time, try to remember what happened before the photograph.”',
          10000
        );

        updateObjective('Examine the photograph beside the bed.');
      } else {
        showMessage(
          'The note is still on the desk. The words seem different each time you read them.'
        );
      }
    },
    'Read note'
  );

  // ----------------------------------------------------------
  // PHOTOGRAPH CLUE
  // ----------------------------------------------------------

  addInteraction(
    'Room 9 photograph',
    50.6,
    1.5,
    -99.5,
    3.2,
    () => {
      if (!storyFlags.examinedRoomPhoto) {
        storyFlags.examinedRoomPhoto = true;

        addClue(
          'The photograph in Room 9',
          'The photograph shows the protagonist outside the Ashford diner. This time, another figure is standing beside them. Their face has been scratched away.'
        );

        showMessage(
          'You pick up the photograph.\n\nIt shows you outside the diner again.\n\nBut this photograph is older.\n\nSomeone is standing beside you.\n\nTheir face has been scratched away.\n\nOn the back, in faded ink, are the words:\n\n“WE PROMISED NOT TO FORGET.”',
          10500
        );

        updateObjective('Look around Room 9 for anything else.');
      } else {
        showMessage(
          'The photograph shows two people. You recognise yourself. The other person remains a blur.'
        );
      }
    },
    'Examine photograph'
  );

  // ----------------------------------------------------------
  // TELEPHONE MESSAGE
  // ----------------------------------------------------------

  const roomPhone = new THREE.Group();
  roomPhone.position.set(-1.1, 0, 2.25);
  room.add(roomPhone);

  box(
    roomPhone,
    0, 1.25, 0,
    0.55, 0.3, 0.65,
    materials.black
  );

  box(
    roomPhone,
    0, 1.48, 0,
    0.55, 0.08, 0.65,
    materials.metal
  );

  cylinder(
    roomPhone,
    0, 1.65, 0,
    0.22, 0.22, 0.12,
    materials.red
  );

  addInteraction(
    'Room 9 telephone',
    48.5,
    1.6,
    -95.0,
    3.2,
    () => {
      if (!storyFlags.heardTelephone) {
        storyFlags.heardTelephone = true;

        addClue(
          'The telephone in Room 9',
          'A voice on the telephone says: “You were supposed to forget. Why did you come back?”'
        );

        showMessage(
          'The telephone rings.\n\nYou lift the receiver.\n\nA voice speaks quietly:\n\n“You were supposed to forget.”\n\nA pause.\n\n“Why did you come back?”\n\nThe line disconnects.',
          9500
        );
      } else {
        showMessage(
          'There is no dial tone. You hear a faint breathing sound before the line disconnects.'
        );
      }
    },
    'Answer telephone'
  );

  // Room walls and furniture collision.
  addCollider(49.6 - 1.65, -97.2, 0.12, 3.2);
  addCollider(49.6 + 1.65, -97.2, 0.12, 3.2);
  addCollider(49.6, -100.4, 1.6, 0.12);

  addCollider(49.6 - 0.65, -98.6, 0.95, 0.8);
  addCollider(49.6 + 1.15, -97.1, 0.45, 0.55);

  enterRoomNine();
}


// ============================================================
// ENTER AND LEAVE ROOM 9
// ============================================================

function enterRoomNine() {
  if (!roomNineUnlocked || !camera) return;

  insideRoomNine = true;

  camera.position.set(49.6, 1.7, -95.2);

  // Face the doorway.
  playerRotation = Math.PI;
  playerPitch = 0;

  camera.rotation.order = 'YXZ';
  camera.rotation.y = playerRotation;
  camera.rotation.x = playerPitch;

  currentChapter = 'The Missing Names';
  chapterBox.textContent = `CHAPTER 2 — ${currentChapter}`;

  updateObjective('Explore Room 9 and discover who was here before you.');

  showMessage(
    'ROOM 9\n\nThe door closes behind you.\n\nThe room smells of dust and something faintly familiar.',
    7000
  );
}


function leaveRoomNine() {
  if (!insideRoomNine || !camera) return;

  insideRoomNine = false;

  camera.position.set(49.6, 1.7, -91.5);

  playerRotation = 0;
  playerPitch = 0;

  camera.rotation.order = 'YXZ';
  camera.rotation.y = playerRotation;
  camera.rotation.x = playerPitch;

  showMessage(
    'You step back into the motel courtyard. The door to Room 9 remains unlocked.'
  );
}

// ============================================================
// COLLISION DETECTION
// ============================================================

function collidesAt(x, z) {
  for (const collider of colliders) {
    const closestX = THREE.MathUtils.clamp(
      x,
      collider.minX,
      collider.maxX
    );

    const closestZ = THREE.MathUtils.clamp(
      z,
      collider.minZ,
      collider.maxZ
    );

    const dx = x - closestX;
    const dz = z - closestZ;

    if (
      dx * dx + dz * dz <
      playerRadius * playerRadius
    ) {
      return true;
    }
  }

  return false;
}


function movePlayer(delta) {
  if (!camera || journalOpen || inventoryOpen) return;

  if (messageOpen) {
    // Messages do not stop movement.
  }

  let forward = 0;
  let sideways = 0;

  if (keys.KeyW || keys.ArrowUp) forward += 1;
  if (keys.KeyS || keys.ArrowDown) forward -= 1;
  if (keys.KeyA || keys.ArrowLeft) sideways -= 1;
  if (keys.KeyD || keys.ArrowRight) sideways += 1;

  if (forward === 0 && sideways === 0) return;

  const length = Math.sqrt(
    forward * forward + sideways * sideways
  );

  forward /= length;
  sideways /= length;

  const speed = movementSpeed * delta;

  const directionX = -Math.sin(playerRotation);
  const directionZ = -Math.cos(playerRotation);

  const rightX = Math.cos(playerRotation);
  const rightZ = -Math.sin(playerRotation);

  const moveX =
    directionX * forward * speed +
    rightX * sideways * speed;

  const moveZ =
    directionZ * forward * speed +
    rightZ * sideways * speed;

  // Separate axis checks allow the player to slide along walls.
  const nextX = camera.position.x + moveX;

  if (!collidesAt(nextX, camera.position.z)) {
    camera.position.x = nextX;
  }

  const nextZ = camera.position.z + moveZ;

  if (!collidesAt(camera.position.x, nextZ)) {
    camera.position.z = nextZ;
  }
}

// ============================================================
// MOUSE LOOK
// ============================================================

function setupMouseControls() {
  const world = document.getElementById('game-world');

  if (!world) return;

  world.addEventListener('click', () => {
    if (
      gameStarted &&
      !journalOpen &&
      !inventoryOpen &&
      !pointerLocked
    ) {
      world.requestPointerLock?.();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked =
      document.pointerLockElement === world;

    if (crosshair) {
      crosshair.style.display =
        pointerLocked ? 'block' : 'none';
    }
  });

  document.addEventListener('mousemove', event => {
    if (!pointerLocked || !camera) return;

    const sensitivity = 0.002;

    playerRotation -= event.movementX * sensitivity;
    playerPitch -= event.movementY * sensitivity;

    playerPitch = THREE.MathUtils.clamp(
      playerPitch,
      -1.35,
      1.35
    );

    camera.rotation.order = 'YXZ';
    camera.rotation.y = playerRotation;
    camera.rotation.x = playerPitch;
  });
}

// ============================================================
// KEYBOARD INPUT
// ============================================================

function setupKeyboardControls() {
  document.addEventListener('keydown', event => {
    keys[event.code] = true;

    if (
      event.code === 'Space' ||
      event.code.startsWith('Arrow')
    ) {
      event.preventDefault();
    }

    if (event.repeat) return;

    switch (event.code) {
      case 'KeyE':
        if (gameStarted && !journalOpen && !inventoryOpen) {
          interact();
        }
        break;

      case 'KeyJ':
        if (gameStarted) {
          toggleJournal();
        }
        break;

      case 'KeyI':
        if (gameStarted) {
          toggleInventory();
        }
        break;

      case 'KeyF':
        if (gameStarted) {
          toggleFlashlight();
        }
        break;

      case 'Escape':
        break;
    }
  });

  document.addEventListener('keyup', event => {
    keys[event.code] = false;
  });

  window.addEventListener('blur', () => {
    for (const key of Object.keys(keys)) {
      keys[key] = false;
    }
  });
}

// ============================================================
// FLASHLIGHT
// ============================================================

function createFlashlight() {
  flashlight = new THREE.SpotLight(
    0xffe2bd,
    4.0,
    28,
    Math.PI / 7,
    0.45,
    1.2
  );

  flashlight.position.set(0, -0.1, 0);

  const target = new THREE.Object3D();
  target.position.set(0, 0, -1);
  camera.add(target);

  flashlight.target = target;
  flashlight.castShadow = true;

  camera.add(flashlight);

  const glow = new THREE.PointLight(
    0xffd9a8,
    0.35,
    5
  );

  glow.position.set(0, -0.1, -0.4);
  camera.add(glow);

  flashlight.userData.glow = glow;
}


function toggleFlashlight() {
  flashlightOn = !flashlightOn;

  if (flashlight) {
    flashlight.visible = flashlightOn;

    if (flashlight.userData.glow) {
      flashlight.userData.glow.visible = flashlightOn;
    }
  }

  showMessage(
    flashlightOn
      ? 'The flashlight clicks on.'
      : 'The flashlight clicks off.',
    1800
  );
}

// ============================================================
// INTERACTION PROMPTS
// ============================================================

function updateInteractionPrompt() {
  if (!interactionPrompt) return;

  if (!pointerLocked) {
    interactionPrompt.textContent = '';
    return;
  }

  const target = nearestInteraction();

  if (!target) {
    interactionPrompt.textContent = '';
    return;
  }

  interactionPrompt.textContent =
    `[E] ${target.description}: ${target.name}`;
}


// ============================================================
// CHAPTER PROGRESSION
// ============================================================

function updateChapterProgress() {
  if (!camera || insideRoomNine) return;

  const x = camera.position.x;
  const z = camera.position.z;

  if (
    z < -12 &&
    !storyFlags.enteredTown
  ) {
    storyFlags.enteredTown = true;

    currentChapter = 'The Town That Forgot';

    chapterBox.textContent =
      `CHAPTER 1 — ${currentChapter}`;

    showMessage(
      'ASHFORD\n\nThe town is quiet. A few lights remain on, but there is nobody on the streets.',
      7000
    );

    updateObjective(
      'Explore Ashford. Find somewhere to begin.'
    );
  }

  if (
    x > -28 &&
    x < -12 &&
    z < -25 &&
    z > -42 &&
    !storyFlags.enteredDiner
  ) {
    storyFlags.enteredDiner = true;

    currentChapter = 'The Town That Forgot';

    updateObjective(
      'Investigate the diner and find out why your name appears in its ledger.'
    );
  }

  if (
    x > -28 &&
    x < -12 &&
    z < -25 &&
    z > -42 &&
    !storyFlags.enteredDiner
  ) {
    storyFlags.enteredDiner = true;
  }
}

// ============================================================
// ANIMATION LOOP
// ============================================================

function animate() {
  if (!gameStarted) return;

  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  movePlayer(delta);

  updateInteractionPrompt();
  updateChapterProgress();

  renderer.render(scene, camera);
}

// ============================================================
// WINDOW RESIZING
// ============================================================

function setupResizeHandler() {
  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;

    camera.aspect =
      window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );
  });
}

// ============================================================
// START GAME
// ============================================================

function startGame() {
  gameStarted = true;

  // Create the interface.
  createInterface();

  // ----------------------------------------------------------
// SCENE
// ----------------------------------------------------------

scene = new THREE.Scene();

scene.background = new THREE.Color(0x252d3a);
scene.fog = new THREE.FogExp2(
  0x303846,
  0.003
);

createNightSky();


// ----------------------------------------------------------
// NIGHT SKY
// ----------------------------------------------------------

function createNightSky() {

  // Large sky dome with a blue-purple gradient.
  const skyGeometry = new THREE.SphereGeometry(450, 64, 32);

  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,

    vertexShader: `
      varying vec3 vPosition;

      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,

    fragmentShader: `
      varying vec3 vPosition;

      void main() {
        float height = normalize(vPosition).y;

        vec3 horizon = vec3(0.30, 0.27, 0.38);
        vec3 middle = vec3(0.10, 0.12, 0.25);
        vec3 zenith = vec3(0.025, 0.035, 0.10);

        vec3 colour = mix(
          horizon,
          middle,
          smoothstep(-0.12, 0.35, height)
        );

        colour = mix(
          colour,
          zenith,
          smoothstep(0.25, 0.95, height)
        );

        float purpleBand = exp(-pow((height - 0.12) * 8.0, 2.0));
        colour += vec3(0.045, 0.018, 0.065) * purpleBand;

        gl_FragColor = vec4(colour, 1.0);
      }
    `
  });

  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.renderOrder = -1000;
  scene.add(sky);


  // Stars.
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];

  for (let i = 0; i < 850; i++) {
    const theta = Math.random() * Math.PI * 2;
    const height = 0.08 + Math.random() * 0.91;
    const horizontal = Math.sqrt(1 - height * height);

    const radius = 420;

    starPositions.push(
      radius * horizontal * Math.cos(theta),
      radius * height,
      radius * horizontal * Math.sin(theta)
    );
  }

  starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
  );

  const starMaterial = new THREE.PointsMaterial({
    color: 0xe4e8ff,
    size: 1.5,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    depthTest: false
  });

  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.renderOrder = -999;
  scene.add(stars);


  // Moon position.
  const moonPosition = new THREE.Vector3(-65, 105, -300);


  // Moon glow.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;

  const context = glowCanvas.getContext('2d');

  const gradient = context.createRadialGradient(
    128, 128, 5,
    128, 128, 128
  );

  gradient.addColorStop(0, 'rgba(210,220,255,0.42)');
  gradient.addColorStop(0.25, 'rgba(160,180,255,0.18)');
  gradient.addColorStop(0.6, 'rgba(120,145,220,0.06)');
  gradient.addColorStop(1, 'rgba(100,120,200,0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  const moonGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(45, 45),
  new THREE.MeshBasicMaterial({
    map: glowTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  })
);

moonGlow.position.copy(moonPosition);
moonGlow.renderOrder = -998;
scene.add(moonGlow);

  // Moon.
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(6, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe5e2d5
    })
  );

  moon.position.copy(moonPosition);
  scene.add(moon);

} // END createNightSky()

  // ----------------------------------------------------------
  // CAMERA
  // ----------------------------------------------------------// ----------------------------------------------------------
// SCENE
// ----------------------------------------------------------

scene = new THREE.Scene();

scene.background = new THREE.Color(0x252d3a);

scene.fog = new THREE.FogExp2(
  0x303846,
  0.003
);

createNightSky();


// ----------------------------------------------------------
// NIGHT SKY
// ----------------------------------------------------------

function createNightSky() {

  // Large sky dome with a blue-purple gradient.
  const skyGeometry = new THREE.SphereGeometry(450, 64, 32);

  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,

    vertexShader: `
      varying vec3 vPosition;

      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,

    fragmentShader: `
      varying vec3 vPosition;

      void main() {
        float height = normalize(vPosition).y;

        vec3 horizon = vec3(0.30, 0.27, 0.38);
        vec3 middle = vec3(0.10, 0.12, 0.25);
        vec3 zenith = vec3(0.025, 0.035, 0.10);

        vec3 colour = mix(
          horizon,
          middle,
          smoothstep(-0.12, 0.35, height)
        );

        colour = mix(
          colour,
          zenith,
          smoothstep(0.25, 0.95, height)
        );

        float purpleBand = exp(-pow((height - 0.12) * 8.0, 2.0));
        colour += vec3(0.045, 0.018, 0.065) * purpleBand;

        gl_FragColor = vec4(colour, 1.0);
      }
    `
  });

  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.renderOrder = -1000;
  scene.add(sky);


  // Stars.
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];

  for (let i = 0; i < 850; i++) {
    const theta = Math.random() * Math.PI * 2;
    const height = 0.08 + Math.random() * 0.91;
    const horizontal = Math.sqrt(1 - height * height);

    const radius = 420;

    starPositions.push(
      radius * horizontal * Math.cos(theta),
      radius * height,
      radius * horizontal * Math.sin(theta)
    );
  }

  starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
  );

  const starMaterial = new THREE.PointsMaterial({
    color: 0xe4e8ff,
    size: 1.5,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    depthTest: false
  });

  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.renderOrder = -999;
  scene.add(stars);


  // Moon position.
  const moonPosition = new THREE.Vector3(-65, 105, -300);


  // Moon glow.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;

  const context = glowCanvas.getContext('2d');

  const gradient = context.createRadialGradient(
    128, 128, 5,
    128, 128, 128
  );

  gradient.addColorStop(0, 'rgba(210,220,255,0.42)');
  gradient.addColorStop(0.25, 'rgba(160,180,255,0.18)');
  gradient.addColorStop(0.6, 'rgba(120,145,220,0.06)');
  gradient.addColorStop(1, 'rgba(100,120,200,0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  const moonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    })
  );

  moonGlow.position.copy(moonPosition);
  moonGlow.scale.set(105, 105, 1);
  scene.add(moonGlow);


  // Moon.
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(6, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe5e2d5
    })
  );

  moon.position.copy(moonPosition);
  scene.add(moon);

} // END createNightSky()

  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    350
  );

  camera.position.set(
    -7.5,
    1.7,
    33
  );

  camera.rotation.order = 'YXZ';

  camera.rotation.y = playerRotation;
  camera.rotation.x = playerPitch;

  // ----------------------------------------------------------
  // RENDERER
  // ----------------------------------------------------------

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;

  const world = document.getElementById('game-world');

  world.appendChild(renderer.domElement);

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';

  // ----------------------------------------------------------
  // AMBIENT LIGHT
  // ----------------------------------------------------------

  const ambient = new THREE.HemisphereLight(
    0xbac9df,
    0x625b50,
    0.25
  );

  scene.add(ambient);

  // ----------------------------------------------------------
  // MOONLIGHT
  // ----------------------------------------------------------

  const moonlight = new THREE.DirectionalLight(
  0xc5d5ed,
  1.2
);

moonlight.position.set(
  -35,
  55,
  20
);

moonlight.castShadow = true;

moonlight.shadow.mapSize.width = 2048;
moonlight.shadow.mapSize.height = 2048;

moonlight.shadow.camera.left = -100;
moonlight.shadow.camera.right = 100;
moonlight.shadow.camera.top = 100;
moonlight.shadow.camera.bottom = -100;

moonlight.shadow.camera.near = 1;
moonlight.shadow.camera.far = 180;

moonlight.shadow.bias = -0.0002;

scene.add(moonlight);

  // ----------------------------------------------------------
  // FLASHLIGHT
  // ----------------------------------------------------------

  createFlashlight();

  // ----------------------------------------------------------
  // WORLD
  // ----------------------------------------------------------

  buildPrologue();
  buildTown();

  // ----------------------------------------------------------
  // CONTROLS
  // ----------------------------------------------------------

  setupMouseControls();
  setupKeyboardControls();
  setupResizeHandler();

  // ----------------------------------------------------------
  // CLOCK AND FIRST FRAME
  // ----------------------------------------------------------

  clock = new THREE.Clock();

  chapterBox.textContent =
    `PROLOGUE — ${currentChapter}`;

  updateObjective(
    'Investigate your car.'
  );

  updateJournal();
  updateInventory();

  showMessage(
    'THE LAST ROAD\n\nYou are alone. Your car has broken down, and the road behind you has disappeared into the darkness.\n\nSomething is waiting in Ashford.',
    8000
  );

  animate();
}


// ============================================================
// INITIAL TITLE SCREEN
// ============================================================

showTitle();
