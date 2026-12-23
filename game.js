
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/webxr/VRButton.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

// OCEAN ORANGITANS
const GAME_VERSION = '0.0.0.4';

const status = document.getElementById('status');
status.textContent = 'OCEAN ORANGITANS | TEST ' + GAME_VERSION;

window.addEventListener('error', e => {
  status.textContent = 'GAME ERROR: ' + e.message;
  console.error(e);
});

window.addEventListener('unhandledrejection', e => {
  status.textContent = 'LOAD ERROR: ' + e.reason;
  console.error(e.reason);
});

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x79d9ed);
scene.fog = new THREE.Fog(0x79d9ed, 45, 180);

// PLAYER
const playerRoot = new THREE.Group();
playerRoot.position.set(0, 1.35, 5);
scene.add(playerRoot);

// CAMERA
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
camera.position.set(0, 1.65, 0);
playerRoot.add(camera);

// RENDERER
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.xr.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xffffff, 0x447755, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 50, 20);
scene.add(sun);

// MATERIALS
const grassMat = new THREE.MeshStandardMaterial({ color: 0x38a84b });
const sandMat = new THREE.MeshStandardMaterial({ color: 0xe8d28b });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x99602d });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x147c42 });
const waterMat = new THREE.MeshStandardMaterial({
  color: 0x159bd0,
  roughness: 0.3
});

// OCEAN
const ocean = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  waterMat
);
ocean.rotation.x = -Math.PI / 2;
ocean.position.y = -3;
scene.add(ocean);

// ISLAND
const island = new THREE.Mesh(
  new THREE.CylinderGeometry(24, 28, 5, 48),
  sandMat
);
island.position.set(0, -2.5, -25);
scene.add(island);

const grass = new THREE.Mesh(
  new THREE.CylinderGeometry(22, 25, 1, 48),
  grassMat
);
grass.position.set(0, 0.5, -25);
scene.add(grass);

// GIANT SIGN
const giantBlock = new THREE.Mesh(
  new THREE.BoxGeometry(12, 8, 3),
  new THREE.MeshStandardMaterial({ color: 0xff3300 })
);
giantBlock.position.set(0, 5, -15);
scene.add(giantBlock);

// VERSION SIGN
const signCanvas = document.createElement('canvas');
signCanvas.width = 1024;
signCanvas.height = 512;

const ctx = signCanvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, 1024, 512);
ctx.fillStyle = '#ff0000';
ctx.font = 'bold 115px Arial';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('TEST 0.0.0.4', 512, 256);

const signTexture = new THREE.CanvasTexture(signCanvas);
signTexture.colorSpace = THREE.SRGBColorSpace;

const sign = new THREE.Mesh(
  new THREE.PlaneGeometry(11, 5.5),
  new THREE.MeshBasicMaterial({ map: signTexture })
);
sign.position.set(0, 5, -13.4);
scene.add(sign);

// PLATFORMS
const platforms = [];

function makePlatform(x, y, z, width, depth, color = 0x45b85b) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.7, depth),
    new THREE.MeshStandardMaterial({ color })
  );

  mesh.position.set(x, y, z);
  scene.add(mesh);

  platforms.push({
    x,
    top: y + 0.35,
    z,
    width,
    depth
  });

  return mesh;
}

// START
makePlatform(0, 1, 5, 14, 14, 0x39a94d);

// COURSE
const course = [
  [0, 2.5, -5, 7, 7],
  [5, 4, -12, 5, 5],
  [10, 6, -18, 5, 5],
  [5, 8, -25, 5, 5],
  [-2, 10, -30, 5, 5],
  [-9, 12, -36, 5, 5],
  [-5, 14, -43, 5, 5],
  [3, 16, -48, 5, 5],
  [10, 18, -55, 5, 5],
  [15, 20, -62, 5, 5],
  [8, 22, -69, 5, 5],
  [0, 24, -75, 5, 5],
  [-8, 26, -82, 5, 5],
  [-13, 28, -89, 5, 5],
  [-5, 30, -96, 5, 5],
  [3, 32, -103, 5, 5],
  [11, 34, -110, 5, 5],
  [6, 36, -117, 5, 5],
  [-2, 38, -124, 5, 5],
  [-9, 40, -131, 5, 5]
];

course.forEach((p, i) => {
  makePlatform(
    p[0], p[1], p[2], p[3], p[4],
    i % 3 === 0 ? 0xe9a33b : 0x45b85b
  );
});

// CHECKPOINTS
const checkpoints = [
  { x: 5, z: -12 },
  { x: -2, z: -30 },
  { x: 10, z: -55 },
  { x: -8, z: -82 },
  { x: -2, z: -124 }
];

checkpoints.forEach(p => {
  const platform = platforms.find(item =>
    item.x === p.x && item.z === p.z
  );

  const top = platform ? platform.top : 1.35;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 3, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  pole.position.set(p.x, top + 1.5, p.z);
  scene.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.8, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xffdd22 })
  );
  flag.position.set(p.x + 0.7, top + 3, p.z);
  scene.add(flag);
});

// PALM TREES
function makeTree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.25 * scale,
      0.4 * scale,
      5 * scale,
      8
    ),
    woodMat
  );
  trunk.position.set(x, 2.5 * scale, z);
  scene.add(trunk);

  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.7 * scale, 4 * scale, 5),
      leafMat
    );
    leaf.position.set(
      x + Math.sin(i * Math.PI / 3) * 1.5 * scale,
      5 * scale,
      z + Math.cos(i * Math.PI / 3) * 1.5 * scale
    );
    leaf.rotation.z = Math.sin(i * Math.PI / 3) * 0.8;
    leaf.rotation.x = Math.cos(i * Math.PI / 3) * 0.8;
    scene.add(leaf);
  }
}

for (let i = 0; i < 16; i++) {
  const angle = i / 16 * Math.PI * 2;
  makeTree(
    Math.cos(angle) * 17,
    -25 + Math.sin(angle) * 17,
    0.8 + Math.random() * 0.5
  );
}

// PLAYER MODEL
let playerModel = null;

const boneNames = [
  'Root', 'Spine', 'Chest', 'Neck', 'Head',
  'LeftShoulder', 'LeftUpperArm', 'LeftForearm',
  'LeftHand', 'LeftIndex', 'LeftMiddle', 'LeftRing',
  'LeftThumb', 'RightShoulder', 'RightUpperArm',
  'RightForearm', 'RightHand', 'RightIndex',
  'RightMiddle', 'RightRing', 'RightThumb'
];

const bones = {};

const modelStatus = document.createElement('div');
modelStatus.style.cssText =
  'position:fixed;top:65px;left:12px;color:white;font:bold 13px Arial;text-shadow:2px 2px 4px black;z-index:5;pointer-events:none';
modelStatus.textContent = 'Monkey: Loading...';
document.body.appendChild(modelStatus);

const loader = new GLTFLoader();

loader.load(
  './Monke_rigged.glb?v=' + GAME_VERSION,
  gltf => {
    playerModel = gltf.scene;

    // Find the model's original size.
    playerModel.scale.setScalar(1);
    playerModel.position.set(0, 0, 0);
    playerModel.updateMatrixWorld(true);

    const originalBounds = new THREE.Box3().setFromObject(playerModel);
    const originalSize = new THREE.Vector3();
    originalBounds.getSize(originalSize);

    if (originalSize.y <= 0 || !Number.isFinite(originalSize.y)) {
      modelStatus.textContent = 'Monkey error: model has no height.';
      return;
    }

    // Automatically size the monkey to about 1.8 metres tall.
    const targetHeight = 1.8;
    const scale = targetHeight / originalSize.y;
    playerModel.scale.setScalar(scale);
    playerModel.updateMatrixWorld(true);

    // Put the bottom of the model at the player's feet.
    const scaledBounds = new THREE.Box3().setFromObject(playerModel);
    playerModel.position.y -= scaledBounds.min.y;
    playerModel.updateMatrixWorld(true);

    // Collect the named bones.
    playerModel.traverse(object => {
      if (object.isBone && boneNames.includes(object.name)) {
        bones[object.name] = object;
      }
    });

    playerRoot.add(playerModel);

    const missing = boneNames.filter(name => !bones[name]);

    modelStatus.textContent = missing.length
      ? 'Monkey loaded! Missing bones: ' + missing.length
      : 'Monkey loaded! All 21 bones found.';

    console.log('Monkey model loaded:', gltf);
    console.log('Model size before scaling:', originalSize);
    console.log('Missing bones:', missing);
  },
  progress => {
    if (progress.total > 0) {
      const percent = Math.round(progress.loaded / progress.total * 100);
      modelStatus.textContent = 'Monkey loading: ' + percent + '%';
    }
  },
  error => {
    console.error('Monkey model loading failed:', error);
    modelStatus.textContent =
      'Monkey failed to load. Check exact GLB filename and location.';
  }
);

// GAME STATE
let velocityY = 0;
let grounded = false;
let yaw = 0;
let pitch = 0;
let checkpointNumber = 0;

const checkpoint = {
  x: 0,
  y: 1.35,
  z: 5
};

// MOBILE CONTROLS
const controls = document.createElement('div');

controls.innerHTML = `
<style>
#joystick {
  position:fixed;
  bottom:25px;
  left:20px;
  width:120px;
  height:120px;
  border-radius:50%;
  background:#ffffff55;
  border:3px solid white;
  z-index:20;
  touch-action:none;
}
#stick {
  position:absolute;
  width:48px;
  height:48px;
  left:33px;
  top:33px;
  border-radius:50%;
  background:#ffffffcc;
}
#jump {
  position:fixed;
  right:25px;
  bottom:40px;
  width:85px;
  height:85px;
  border-radius:50%;
  background:#65df75;
  border:3px solid white;
  font-size:18px;
  font-weight:bold;
  z-index:20;
  touch-action:none;
}
#gameInfo {
  position:fixed;
  top:12px;
  right:12px;
  color:white;
  font:bold 14px Arial;
  text-align:right;
  text-shadow:2px 2px 4px black;
  z-index:5;
  pointer-events:none;
}
</style>
<div id="gameInfo">
TEST ${GAME_VERSION}<br>
Checkpoint: 0/5
</div>
<div id="joystick"><div id="stick"></div></div>
<button id="jump">JUMP</button>
`;

document.body.appendChild(controls);

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const jumpButton = document.getElementById('jump');
const gameInfo = document.getElementById('gameInfo');

let moveX = 0;
let moveZ = 0;
let joyPointer = null;
let lookPointer = null;
let lastLookX = 0;
let lastLookY = 0;

// JOYSTICK
joystick.addEventListener('pointerdown', e => {
  joyPointer = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener('pointermove', e => {
  if (e.pointerId !== joyPointer) return;

  const rect = joystick.getBoundingClientRect();
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);
  const length = Math.min(42, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);

  const sx = Math.cos(angle) * length;
  const sy = Math.sin(angle) * length;

  stick.style.transform = `translate(${sx}px, ${sy}px)`;
  moveX = sx / 42;
  moveZ = sy / 42;
});

function stopJoystick(e) {
  if (e.pointerId !== joyPointer) return;
  joyPointer = null;
  moveX = 0;
  moveZ = 0;
  stick.style.transform = 'translate(0,0)';
}

joystick.addEventListener('pointerup', stopJoystick);
joystick.addEventListener('pointercancel', stopJoystick);

// JUMP
function jump() {
  if (!grounded || renderer.xr.isPresenting) return;
  velocityY = 12.5;
  grounded = false;
}

jumpButton.addEventListener('pointerdown', e => {
  e.preventDefault();
  jump();
});

// LOOK
renderer.domElement.style.touchAction = 'none';

renderer.domElement.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  lookPointer = e.pointerId;
  lastLookX = e.clientX;
  lastLookY = e.clientY;
});

renderer.domElement.addEventListener('pointermove', e => {
  if (e.pointerId !== lookPointer) return;

  yaw -= (e.clientX - lastLookX) * 0.005;
  pitch -= (e.clientY - lastLookY) * 0.005;
  pitch = Math.max(-1.35, Math.min(1.35, pitch));

  lastLookX = e.clientX;
  lastLookY = e.clientY;
});

function stopLook(e) {
  if (e.pointerId === lookPointer) lookPointer = null;
}

renderer.domElement.addEventListener('pointerup', stopLook);
renderer.domElement.addEventListener('pointercancel', stopLook);

// KEYBOARD
const keys = {};

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') jump();
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

// VR CONTROLLERS
const controllers = [
  renderer.xr.getController(0),
  renderer.xr.getController(1)
];

controllers.forEach(controller => scene.add(controller));

const previousHands = [
  new THREE.Vector3(),
  new THREE.Vector3()
];

const handWorld = new THREE.Vector3();
const handPush = new THREE.Vector3();
const handWasTouching = [false, false];

function handTouchesPlatform(position, platform) {
  return (
    Math.abs(position.x - platform.x) < platform.width / 2 + 0.3 &&
    Math.abs(position.z - platform.z) < platform.depth / 2 + 0.3 &&
    position.y >= platform.top - 0.35 &&
    position.y <= platform.top + 0.45
  );
}

renderer.xr.addEventListener('sessionstart', () => {
  handWasTouching[0] = false;
  handWasTouching[1] = false;
});

function updateVRLocomotion() {
  if (!renderer.xr.isPresenting) return;

  for (let i = 0; i < controllers.length; i++) {
    const controller = controllers[i];
    controller.getWorldPosition(handWorld);

    let touching = false;

    for (const platform of platforms) {
      if (handTouchesPlatform(handWorld, platform)) {
        touching = true;
        break;
      }
    }

    if (touching && handWasTouching[i]) {
      handPush.subVectors(previousHands[i], handWorld);

      if (handPush.length() > 0.25) {
        handPush.setLength(0.25);
      }

      playerRoot.position.addScaledVector(handPush, 1.5);
    }

    previousHands[i].copy(handWorld);
    handWasTouching[i] = touching;
  }

  const cameraWorld = new THREE.Vector3();
  camera.getWorldPosition(cameraWorld);

  if (cameraWorld.y < -12) {
    playerRoot.position.set(checkpoint.x, checkpoint.y, checkpoint.z);
  }
}

// VR BUTTON
if ('xr' in navigator) {
  const vrButton = VRButton.createButton(renderer);
  document.body.appendChild(vrButton);
}

// SWEPT PLATFORM COLLISION
// Checks the whole movement path, not just the final position.
function segmentHitsRectangle(x0, z0, x1, z1, minX, maxX, minZ, maxZ) {
  let tMin = 0;
  let tMax = 1;

  const dx = x1 - x0;
  const dz = z1 - z0;

  function clip(start, delta, min, max) {
    if (Math.abs(delta) < 0.000001) {
      return start >= min && start <= max;
    }

    let a = (min - start) / delta;
    let b = (max - start) / delta;

    if (a > b) {
      const temp = a;
      a = b;
      b = temp;
    }

    tMin = Math.max(tMin, a);
    tMax = Math.min(tMax, b);

    return tMin <= tMax;
  }

  return (
    clip(x0, dx, minX, maxX) &&
    clip(z0, dz, minZ, maxZ)
  );
}

// PHYSICS
const clock = new THREE.Clock();
const PLAYER_RADIUS = 0.35;
const GRAVITY = 22;
const MOVE_SPEED = 8;

function updatePlayer(delta) {
  if (renderer.xr.isPresenting) {
    updateVRLocomotion();
    return;
  }

  const oldX = playerRoot.position.x;
  const oldZ = playerRoot.position.z;
  const oldY = playerRoot.position.y;

  const forward = new THREE.Vector3(
    -Math.sin(yaw), 0, -Math.cos(yaw)
  );

  const right = new THREE.Vector3(
    Math.cos(yaw), 0, -Math.sin(yaw)
  );

  let inputX = moveX;
  let inputZ = moveZ;

  if (keys.KeyA) inputX -= 1;
  if (keys.KeyD) inputX += 1;
  if (keys.KeyW) inputZ -= 1;
  if (keys.KeyS) inputZ += 1;

  const movement = new THREE.Vector3();
  movement.addScaledVector(right, inputX);
  movement.addScaledVector(forward, -inputZ);

  if (movement.length() > 1) movement.normalize();

  playerRoot.position.addScaledVector(movement, MOVE_SPEED * delta);

  const newX = playerRoot.position.x;
  const newZ = playerRoot.position.z;

  velocityY -= GRAVITY * delta;
  playerRoot.position.y += velocityY * delta;

  const newY = playerRoot.position.y;
  grounded = false;

  // PLATFORM LANDING
  if (velocityY <= 0) {
    for (const p of platforms) {
      const crossedTop =
        oldY >= p.top - 0.03 &&
        newY <= p.top;

      if (!crossedTop) continue;

      const touchedPlatform = segmentHitsRectangle(
        oldX,
        oldZ,
        newX,
        newZ,
        p.x - p.width / 2 - PLAYER_RADIUS,
        p.x + p.width / 2 + PLAYER_RADIUS,
        p.z - p.depth / 2 - PLAYER_RADIUS,
        p.z + p.depth / 2 + PLAYER_RADIUS
      );

      if (touchedPlatform) {
        playerRoot.position.y = p.top;
        velocityY = 0;
        grounded = true;
        break;
      }
    }
  }

  // CHECKPOINTS
  checkpoints.forEach((p, i) => {
    const platform = platforms.find(item =>
      item.x === p.x && item.z === p.z
    );

    if (!platform) return;

    if (
      Math.abs(playerRoot.position.x - p.x) < 2.5 &&
      Math.abs(playerRoot.position.z - p.z) < 2.5 &&
      Math.abs(playerRoot.position.y - platform.top) < 0.5 &&
      i + 1 > checkpointNumber
    ) {
      checkpointNumber = i + 1;

      checkpoint.x = p.x;
      checkpoint.y = platform.top;
      checkpoint.z = p.z;

      gameInfo.innerHTML =
        `TEST ${GAME_VERSION}<br>Checkpoint: ${checkpointNumber}/5`;
    }
  });

  // FALL RESET
  if (playerRoot.position.y < -12) {
    playerRoot.position.set(
      checkpoint.x,
      checkpoint.y,
      checkpoint.z
    );

    velocityY = 0;
    grounded = true;
  }

  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

// START GAME
status.textContent = 'OCEAN ORANGITANS | TEST ' + GAME_VERSION;

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05);
  updatePlayer(delta);
  renderer.render(scene, camera);
});

// RESIZE
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

console.log('Ocean Orangitans Test ' + GAME_VERSION + ' started!');
