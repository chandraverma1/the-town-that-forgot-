import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const game = document.getElementById('game');

function showTitle() {
  game.innerHTML = `
    <div class="title-screen">
      <p class="eyebrow">A PLACE THAT SHOULD NOT EXIST</p>
      <h1>THE TOWN THAT FORGOT</h1>
      <p>Some towns keep secrets. This one has forgotten them.</p>
      <button id="start-button">BEGIN JOURNEY</button>
    </div>
  `;

  document.getElementById('start-button').onclick = startGame;
}

// --------------------------------------------------
// GAME STATE
// --------------------------------------------------

let scene, camera, renderer, clock;
let playerRotation = 0;
let playerPitch = 0;
let pointerLocked = false;
let gameStarted = false;
let currentChapter = 'prologue';

const keys = Object.create(null);
const colliders = [];
const interactables = [];
const inventory = [];
const discoveredClues = [];

let objective = 'Investigate your car.';
let journalOpen = false;
let inventoryOpen = false;
let dialogueOpen = false;
let dinerDoorOpen = false;

const playerRadius = 0.38;
const movementSpeed = 4.5;

let interactionPrompt;
let messageBox;
let objectiveBox;
let journalPanel;
let inventoryPanel;
let interactionHint;
let crosshair;

const gameState = {
  hasReadMessage: false,
  hasFoundPhotograph: false,
  hasEnteredTown: false,
  hasOpenedDiner: false,
  hasReadLedger: false,
  hasHeardRadio: false
};

// --------------------------------------------------
// MATERIALS AND HELPERS
// --------------------------------------------------

const mat = (color, roughness = 1, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const materials = {
  ground: mat(0x34343a),
  road: mat(0x24262d),
  pavement: mat(0x514e4b),
  brick: mat(0x66504a),
  brickLight: mat(0x71645a),
  plaster: mat(0x81776a),
  green: mat(0x586258),
  blue: mat(0x53616a),
  roof: mat(0x292a30),
  trim: mat(0x302d2d),
  wood: mat(0x493326),
  metal: mat(0x514038, 0.85, 0.35),
  dark: mat(0x111318),
  leaves: mat(0x26352e),
  leaves2: mat(0x394438),
  glass: new THREE.MeshStandardMaterial({
    color: 0x18232b,
    roughness: 0.28,
    metalness: 0.15,
    emissive: 0x101b20,
    emissiveIntensity: 0.35
  }),
  litGlass: new THREE.MeshStandardMaterial({
    color: 0x9a7045,
    roughness: 0.3,
    emissive: 0x8a4e20,
    emissiveIntensity: 0.8
  }),
  neon: new THREE.MeshStandardMaterial({
    color: 0x9d2927,
    emissive: 0x9d1714,
    emissiveIntensity: 2
  })
};

function box(parent, x, y, z, w, h, d, material) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, x, y, z, top, bottom, height, material, sides = 8) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, sides),
    material
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addCollider(x, z, width, depth) {
  const collider = {
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
    active: true
  };

  colliders.push(collider);
  return collider;
}

function addPointLight(parent, x, y, z, color, intensity, distance) {
  const light = new THREE.PointLight(color, intensity, distance);
  light.position.set(x, y, z);
  parent.add(light);
  return light;
}

function makeTextTexture(text, background = '#292322', foreground = '#e5cda4') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#a18a68';
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, 498, 114);

  ctx.fillStyle = foreground;
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66, 470);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addSign(parent, text, x, y, z, width, height, options = {}) {
  const material = new THREE.MeshStandardMaterial({
    map: makeTextTexture(text, options.background, options.foreground),
    emissive: options.emissive ? 0x542016 : 0x000000,
    emissiveIntensity: options.emissive ? 1.1 : 0
  });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    material
  );

  sign.position.set(x, y, z);
  parent.add(sign);
  return sign;
}

// --------------------------------------------------
// USER INTERFACE
// --------------------------------------------------

function createInterface() {
  const ui = document.createElement('div');

  ui.innerHTML = `
    <div id="game-objective"></div>
    <div id="game-prompt"></div>
    <div id="game-message"></div>
    <div id="game-hint">
      WASD: Move · Mouse: Look · E: Interact<br>
      J: Journal · I: Inventory · ESC: Release mouse
    </div>
    <div id="game-crosshair"></div>
    <div id="game-journal"></div>
    <div id="game-inventory"></div>
  `;

  game.appendChild(ui);

  objectiveBox = ui.querySelector('#game-objective');
  interactionPrompt = ui.querySelector('#game-prompt');
  messageBox = ui.querySelector('#game-message');
  interactionHint = ui.querySelector('#game-hint');
  crosshair = ui.querySelector('#game-crosshair');
  journalPanel = ui.querySelector('#game-journal');
  inventoryPanel = ui.querySelector('#game-inventory');

  const style = document.createElement('style');

  style.textContent = `
    #game-objective {
      position:absolute;
      top:22px;
      left:22px;
      color:#e5d7bd;
      background:rgba(0,0,0,.65);
      border-left:3px solid #a98b61;
      padding:12px 16px;
      font:14px Georgia,serif;
      pointer-events:none;
      max-width:300px;
    }

    #game-prompt {
      position:absolute;
      left:50%;
      bottom:110px;
      transform:translateX(-50%);
      color:#f0dfc2;
      background:rgba(0,0,0,.8);
      padding:12px 20px;
      font:15px Georgia,serif;
      display:none;
      pointer-events:none;
    }

    #game-message {
      position:absolute;
      left:50%;
      bottom:45px;
      transform:translateX(-50%);
      color:#e5d7bd;
      background:rgba(0,0,0,.8);
      padding:15px 22px;
      font:15px Georgia,serif;
      max-width:560px;
      width:80%;
      text-align:center;
      display:none;
      pointer-events:none;
    }

    #game-hint {
      position:absolute;
      left:20px;
      bottom:18px;
      color:#c9c0b0;
      background:rgba(0,0,0,.6);
      padding:10px 13px;
      font:12px Georgia,serif;
      line-height:1.6;
      pointer-events:none;
    }

    #game-crosshair {
      position:absolute;
      left:50%;
      top:50%;
      width:4px;
      height:4px;
      border-radius:50%;
      background:rgba(230,220,195,.8);
      transform:translate(-50%,-50%);
      pointer-events:none;
    }

    #game-journal, #game-inventory {
      display:none;
      position:absolute;
      top:50%;
      left:50%;
      transform:translate(-50%,-50%);
      width:min(520px,85vw);
      max-height:70vh;
      overflow:auto;
      padding:28px;
      color:#e5d7bd;
      background:rgba(24,21,19,.97);
      border:1px solid #806b50;
      font:16px/1.7 Georgia,serif;
      white-space:normal;
    }

    #game-journal h2, #game-inventory h2 {
      margin-top:0;
      color:#d9b98b;
    }
  `;

  game.appendChild(style);
  updateObjective();
}

function updateObjective() {
  objectiveBox.innerHTML = `<strong>OBJECTIVE</strong><br>${objective}`;
}

function setObjective(text) {
  objective = text;
  updateObjective();
}

function showMessage(text, duration = 4500) {
  messageBox.textContent = text;
  messageBox.style.display = 'block';

  clearTimeout(showMessage.timeout);
  showMessage.timeout = setTimeout(() => {
    messageBox.style.display = 'none';
  }, duration);
}

function addClue(title, description) {
  if (discoveredClues.some(clue => clue.title === title)) return;

  discoveredClues.push({ title, description });
  showMessage(`Clue added to journal: ${title}`);
}

function addItem(name, description) {
  if (inventory.some(item => item.name === name)) return;

  inventory.push({ name, description });
  showMessage(`Collected: ${name}`);
}

function toggleJournal() {
  journalOpen = !journalOpen;
  inventoryOpen = false;

  journalPanel.style.display = journalOpen ? 'block' : 'none';
  inventoryPanel.style.display = 'none';

  if (journalOpen) {
    journalPanel.innerHTML = `
      <h2>JOURNAL</h2>
      <p><em>Things I have discovered.</em></p>
      ${
        discoveredClues.length
          ? discoveredClues.map(clue =>
              `<h3>${clue.title}</h3><p>${clue.description}</p>`
            ).join('')
          : '<p>The pages are empty. I should look around.</p>'
      }
      <p><small>Press J to close.</small></p>
    `;
  }
}

function toggleInventory() {
  inventoryOpen = !inventoryOpen;
  journalOpen = false;

  inventoryPanel.style.display = inventoryOpen ? 'block' : 'none';
  journalPanel.style.display = 'none';

  if (inventoryOpen) {
    inventoryPanel.innerHTML = `
      <h2>INVENTORY</h2>
      ${
        inventory.length
          ? inventory.map(item =>
              `<h3>${item.name}</h3><p>${item.description}</p>`
            ).join('')
          : '<p>You are carrying nothing.</p>'
      }
      <p><small>Press I to close.</small></p>
    `;
  }
}

// --------------------------------------------------
// INTERACTIONS
// --------------------------------------------------

function addInteraction(x, y, z, radius, label, action) {
  interactables.push({
    position: new THREE.Vector3(x, y, z),
    radius,
    label,
    action
  });
}

function nearestInteraction() {
  let nearest = null;
  let nearestDistance = Infinity;

  const playerPosition = camera.position;

  for (const item of interactables) {
    const distance = playerPosition.distanceTo(item.position);

    if (distance < item.radius && distance < nearestDistance) {
      nearest = item;
      nearestDistance = distance;
    }
  }

  return nearest;
}

function interact() {
  if (journalOpen || inventoryOpen || dialogueOpen) return;

  const item = nearestInteraction();

  if (!item) {
    showMessage('There is nothing here to interact with.', 1800);
    return;
  }

  item.action();
}

// --------------------------------------------------
// PROLOGUE: THE LAST ROAD
// --------------------------------------------------

function buildPrologue() {
  // Long stretch of road
  box(scene, 0, -0.4, 30, 100, 0.8, 130, materials.ground);
  box(scene, 0, -0.02, 20, 12, 0.12, 130, materials.road);

  // Road markings
  for (let z = 80; z > -45; z -= 12) {
    box(scene, 0, 0.05, z, 0.12, 0.02, 4, mat(0x9c927c));
  }

  // Roadside grass and trees
  for (let i = 0; i < 28; i++) {
    const z = 75 - i * 4.5;

    for (const side of [-1, 1]) {
      const x = side * (12 + (i % 3) * 3);

      cylinder(scene, 21, 0.55, -34, 2.8, 3.1, 0.72, mat(0x77736b), 12);

      const leaves = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.0, 1),
        i % 2 ? materials.leaves : materials.leaves2
      );

      leaves.position.set(x, 5, z);
      scene.add(leaves);
    }
  }

  // Broken-down car
  const car = new THREE.Group();
  car.position.set(-3.5, 0, 31);
  car.rotation.y = -0.15;
  scene.add(car);

  box(car, 0, 0.65, 0, 4.4, 1.1, 2.0, mat(0x343b42));
  box(car, 0, 1.35, -0.1, 2.5, 0.85, 1.7, mat(0x20282d));

  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.05, 1.05]) {
      cylinder(car, x, 0.35, z, 0.42, 0.42, 0.25, materials.dark, 12);
    }
  }

  addCollider(-3.5, 31, 4.8, 2.6);

  // Headlights
  const headlight = new THREE.SpotLight(0xffd8a0, 90, 30, Math.PI / 5, 0.5);
  headlight.position.set(-3.5, 1.0, 29.5);
  headlight.target.position.set(-3.5, 0.5, 5);
  scene.add(headlight, headlight.target);

  // Roadside sign
  const roadsideSign = new THREE.Group();
  roadsideSign.position.set(6, 0, 5);
  scene.add(roadsideSign);

  box(roadsideSign, 0, 2, 0, 0.18, 4, 0.18, materials.metal);
  box(roadsideSign, 0, 3.5, 0, 5.5, 1.6, 0.2, mat(0x333a34));
  addSign(roadsideSign, 'WELCOME', 0, 3.5, 0.12, 5, 1.1);

  // Glove compartment note
  const note = box(scene, -3.5, 1.15, 29.4, 0.5, 0.03, 0.35, mat(0xd4c6a8));

  addInteraction(-3.5, 1.3, 29.4, 3.0, 'Examine the note [E]', () => {
    if (gameState.hasReadMessage) {
      showMessage('The message is still in your pocket. You have read it already.');
      return;
    }

    gameState.hasReadMessage = true;

    addClue(
      'The message',
      'A folded note reads: "If you remember me, come before midnight." There is no signature.'
    );

    addItem('Folded message', 'A note with a message from someone who knows you.');

    showMessage(
      'The paper is damp. In hurried handwriting, it says: "If you remember me, come before midnight."'
    );

    setObjective('Find out who sent the message. Look around the car.');
  });

  // Photograph
  const photo = box(scene, -1.8, 1.1, 29.4, 0.35, 0.025, 0.45, mat(0xb7aa91));

  addInteraction(-1.8, 1.2, 29.4, 2.5, 'Examine the photograph [E]', () => {
    if (!gameState.hasReadMessage) {
      showMessage('You should read the note first.');
      return;
    }

    if (!gameState.hasFoundPhotograph) {
      gameState.hasFoundPhotograph = true;

      addClue(
        'The photograph',
        'The photograph shows the town diner. You are standing outside it, although you have never been here.'
      );

      addItem('Photograph', 'A photograph of you outside the Old Town Diner.');

      showMessage(
        'You turn the photograph over. On the back, someone has written: "You have been here before."'
      );

      setObjective('Leave the car and follow the road towards the town.');
    } else {
      showMessage('The photograph shows you standing outside the diner.');
    }
  });

  // Car door / departure
  addInteraction(-3.5, 1.5, 28, 3.5, 'Leave the car [E]', () => {
    if (!gameState.hasReadMessage) {
      showMessage('You should check the glove compartment before leaving.');
      return;
    }

    showMessage('The engine is dead. You take the photograph and step onto the road.');
    setObjective('Walk towards the town sign.');
  });

  // Town entrance trigger
  addInteraction(6, 1.5, 5, 4, 'Examine the town sign [E]', () => {
    if (!gameState.hasReadMessage) {
      showMessage('You have no reason to leave the road yet.');
      return;
    }

    if (!gameState.hasEnteredTown) {
      gameState.hasEnteredTown = true;
      currentChapter = 'town';

      addClue(
        'The town sign',
        'The sign has no town name. Someone has scratched away the letters.'
      );

      showMessage(
        'The sign has been scratched clean. Beyond it, a row of streetlights leads into the town.'
      );

      setObjective('Find somewhere to ask for help. The diner is open.');
    }
  });

  addInteraction(0, 1.5, -2, 4, 'Walk into town [E]', () => {
    if (!gameState.hasEnteredTown) {
      showMessage('You should examine the sign first.');
      return;
    }

    showMessage('The town is quiet. Too quiet.');
  });
}

// --------------------------------------------------
// TOWN BUILDINGS
// --------------------------------------------------

function makeBuilding(options) {
  const {
    x, z, width, depth, height, wall, name,
    diner = false
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  if (diner) {
    // Back and side walls
    box(group, 0, height / 2, -depth / 2, width, height, 0.3, wall);
    box(group, -width / 2, height / 2, 0, 0.3, height, depth, wall);
    box(group, width / 2, height / 2, 0, 0.3, height, depth, wall);

    // Front wall: leave the entrance open
    box(group, -4.25, height / 2, depth / 2, 6.5, height, 0.3, wall);
    box(group, 4.25, height / 2, depth / 2, 6.5, height, 0.3, wall);
    box(group, 0, height - 0.5, depth / 2, 2, 1, 0.3, wall);

    // Roof
    box(group, 0, height + 0.12, 0, width + 0.65, 0.28, depth + 0.55, materials.roof);

    // Collision boundaries, leaving entrance gap
    addCollider(x, z - depth / 2, width, 0.55);
    addCollider(x - width / 2, z, 0.55, depth);
    addCollider(x + width / 2, z, 0.55, depth);
    addCollider(x - 4.25, z + depth / 2, 6.5, 0.55);
    addCollider(x + 4.25, z + depth / 2, 6.5, 0.55);

    // Entrance frame
    box(group, -1.0, 1.3, depth / 2 + 0.12, 0.15, 2.6, materials.trim);
    box(group, 1.0, 1.3, depth / 2 + 0.12, 0.15, 2.6, materials.trim);

    // Hinged door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.92, 0, depth / 2 + 0.2);
    group.add(doorPivot);

    box(doorPivot, 0.46, 1.2, 0, 0.92, 2.35, 0.12, materials.wood);
    box(doorPivot, 0.46, 1.65, 0.075, 0.58, 0.75, 0.025, materials.glass);
    box(doorPivot, 0.78, 1.05, 0.12, 0.06, 0.17, 0.07, mat(0xb69a65));

    box(group, 0, 3.35, depth / 2 + 0.85, width * 0.86, 0.22, 1.55, mat(0x8d7560));

    for (let i = 0; i < 9; i++) {
      box(
        group,
        -width * 0.4 + i * width * 0.1,
        3.22,
        depth / 2 + 0.85,
        0.08, 0.12, 1.52,
        mat(i % 2 ? 0xb8a58b : 0x694b43)
      );
    }

    box(group, 0, height - 0.25, depth / 2 + 0.18, 8.5, 1, 0.22, materials.trim);

    addSign(
      group,
      name,
      0,
      height - 0.25,
      depth / 2 + 0.31,
      8.1,
      0.78,
      { background: '#341b1b', foreground: '#f1c5a0', emissive: true }
    );

    addInteraction(
      x,
      1.4,
      z + depth / 2 + 1.3,
      3.2,
      'Open / close the diner door [E]',
      () => {
        dinerDoorOpen = !dinerDoorOpen;
        doorPivot.rotation.y = dinerDoorOpen ? -Math.PI / 2 : 0;
        gameState.hasOpenedDiner = true;

        if (dinerDoorOpen) {
          showMessage('The door creaks open. A bell rings somewhere inside.');
          setObjective('Enter the diner and look around.');
        } else {
          showMessage('The diner door closes behind you.');
        }
      }
    );

    return group;
  }

  // Solid buildings
  box(group, 0, height / 2, 0, width, height, depth, wall);
  box(group, 0, height + 0.12, 0, width + 0.65, 0.28, depth + 0.55, materials.roof);

  addCollider(x, z, width + 0.5, depth + 0.5);

  // Front windows
  for (let i = 0; i < 3; i++) {
    const wx = -width / 2 + 2.5 + i * (width - 5) / 2;

    box(group, wx, 2.1, depth / 2 + 0.16, 1.5, 1.6, 0.1, materials.glass);
    box(group, wx, 2.1, depth / 2 + 0.23, 1.62, 0.08, 0.08, materials.trim);
    box(group, wx, 2.1, depth / 2 + 0.23, 0.08, 1.72, 0.08, materials.trim);
  }

  box(group, 0, height - 0.25, depth / 2 + 0.15, Math.min(width * 0.78, 8.5), 0.9, 0.2, materials.trim);
  addSign(group, name, 0, height - 0.25, depth / 2 + 0.28, Math.min(width * 0.75, 8.1), 0.7);

  return group;
}

function buildDinerInterior(diner) {
  // All positions here are LOCAL to the diner group.
  // This fixes the previous world-coordinate placement problem.

  box(diner, 0, 0.13, 0, 14.3, 0.18, 10.3, mat(0x51483f));
  box(diner, 0, 5.35, 0, 14.3, 0.18, 10.3, mat(0x29272a));

  // Counter
  box(diner, 0, 1.0, -3.7, 7.5, 1.7, 1.0, mat(0x49362c));
  box(diner, 0, 1.9, -3.7, 7.7, 0.18, 1.1, mat(0x8b8171));

  // Stools
  for (let i = 0; i < 5; i++) {
    const x = -3 + i * 1.5;

    cylinder(diner, x, 0.65, -2.7, 0.28, 0.28, 0.12, mat(0x8c3930), 12);
    cylinder(diner, x, 0.32, -2.7, 0.06, 0.06, 0.58, materials.metal);
  }

  // Booths
  for (const x of [-4.5, 0, 4.5]) {
    box(diner, x, 0.55, 2.0, 2.4, 0.75, 0.75, mat(0x713c34));
    box(diner, x, 1.1, 1.72, 2.4, 0.65, 0.2, mat(0x713c34));
    box(diner, x, 0.9, 3.0, 1.4, 0.12, 0.9, mat(0x654a36));
  }

  // Tables
  for (const x of [-5, 0, 5]) {
    cylinder(diner, x, 0.95, 3.0, 0.65, 0.65, 0.12, mat(0x88735c), 12);
    cylinder(diner, x, 0.48, 3.0, 0.08, 0.08, 0.85, materials.metal);
  }

  // Kitchen partition, with a gap in the centre
  box(diner, -3.5, 1.4, -3.65, 7, 2.8, 0.12, mat(0x282522));
  box(diner, 0, 2.8, -3.65, 1.5, 0.12, 0.12, mat(0x282522));

  // Kitchen equipment
  box(diner, 0, 1.0, -8.0, 6.5, 1.8, 1.1, mat(0x55514b));
  box(diner, 0, 1.95, -8.0, 6.6, 0.15, 1.2, mat(0x88847c));

  for (let i = 0; i < 3; i++) {
    box(diner, -2 + i * 2, 2.8, -9.8, 1.5, 0.12, 0.35, materials.metal);
  }

  // Interior lights
  for (const x of [-5, 0, 5]) {
    addPointLight(diner, x, 4.5, -1, 0xd39a61, 1.2, 9);
  }

  // Menu
  box(diner, 0, 3.5, -5.45, 3.2, 1.5, 0.12, mat(0x171716));
  addSign(
    diner,
    'BREAKFAST ALL DAY',
    0,
    3.5,
    -5.36,
    2.9,
    0.9,
    { background: '#171716', foreground: '#e3d2ad' }
  );

  // Interactable radio
  box(diner, -5.5, 2.05, -3.65, 0.7, 0.35, 0.35, mat(0x242323));

  addInteraction(-25.5, 2.1, -34.65, 2.3, 'Listen to the radio [E]', () => {
    gameState.hasHeardRadio = true;

    showMessage(
      'The radio crackles. A woman whispers: "He came back. He always comes back."'
    );

    addClue(
      'The radio broadcast',
      'A woman on the diner radio seems to know that someone has returned to town.'
    );

    setObjective('Find out who the woman was talking about.');
  });

  // Interactable ledger in diner
  box(diner, 5.5, 1.1, -3.5, 0.7, 0.08, 0.5, mat(0x493b2c));

  addInteraction(-14.5, 1.2, -34.5, 2.2, 'Read the ledger [E]', () => {
    if (!gameState.hasReadLedger) {
      gameState.hasReadLedger = true;

      showMessage(
        'The ledger contains a list of names. The final entry is your own name, dated tomorrow.'
      );

      addClue(
        'The diner ledger',
        'A ledger behind the counter lists the protagonist as a visitor, dated tomorrow.'
      );

      setObjective('Investigate the county records office.');
    } else {
      showMessage('Your name is still the last entry in the ledger.');
    }
  });
}

function buildTown() {
  // Main street
  box(scene, 0, -0.35, -35, 230, 0.7, 250, materials.ground);
  box(scene, 0, -0.015, -40, 13, 0.12, 190, materials.road);
  box(scene, 0, -0.015, -34, 180, 0.12, 13, materials.road);

  // Sidewalks
  box(scene, -8.1, 0.12, -40, 2, 0.22, 190, materials.pavement);
  box(scene, 8.1, 0.12, -40, 2, 0.22, 190, materials.pavement);

  // Town square
  box(scene, 21, 0.075, -34, 29, 0.22, 30, materials.pavement);

  cylinder(scene, 21, 0.55, -34, 2.8, 3.1, 0.72, mat(0x77736b), scene, 12);
  cylinder(scene, 21, 0.91, -34, 2.45, 2.45, 0.08, mat(0x263b43), scene, 12);
  cylinder(scene, 21, 1.25, -34, 0.55, 0.8, 0.65, mat(0x77736b), scene, 8);

  addCollider(21, -34, 5.8, 5.8);

  // Main buildings
  const recordsOffice = makeRecordsOffice();

  makeBuilding({
    x: 20, z: -55, width: 13, depth: 10, height: 5.5,
    wall: materials.brickLight, name: 'MERCANTILE'
  });

  makeBuilding({
    x: 20, z: -12, width: 12, depth: 10, height: 5.2,
    wall: materials.green, name: 'PHARMACY'
  });

  makeBuilding({
    x: -20, z: -12, width: 13, depth: 10, height: 5.2,
    wall: materials.plaster, name: 'COUNTY RECORDS'
  });

  makeBuilding({
    x: 45, z: -55, width: 14, depth: 11, height: 5.5,
    wall: materials.blue, name: 'HARDWARE & FEED'
  });

  // Diner and interior
  const diner = makeBuilding({
    x: -20,
    z: -31,
    width: 15,
    depth: 11,
    height: 5.5,
    wall: materials.brick,
    name: 'THE OLD TOWN DINER',
    diner: true
  });

  buildDinerInterior(diner);

  // Church
  const church = new THREE.Group();
  church.position.set(-45, 0, -90);
  scene.add(church);

  box(church, 0, 3, 0, 17, 6, 15, mat(0x777064));
  box(church, 0, 6.2, 0, 18, 0.4, materials.roof);
  box(church, 0, 8, -5, 4, 4, mat(0x6a6258));
  cylinder(church, 0, 11, -5, 0.08, 0.08, 2, materials.metal, 6);
  addSign(church, 'ST. MARYS', 0, 4.6, 7.7, 5.5, 0.9);

  addCollider(-45, -90, 17.5, 15.5);

  // Cemetery
  for (let i = 0; i < 18; i++) {
    const x = -55 + (i % 6) * 3.2;
    const z = -105 + Math.floor(i / 6) * 3.5;

    box(scene, x, 0.55, z, 0.9, 1.1, 0.25, mat(0x8a867a));
  }

  // Motel
  const motel = new THREE.Group();
  motel.position.set(43, 0, -95);
  scene.add(motel);

  box(motel, 0, 2.4, 0, 24, 4.8, 8, materials.green);
  box(motel, 0, 4.9, 0, 24.5, 0.3, 8.5, materials.roof);

  for (let i = 0; i < 6; i++) {
    const x = -10 + i * 4;
    box(motel, x, 2.1, 4.1, 2.4, 2.3, 0.12, materials.wood);
    box(motel, x, 2.5, 4.2, 1.5, 1.0, 0.04, materials.glass);
  }

  box(motel, 0, 5.8, 4.5, 8, 1.5, 0.3, materials.trim);
  addSign(motel, 'MOTEL', 0, 5.8, 4.7, 7, 1.0);
  addCollider(43, -95, 24.5, 9);

  // Gas station
  const gas = new THREE.Group();
  gas.position.set(43, 0, -25);
  scene.add(gas);

  box(gas, 0, 2.2, 0, 13, 4.4, 9, mat(0x7a6b5a));
  box(gas, 0, 4.6, 0, 13.5, 0.3, 9.5, materials.roof);
  box(gas, 0, 4.8, -8, 13, 0.4, 8, mat(0x77736b));

  for (const x of [-5.5, 5.5]) {
    box(gas, x, 2.4, -8, 0.3, 4.8, 0.3, mat(0x77736b));
  }

  for (const x of [-3.5, 3.5]) {
    box(gas, x, 1.1, -8, 0.9, 2.0, 0.8, mat(0x8d2924));
    box(gas, x, 1.7, -8.42, 0.6, 0.45, 0.04, materials.glass);
  }

  addSign(gas, 'GAS', 0, 3.2, 4.7, 4.5, 0.8);
  addCollider(43, -25, 13.5, 9.5);

  // Streetlights
  for (let z = 20; z > -125; z -= 22) {
    for (const x of [-10, 10]) {
      cylinder(scene, x, 3.2, z, 0.09, 0.13, 6.4, materials.metal);
      box(scene, x + 0.8, 6.3, z, 1.6, 0.12, 0.12, materials.metal);

      addPointLight(scene, x + 1.45, 5.8, z, 0xd9a66d, 1.8, 15);
    }
  }

  // Trees
  for (const [x, z, scale] of [
    [-12, -15, 1.2], [12, -15, 1.1],
    [-12, -58, 1.3], [12, -58, 1.2],
    [-33, -50, 1.4], [33, -50, 1.3],
    [-34, -80, 1.6], [34, -80, 1.5],
    [-62, -65, 1.8], [63, -80, 1.7]
  ]) {
    cylinder(scene, x, 2 * scale, z, 0.25 * scale, 0.38 * scale, 4 * scale, mat(0x40352d));

    const leaves = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.6 * scale, 1),
      materials.leaves
    );

    leaves.position.set(x, 4.5 * scale, z);
    scene.add(leaves);
  }

  // More clues around town
  addInteraction(-20, 1.5, -48, 3.0, 'Examine the town hall [E]', () => {
    showMessage('The town hall doors are locked. A notice is pinned to the wall.');
    addClue(
      'Town hall notice',
      'A notice says the town council meeting has been postponed indefinitely. It is dated twenty years ago.'
    );
  });

  function makeRecordsOffice() {
  const group = new THREE.Group();
  group.position.set(-20, 0, -12);
  scene.add(group);

  const wall = materials.plaster;

  // Main walls, with an entrance in the front.
  box(group, 0, 2.6, -5, 13, 5.2, 0.3, wall);
  box(group, -6.5, 2.6, 0, 0.3, 5.2, 10, wall);
  box(group, 6.5, 2.6, 0, 0.3, 5.2, 10, wall);

  box(group, -4.25, 2.6, 5, 4.5, 5.2, 0.3, wall);
  box(group, 4.25, 2.6, 5, 4.5, 5.2, 0.3, wall);

  // Roof and floor.
  box(group, 0, 5.3, 0, 13.5, 0.3, 10.5, materials.roof);
  box(group, 0, 0.05, 0, 13, 0.15, 10, materials.pavement);

  // Door frame.
  box(group, -2, 1.4, 5.15, 0.15, 2.8, 0.2, materials.trim);
  box(group, 2, 1.4, 5.15, 0.15, 2.8, 0.2, materials.trim);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.9, 0, 5.2);
  group.add(doorPivot);

  box(doorPivot, 0.95, 1.35, 0, 1.9, 2.7, 0.16, materials.wood);
  box(doorPivot, 0.95, 1.85, 0.1, 1.1, 0.8, 0.04, materials.glass);

  let doorOpen = false;

  addInteraction(-20, 1.5, -5.5, 3.2, 'Open records office [E]', () => {
    doorOpen = !doorOpen;
    doorPivot.rotation.y = doorOpen ? -Math.PI / 2 : 0;

    showMessage(
      doorOpen
        ? 'The records office door opens. The room smells of dust and old paper.'
        : 'You close the records office door.'
    );
  });

  // Interior furniture.
  box(group, -3.5, 1.1, -1.5, 3.5, 1.8, 0.9, materials.wood);
  box(group, 2.7, 1.1, -1.5, 3.2, 1.8, 0.9, materials.wood);

  // Filing cabinets.
  for (let i = 0; i < 4; i++) {
    box(
      group,
      -4.5 + i * 2.2,
      1.2,
      -4.1,
      1.8,
      2.2,
      0.7,
      materials.metal
    );
  }

  // Desk.
  box(group, 0, 0.9, 2.0, 3.8, 0.15, 1.6, materials.wood);
  box(group, -1.5, 0.45, 2.0, 0.15, 0.9, 1.4, materials.wood);
  box(group, 1.5, 0.45, 2.0, 0.15, 0.9, 1.4, materials.wood);

  addPointLight(group, 0, 4.4, 0, 0xd39a61, 1.5, 12);

  // Collision walls.
  addCollider(-20, -17, 13, 0.55);
  addCollider(-26.5, -12, 0.55, 10);
  addCollider(-13.5, -12, 0.55, 10);
  addCollider(-24.25, -7, 4.5, 0.55);
  addCollider(-15.75, -7, 4.5, 0.55);

  // File on the desk.
  addInteraction(-20, 1.2, -10, 2.2, 'Examine the file [E]', () => {
    showMessage(
      'The file is labelled with your name. Inside is a photograph of a house you recognise, although you cannot remember why.'
    );

    addClue(
      'The records office file',
      'A file bearing your name contains a photograph of a house. The document is dated twenty years ago.'
    );

    setObjective('Look through the filing cabinets for more information.');
  });

  // A key hidden in a drawer.
  addInteraction(-16.5, 1.2, -16.1, 2.0, 'Search the filing cabinet [E]', () => {
    if (!inventory.some(item => item.name === 'Brass key')) {
      addItem(
        'Brass key',
        'A small brass key found inside an old filing cabinet. It has the number 9 engraved on it.'
      );

      addClue(
        'The number nine',
        'The brass key is engraved with the number 9. It may belong to a motel room.'
      );

      setObjective('Find out what the key to room 9 opens.');
    } else {
      showMessage('The filing cabinet is empty.');
    }
  });

  return group;
}
    if (!gameState.hasReadLedger) {
      showMessage('The records office is locked. You should explore the diner first.');
      return;
    }

    showMessage('Through the window, you see shelves of files. One drawer is slightly open.');
    addClue(
      'County records',
      'A file visible through the window bears your surname. The date on it is twenty years old.'
    );

    setObjective('Find out why your name appears in the town records.');
  });

  addInteraction(20, 1.5, -55, 3.0, 'Examine the mercantile [E]', () => {
    showMessage('The shop is dark. A handwritten sign says: CLOSED UNTIL FURTHER NOTICE.');
    addClue(
      'Mercantile sign',
      'The shop has been closed for years, but its window display looks freshly arranged.'
    );
  });
}

// --------------------------------------------------
// COLLISION SYSTEM
// --------------------------------------------------

function collidesAt(x, z) {
  for (const wall of colliders) {
    if (!wall.active) continue;

    const closestX = Math.max(wall.minX, Math.min(x, wall.maxX));
    const closestZ = Math.max(wall.minZ, Math.min(z, wall.maxZ));

    const dx = x - closestX;
    const dz = z - closestZ;

    if (dx * dx + dz * dz < playerRadius * playerRadius) {
      return true;
    }
  }

  return false;
}

function movePlayer(dx, dz) {
  const nextX = camera.position.x + dx;

  if (!collidesAt(nextX, camera.position.z)) {
    camera.position.x = nextX;
  }

  const nextZ = camera.position.z + dz;

  if (!collidesAt(camera.position.x, nextZ)) {
    camera.position.z = nextZ;
  }
}

// --------------------------------------------------
// CONTROLS
// --------------------------------------------------

function setupControls() {
  renderer.domElement.addEventListener('click', () => {
    if (!pointerLocked && !journalOpen && !inventoryOpen) {
      renderer.domElement.requestPointerLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  });

  document.addEventListener('mousemove', event => {
    if (!pointerLocked) return;

    playerRotation -= event.movementX * 0.0021;
    playerPitch -= event.movementY * 0.0021;

    playerPitch = Math.max(
      -Math.PI / 2.2,
      Math.min(Math.PI / 2.2, playerPitch)
    );

    camera.rotation.y = playerRotation;
    camera.rotation.x = playerPitch;
  });

  window.addEventListener('keydown', event => {
    keys[event.code] = true;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }

    if (event.repeat) return;

    if (event.code === 'KeyE') interact();
    if (event.code === 'KeyJ') toggleJournal();
    if (event.code === 'KeyI') toggleInventory();
  });

  window.addEventListener('keyup', event => {
    keys[event.code] = false;
  });

  window.addEventListener('blur', () => {
    for (const key in keys) keys[key] = false;
  });
}

// --------------------------------------------------
// ANIMATION
// --------------------------------------------------

function animate() {
  if (!gameStarted) return;

  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (!journalOpen && !inventoryOpen) {
    let forward = 0;
    let sideways = 0;

    if (keys.KeyW || keys.ArrowUp) forward += 1;
    if (keys.KeyS || keys.ArrowDown) forward -= 1;
    if (keys.KeyA || keys.ArrowLeft) sideways -= 1;
    if (keys.KeyD || keys.ArrowRight) sideways += 1;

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
  }

  const nearby = nearestInteraction();

  if (nearby && !journalOpen && !inventoryOpen) {
    interactionPrompt.textContent = nearby.label;
    interactionPrompt.style.display = 'block';
  } else {
    interactionPrompt.style.display = 'none';
  }

  renderer.render(scene, camera);
}

// --------------------------------------------------
// START GAME
// --------------------------------------------------

function startGame() {
  game.innerHTML = '';

  Object.assign(game.style, {
    padding: '0',
    display: 'block',
    width: '100%',
    height: '100vh',
    overflow: 'hidden',
    position: 'relative'
  });

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.FogExp2(0x171d29, 0.0035);

  camera = new THREE.PerspectiveCamera(
    72,
    innerWidth / innerHeight,
    0.1,
    260
  );

  // Begin beside the broken-down car.
  camera.position.set(-3.5, 1.7, 35);
  camera.rotation.order = 'YXZ';

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  game.appendChild(renderer.domElement);

  // Lighting
  scene.add(new THREE.HemisphereLight(0x758096, 0x211d20, 0.8));

  const moon = new THREE.DirectionalLight(0x8a9ab8, 0.75);
  moon.position.set(-35, 65, 25);
  scene.add(moon);

  // Flashlight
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

  createInterface();
  buildPrologue();
  buildTown();
  setupControls();

  clock = new THREE.Clock();
  gameStarted = true;

  showMessage(
    '11:47 PM. The engine has stopped. The road is empty, and your phone has no signal.',
    6000
  );

  setObjective('Investigate your car. Press E near the glove compartment.');

  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;

    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  animate();
}

showTitle();
