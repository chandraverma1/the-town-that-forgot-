
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const game = document.getElementById("game");

function showTitle() {
  game.innerHTML = `
    <h1>THE TOWN THAT FORGOT</h1>
    <p>Some towns keep secrets. This one has forgotten them.</p>
    <button id="start-button">NEW GAME</button>
  `;

  document.getElementById("start-button").onclick = showBeginning;
}

function showBeginning() {
  game.innerHTML = `
    <h1>THE BEGINNING</h1>
    <p>You arrive in a town that does not appear on most maps.</p>
    <p>Your phone has lost its signal.</p>
    <button id="continue-button">CONTINUE</button>
  `;

  document.getElementById("continue-button").onclick = showTown;
}



function showTown() {
  game.innerHTML = "";

  game.style.padding = "0";
  game.style.display = "block";
  game.style.width = "100%";
  game.style.height = "100vh";
  game.style.overflow = "hidden";

  const scene = new THREE.Scene();
  // HEAVY NIGHT FOG
scene.background = new THREE.Color(0x090e19);
scene.fog = new THREE.FogExp2(0x171d2b, 0.035);

  const camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  
// PLAYER MOVEMENT
const keys = {};

const movementSpeed = 0.07;
const turnSpeed = 0.025;

let playerRotation = 0;

  let playerPitch = 0;
const mouseSensitivity = 0.002;

function keyDown(event) {
  const key = event.key.toLowerCase();

  if (["w", "a", "s", "d", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
    keys[key] = true;
  }
}

function keyUp(event) {
  keys[event.key.toLowerCase()] = false;
}

function clearKeys() {
  for (const key in keys) {
    keys[key] = false;
  }
}

window.addEventListener("keydown", keyDown);
window.addEventListener("keyup", keyUp);
window.addEventListener("blur", clearKeys);
  camera.position.set(0, 1.7, 8);
  camera.lookAt(0, 1.7, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: false
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  game.appendChild(renderer.domElement);

  // MOUSE LOOK
renderer.domElement.addEventListener("click", function() {
  renderer.domElement.requestPointerLock();
});

  document.addEventListener("mousemove", function(event) {
  if (document.pointerLockElement !== renderer.domElement) return;

  playerRotation -= event.movementX * mouseSensitivity;
  playerPitch -= event.movementY * mouseSensitivity;

  playerPitch = Math.max(
    -Math.PI / 2,
    Math.min(Math.PI / 2, playerPitch)
);

  camera.rotation.order = "YXZ";
camera.rotation.y = playerRotation;
camera.rotation.x = playerPitch;
});

  // NIGHT LIGHTING
  const ambientLight = new THREE.AmbientLight(0x414b60, 0.65);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight(0x75809b, 0.8);
  moonLight.position.set(-5, 12, 5);
  scene.add(moonLight);
 
  // PLAYER FLASHLIGHT
const flashlight = new THREE.SpotLight(
  0xffd9a3,
  300,
  45,
  Math.PI / 5,
  0.5,
  1
);

// Attach the light to the camera
camera.add(flashlight);
flashlight.position.set(0, 0, 0);

// Keep the target in the scene, not inside the camera
const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0, 1.5, -20);
scene.add(flashlightTarget);

flashlight.target = flashlightTarget;
  scene.add(camera);

  // WEATHERED WALL TEXTURE
// AGED BRICK WALL TEXTURE
const wallCanvas = document.createElement("canvas");
wallCanvas.width = 512;
wallCanvas.height = 512;

const ctx = wallCanvas.getContext("2d");

// Mortar
ctx.fillStyle = "#62534f";
ctx.fillRect(0, 0, 512, 512);

// Individual bricks
for (let row = 0; row < 20; row++) {
  const offset = row % 2 === 0 ? 0 : -32;

  for (let col = 0; col < 9; col++) {
    const x = col * 64 + offset;
    const y = row * 26;

    const shades = ["#795c55", "#87645b", "#684e49", "#927168"];
    const shade = shades[Math.floor(Math.random() * shades.length)];

    ctx.fillStyle = shade;
    ctx.fillRect(x + 2, y + 2, 60, 22);

    // Worn patches
    ctx.fillStyle = "rgba(35, 30, 32, 0.25)";
    ctx.fillRect(x + 5, y + 5, Math.random() * 30, 3);
  }
}

// Damp staining
const stain = ctx.createLinearGradient(0, 0, 0, 512);
stain.addColorStop(0, "rgba(20, 25, 30, 0.05)");
stain.addColorStop(1, "rgba(15, 18, 25, 0.55)");

ctx.fillStyle = stain;
ctx.fillRect(0, 0, 512, 512);

const wallTexture = new THREE.CanvasTexture(wallCanvas);
wallTexture.colorSpace = THREE.SRGBColorSpace;
wallTexture.wrapS = THREE.RepeatWrapping;
wallTexture.wrapT = THREE.RepeatWrapping;
wallTexture.repeat.set(1, 1);
  
  // MATERIALS
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x252936,
    roughness: 1
  });

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x34313b,
    roughness: 1
  });

  const houseMaterial = new THREE.MeshStandardMaterial({
  map: wallTexture,
  color: 0xffffff,
  roughness: 1
});

  const roofMaterial = new THREE.MeshStandardMaterial({
    color: 0x242432,
    roughness: 1
  });

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0xd2a66f,
    emissive: 0xb77b36,
    emissiveIntensity: 1.5
  });

  // GROUND
  function addBox(x, y, z, width, height, depth, material) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    scene.add(object);
    return object;
  }

  addBox(0, -0.2, -15, 100, 0.4, 100, groundMaterial);

  // TOWN ROAD NETWORK

// Main street
addBox(0, 0.02, -25, 9, 0.08, 100, roadMaterial);

// Road running across the town
addBox(0, 0.02, -25, 100, 0.08, 9, roadMaterial);

// Side street on the left
addBox(-25, 0.02, -5, 9, 0.08, 45, roadMaterial);

// Side street on the right
addBox(25, 0.02, -45, 9, 0.08, 45, roadMaterial);

// Road leading towards the outskirts
addBox(0, 0.02, -75, 9, 0.08, 50, roadMaterial);
  
  // PAVEMENTS
const pavementMaterial = new THREE.MeshStandardMaterial({
  color: 0x55515a,
  roughness: 1
});

// Left pavement
addBox(-4.2, 0.12, -15, 1.4, 0.2, 100, pavementMaterial);

// Right pavement
addBox(4.2, 0.12, -15, 1.4, 0.2, 100, pavementMaterial);

  // ROAD MARKINGS
  for (let z = 5; z > -50; z -= 7) {
    addBox(0, 0.08, z, 0.12, 0.02, 3, 
      new THREE.MeshStandardMaterial({ color: 0xaaa18c })
    );
  }

  // TOWN SQUARE
const squareMaterial = new THREE.MeshStandardMaterial({
  color: 0x55504a,
  roughness: 1
});

addBox(0, 0.03, -25, 25, 0.1, 25, squareMaterial);

// Small central fountain
const fountainMaterial = new THREE.MeshStandardMaterial({
  color: 0x777875,
  roughness: 0.9
});

addBox(0, 0.35, -25, 3, 0.7, 3, fountainMaterial);
addBox(0, 0.85, -25, 2.2, 0.3, 2.2, fountainMaterial);

  // OLD TOWN DINER

const dinerWall = new THREE.MeshStandardMaterial({
  color: 0x79675a,
  map: wallTexture,
  roughness: 1
});

const dinerRoof = new THREE.MeshStandardMaterial({
  color: 0x29252a,
  roughness: 1
});

const dinerGlass = new THREE.MeshStandardMaterial({
  color: 0x8b5940,
  emissive: 0x69391d,
  emissiveIntensity: 0.7
});

// Main building
addBox(-14, 2.5, -20, 13, 5, 9, dinerWall);

// Roof
addBox(-14, 5.2, -20, 13.8, 0.35, 9.8, dinerRoof);

// Front entrance
addBox(-14, 1.2, -15.38, 1.5, 2.4, 0.15, dinerRoof);

// Large front windows
addBox(-17.5, 2.7, -15.38, 3.5, 2.2, 0.12, dinerGlass);
addBox(-10.5, 2.7, -15.38, 3.5, 2.2, 0.12, dinerGlass);

// Diner sign
const signMaterial = new THREE.MeshStandardMaterial({
  color: 0x9c2929,
  emissive: 0x661111,
  emissiveIntensity: 0.8
});

addBox(-14, 5.8, -15.2, 6, 0.9, 0.25, signMaterial);

// Awning
const awningMaterial = new THREE.MeshStandardMaterial({
  color: 0xb8a18a,
  roughness: 1
});

addBox(-14, 4.2, -15.8, 10, 0.25, 1.1, awningMaterial);

// Side extension
addBox(-21, 1.7, -20, 1, 3.4, 8, dinerWall);// OLD TOWN DINER

const dinerWall = new THREE.MeshStandardMaterial({
  color: 0x79675a,
  map: wallTexture,
  roughness: 1
});

const dinerRoof = new THREE.MeshStandardMaterial({
  color: 0x29252a,
  roughness: 1
});

const dinerGlass = new THREE.MeshStandardMaterial({
  color: 0x8b5940,
  emissive: 0x69391d,
  emissiveIntensity: 0.7
});

// Main building
addBox(-14, 2.5, -20, 13, 5, 9, dinerWall);

// Roof
addBox(-14, 5.2, -20, 13.8, 0.35, 9.8, dinerRoof);

// Front entrance
addBox(-14, 1.2, -15.38, 1.5, 2.4, 0.15, dinerRoof);

// Large front windows
addBox(-17.5, 2.7, -15.38, 3.5, 2.2, 0.12, dinerGlass);
addBox(-10.5, 2.7, -15.38, 3.5, 2.2, 0.12, dinerGlass);

// Diner sign
const signMaterial = new THREE.MeshStandardMaterial({
  color: 0x9c2929,
  emissive: 0x661111,
  emissiveIntensity: 0.8
});

addBox(-14, 5.8, -15.2, 6, 0.9, 0.25, signMaterial);

// Awning
const awningMaterial = new THREE.MeshStandardMaterial({
  color: 0xb8a18a,
  roughness: 1
});

addBox(-14, 4.2, -15.8, 10, 0.25, 1.1, awningMaterial);

// Side extension
addBox(-21, 1.7, -20, 1, 3.4, 8, dinerWall);
  
  // STREETLIGHTS
  function addStreetlight(x, z) {
    const poleMaterial = new THREE.MeshStandardMaterial({
      color: 0x242432
    });

    const bulbMaterial = new THREE.MeshBasicMaterial({
      color: 0xe5bd83
    });

    addBox(x, 2.5, z, 0.12, 5, 0.12, poleMaterial);
    addBox(x + 0.45, 5, z, 1, 0.12, 0.12, poleMaterial);
    addBox(x + 0.9, 4.85, z, 0.25, 0.3, 0.25, bulbMaterial);

    const light = new THREE.PointLight(0xd5a66c, 18, 12);
    light.position.set(x + 0.9, 4.7, z);
    scene.add(light);
  }

  for (let z = 2; z > -45; z -= 18) {
    addStreetlight(-4.5, z);
    addStreetlight(4.5, z - 8);
  }

  // ANIMATION
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const move = movementSpeed * delta * 60;
  const turn = turnSpeed * delta * 60;

  if (keys["arrowleft"]) playerRotation += turn;
  if (keys["arrowright"]) playerRotation -= turn;

  camera.rotation.order = "YXZ";
  camera.rotation.y = playerRotation;
  camera.rotation.x = playerPitch;

  const forwardX = -Math.sin(playerRotation);
  const forwardZ = -Math.cos(playerRotation);

  const rightX = Math.cos(playerRotation);
  const rightZ = -Math.sin(playerRotation);

  if (keys["w"]) {
    camera.position.x += forwardX * move;
    camera.position.z += forwardZ * move;
  }

  if (keys["s"]) {
    camera.position.x -= forwardX * move;
    camera.position.z -= forwardZ * move;
  }

  if (keys["a"]) {
    camera.position.x -= rightX * move;
    camera.position.z -= rightZ * move;
  }

  if (keys["d"]) {
    camera.position.x += rightX * move;
    camera.position.z += rightZ * move;
  }

  renderer.render(scene, camera);
}

  animate();

  // RESIZE
  window.onresize = function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
}

showTitle();
