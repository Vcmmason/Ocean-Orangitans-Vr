
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/webxr/VRButton.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

// =====================================================
// OCEAN ORANGITANS | TEST 0.0.0.5
// 20 FLOORS | 240 PLATFORMS | 20 CHECKPOINTS
// =====================================================

const VERSION = '0.0.0.5';
const FLOOR_COUNT = 20;
const PLATFORMS_PER_FLOOR = 12;
const TOTAL_PLATFORMS = FLOOR_COUNT * PLATFORMS_PER_FLOOR;

const TOWER_RADIUS = 7.5;
const PLATFORM_WIDTH = 4.0;
const PLATFORM_DEPTH = 3.7;
const PLATFORM_RISE = 0.34;
const PLATFORM_THICKNESS = 0.55;
const PLAYER_RADIUS = 0.38;

const GRAVITY = 22;
const JUMP_POWER = 14.5;
const MOVE_SPEED = 8;

const status = document.getElementById('status');

if (status) {
  status.textContent = 'OCEAN ORANGITANS | TEST ' + VERSION;
}

// =====================================================
// FLOOR THEMES
// =====================================================

const themes = [
  { name: 'TROPICAL JUNGLE', color: 0x36a94f, accent: 0x176b36, sky: 0x73d8d9 },
  { name: 'ANCIENT RUINS', color: 0xb18a58, accent: 0x70502e, sky: 0xd9b98a },
  { name: 'WATERFALL', color: 0x24b9cf, accent: 0x087aaf, sky: 0x87d9ed },
  { name: 'DESERT', color: 0xe5b64f, accent: 0xa66c2d, sky: 0xf5d18b },
  { name: 'CANDY LAND', color: 0xf078bd, accent: 0x9b4bd1, sky: 0xf4bce0 },
  { name: 'FROZEN PEAK', color: 0x9ceafa, accent: 0x4d8fce, sky: 0xb9e9ff },
  { name: 'SNOWSTORM', color: 0xe6f3ff, accent: 0x7295bd, sky: 0x849fba },
  { name: 'VOLCANO', color: 0xff6533, accent: 0x8e241c, sky: 0x5d2826 },
  { name: 'INFERNO', color: 0xb92d22, accent: 0xffa322, sky: 0x3a1515 },
  { name: 'NEON CITY', color: 0x28e5d0, accent: 0x9d40ff, sky: 0x151b48 },
  { name: 'CYBER WORLD', color: 0x4b55d9, accent: 0x24d9ff, sky: 0x10153c },
  { name: 'SKY KINGDOM', color: 0x87c9ff, accent: 0xffffff, sky: 0x82c8f5 },
  { name: 'STORM CLOUDS', color: 0x6e7a9e, accent: 0xc5d8ff, sky: 0x454f70 },
  { name: 'CRYSTAL CAVE', color: 0x9b70e8, accent: 0x42e4f5, sky: 0x28204f },
  { name: 'HAUNTED TOWER', color: 0x59436f, accent: 0xa4d34c, sky: 0x20172e },
  { name: 'MACHINE ROOM', color: 0x777d85, accent: 0xffb52e, sky: 0x252a31 },
  { name: 'SPACE', color: 0x32366f, accent: 0x7c67ff, sky: 0x090b26 },
  { name: 'CHAOS', color: 0xff4e85, accent: 0xffd34e, sky: 0x40204f },
  { name: 'FINAL CLIMB', color: 0xd94c3e, accent: 0xffd34e, sky: 0x5b201d },
  { name: 'THE SUMMIT', color: 0xffdf70, accent: 0xffffff, sky: 0x6bb9e8 }
];

// =====================================================
// SCENE
// =====================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(themes[0].sky);
scene.fog = new THREE.Fog(0x83d8e8, 65, 180);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  350
);

const playerRoot = new THREE.Group();
scene.add(playerRoot);

camera.position.set(0, 1.65, 0);
playerRoot.add(camera);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.xr.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x526078, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(25, 60, 20);
scene.add(sunlight);

// =====================================================
// MATERIALS
// =====================================================

const waterMaterial = new THREE.MeshStandardMaterial({
  color: 0x159bd0,
  roughness: 0.3
});

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  waterMaterial
);

water.rotation.x = -Math.PI / 2;
water.position.y = -4;
scene.add(water);

const island = new THREE.Mesh(
  new THREE.CylinderGeometry(24, 28, 5, 48),
  new THREE.MeshStandardMaterial({ color: 0xe8d28b })
);

island.position.y = -2.5;
scene.add(island);

const spikeMaterial = new THREE.MeshStandardMaterial({
  color: 0xff2929,
  emissive: 0x770000
});

const checkpointMaterial = new THREE.MeshStandardMaterial({
  color: 0xffdf22,
  emissive: 0x806000
});

// =====================================================
// HELPERS
// =====================================================

const platforms = [];
const hazards = [];
const checkpoints = [];
const animatedObjects = [];

function makeBox(width, height, depth, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color })
  );

  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

function makeLabel(text, color, size = 54) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    })
  );

  sprite.scale.set(8, 2, 1);
  return sprite;
}

function platformWorldToLocal(x, z, p) {
  const dx = x - p.x;
  const dz = z - p.z;

  const c = Math.cos(p.angle);
  const s = Math.sin(p.angle);

  return {
    x: dx * c - dz * s,
    z: dx * s + dz * c
  };
}

function segmentHitsRectangle(
  x0, z0, x1, z1,
  minX, maxX, minZ, maxZ
) {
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

// =====================================================
// START PLATFORM
// =====================================================

const startPlatform = makeBox(
  7, PLATFORM_THICKNESS, 7,
  0x38c56b,
  0, 1.35 - PLATFORM_THICKNESS / 2, 7.5
);

const startLabel = makeLabel('START', '#ffffff');
startLabel.position.set(0, 3.3, 7.5);
scene.add(startLabel);

// =====================================================
// MAIN SPIRAL COURSE
// =====================================================

for (let i = 0; i < TOTAL_PLATFORMS; i++) {
  const floor = Math.floor(i / PLATFORMS_PER_FLOOR);
  const step = i % PLATFORMS_PER_FLOOR;
  const theme = themes[floor];

  const angle = i * (Math.PI * 2 / PLATFORMS_PER_FLOOR) + i * 0.035;

  const x = Math.sin(angle) * TOWER_RADIUS;
  const z = Math.cos(angle) * TOWER_RADIUS;
  const top = 1.35 + (i + 1) * PLATFORM_RISE;

  const isCheckpoint = step === PLATFORMS_PER_FLOOR - 1;
  const isBounce = !isCheckpoint && i % 19 === 8;
  const isDisappearing = !isCheckpoint && i % 23 === 14;
  const isSpikePlatform = !isCheckpoint && !isBounce && i % 7 === 4;

  let color = theme.color;

  if (isCheckpoint) color = 0xffd52e;
  if (isBounce) color = 0x35f0a2;
  if (isDisappearing) color = 0xb8b8c9;

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(
      isCheckpoint ? 5.2 : PLATFORM_WIDTH,
      PLATFORM_THICKNESS,
      isCheckpoint ? 5.2 : PLATFORM_DEPTH
    ),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7
    })
  );

  mesh.position.set(x, top - PLATFORM_THICKNESS / 2, z);
  mesh.rotation.y = angle;
  scene.add(mesh);

  const platformData = {
    index: i,
    floor,
    step,
    x,
    z,
    angle,
    top,
    width: isCheckpoint ? 5.2 : PLATFORM_WIDTH,
    depth: isCheckpoint ? 5.2 : PLATFORM_DEPTH,
    checkpoint: isCheckpoint,
    bounce: isBounce,
    disappearing: isDisappearing,
    spike: isSpikePlatform,
    mesh,
    disappearTimer: 0,
    active: true,
    originalColor: color
  };

  platforms.push(platformData);

  // SPIKE CLUSTERS
  if (isSpikePlatform) {
    const group = new THREE.Group();

    for (let s = 0; s < 3; s++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.85, 5),
        spikeMaterial
      );

      spike.position.set((s - 1) * 0.9, 0.42, 0);
      group.add(spike);
    }

    group.position.set(x, top, z);
    group.rotation.y = angle;
    scene.add(group);

    hazards.push({
      x,
      z,
      angle,
      top,
      radius: 1.25,
      type: 'spikes'
    });
  }

  // CHECKPOINTS
  if (isCheckpoint) {
    const checkpointData = {
      x,
      z,
      y: top,
      floor: floor + 1,
      index: i
    };

    checkpoints.push(checkpointData);

    const beacon = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 3, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );

    pole.position.y = 1.5;
    beacon.add(pole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.8, 0.12),
      checkpointMaterial
    );

    flag.position.set(0.75, 2.45, 0);
    beacon.add(flag);

    beacon.position.set(x, top, z);
    scene.add(beacon);

    const floorLabel = makeLabel(
      'CHECKPOINT ' + (floor + 1),
      '#ffe34c',
      45
    );

    floorLabel.position.set(x, top + 4, z);
    scene.add(floorLabel);
  }

  // BOUNCE PAD
  if (isBounce) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.2, 16),
      new THREE.MeshStandardMaterial({
        color: 0x20ffb0,
        emissive: 0x08774c
      })
    );

    pad.position.set(x, top + 0.12, z);
    scene.add(pad);
  }
}

// =====================================================
// WALLS AROUND THE TOWER
// =====================================================

const totalHeight = 1.35 + TOTAL_PLATFORMS * PLATFORM_RISE;

for (let floor = 0; floor < FLOOR_COUNT; floor++) {
  const floorBase = 1.35 + floor * PLATFORMS_PER_FLOOR * PLATFORM_RISE;
  const theme = themes[floor];

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: theme.accent,
    roughness: 0.8,
    transparent: true,
    opacity: 0.82
  });

  // Outer circular wall.
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(
      10.8, 10.8, 4.6, 48, 1, true
    ),
    wallMaterial
  );

  outerWall.position.y = floorBase + 2.0;
  scene.add(outerWall);

  // Inner circular wall.
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(
      4.4, 4.4, 4.6, 48, 1, true
    ),
    wallMaterial
  );

  innerWall.position.y = floorBase + 2.0;
  scene.add(innerWall);

  // Decorative floor ring.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(7.5, 0.08, 8, 64),
    new THREE.MeshStandardMaterial({
      color: theme.accent,
      emissive: theme.accent,
      emissiveIntensity: 0.3
    })
  );

  ring.rotation.x = Math.PI / 2;
  ring.position.y = floorBase;
  scene.add(ring);

  // Theme name sign.
  const sign = makeLabel(
    theme.name,
    '#ffffff',
    44
  );

  sign.position.set(0, floorBase + 3.2, 0);
  scene.add(sign);
}

// =====================================================
// THEMED SCENERY
// =====================================================

const woodMaterial = new THREE.MeshStandardMaterial({
  color: 0x89552b
});

const leafMaterial = new THREE.MeshStandardMaterial({
  color: 0x168b48
});

function makeTree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.2 * scale,
      0.35 * scale,
      4 * scale,
      8
    ),
    woodMaterial
  );

  trunk.position.set(x, 2 * scale, z);
  scene.add(trunk);

  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.9 * scale, 3 * scale, 5),
      leafMaterial
    );

    const a = i * Math.PI * 2 / 5;
    leaf.position.set(
      x + Math.cos(a) * scale,
      4 * scale,
      z + Math.sin(a) * scale
    );

    leaf.rotation.z = Math.cos(a) * 0.5;
    leaf.rotation.x = Math.sin(a) * 0.5;
    scene.add(leaf);
  }
}

// Trees around the starting island.
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI * 2 / 12;
  makeTree(
    Math.sin(a) * 18,
    Math.cos(a) * 18,
    0.8 + (i % 3) * 0.12
  );
}

// Decorative crystals and pillars along the tower.
for (let floor = 0; floor < FLOOR_COUNT; floor++) {
  const theme = themes[floor];
  const y = 2.8 + floor * PLATFORMS_PER_FLOOR * PLATFORM_RISE;

  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2 + floor * 0.2;
    const x = Math.sin(a) * 3.1;
    const z = Math.cos(a) * 3.1;

    const decoration = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.8, 0),
      new THREE.MeshStandardMaterial({
        color: theme.accent,
        emissive: theme.accent,
        emissiveIntensity: 0.22
      })
    );

    decoration.position.set(x, y, z);
    decoration.rotation.set(0.3, a, 0.2);
    scene.add(decoration);
  }
}

// =====================================================
// SUMMIT
// =====================================================

const summitY = 1.35 + TOTAL_PLATFORMS * PLATFORM_RISE + 0.7;

const summit = new THREE.Mesh(
  new THREE.CylinderGeometry(5.5, 5.5, 1, 48),
  new THREE.MeshStandardMaterial({
    color: 0xffdf70,
    emissive: 0x624900
  })
);

summit.position.set(0, summitY, 0);
scene.add(summit);

const victoryLabel = makeLabel('YOU BEAT THE TOWER!', '#ffe34c', 48);
victoryLabel.position.set(0, summitY + 4, 0);
scene.add(victoryLabel);

// =====================================================
// GAME SIGN
// =====================================================

const signCanvas = document.createElement('canvas');
signCanvas.width = 1024;
signCanvas.height = 512;

const signCtx = signCanvas.getContext('2d');
signCtx.fillStyle = '#172b42';
signCtx.fillRect(0, 0, 1024, 512);

signCtx.textAlign = 'center';
signCtx.textBaseline = 'middle';
signCtx.fillStyle = '#ffffff';
signCtx.font = 'bold 90px Arial';
signCtx.fillText('OCEAN ORANGITANS', 512, 170);

signCtx.fillStyle = '#ffe34c';
signCtx.font = 'bold 110px Arial';
signCtx.fillText('TEST ' + VERSION, 512, 340);

const signTexture = new THREE.CanvasTexture(signCanvas);
signTexture.colorSpace = THREE.SRGBColorSpace;

const mainSign = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 6),
  new THREE.MeshBasicMaterial({ map: signTexture })
);

mainSign.position.set(0, 5, -13);
scene.add(mainSign);

// =====================================================
// PLAYER MODEL
// =====================================================

const boneNames = [
  'Root', 'Spine', 'Chest', 'Neck', 'Head',
  'LeftShoulder', 'LeftUpperArm', 'LeftForearm',
  'LeftHand', 'LeftIndex', 'LeftMiddle', 'LeftRing',
  'LeftThumb', 'RightShoulder', 'RightUpperArm',
  'RightForearm', 'RightHand', 'RightIndex',
  'RightMiddle', 'RightRing', 'RightThumb'
];

const bones = {};
let playerModel = null;

const modelStatus = document.createElement('div');

modelStatus.style.cssText =
  'position:fixed;top:65px;left:12px;color:white;font:bold 13px Arial;text-shadow:2px 2px 4px black;z-index:30;pointer-events:none';

modelStatus.textContent = 'Monkey: Loading...';
document.body.appendChild(modelStatus);

const loader = new GLTFLoader();

loader.load(
  './Monke_Rigged.glb?v=' + VERSION,

  gltf => {
    playerModel = gltf.scene;

    playerModel.scale.setScalar(1);
    playerModel.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(playerModel);
    const size = new THREE.Vector3();
    bounds.getSize(size);

    if (!Number.isFinite(size.y) || size.y <= 0) {
      modelStatus.textContent = 'Monkey model has an invalid size.';
      return;
    }

    const scale = 1.8 / size.y;
    playerModel.scale.setScalar(scale);
    playerModel.updateMatrixWorld(true);

    const scaledBounds = new THREE.Box3().setFromObject(playerModel);
    playerModel.position.y -= scaledBounds.min.y;
    playerModel.updateMatrixWorld(true);

    playerModel.traverse(object => {
      if (object.isBone && boneNames.includes(object.name)) {
        bones[object.name] = object;
      }
    });

    playerRoot.add(playerModel);

    const missing = boneNames.filter(name => !bones[name]);

    modelStatus.textContent = missing.length === 0
      ? 'Monkey loaded! All 21 bones found.'
      : 'Monkey loaded. Missing bones: ' + missing.length;

    console.log('Monkey loaded:', size);
    console.log('Missing bones:', missing);
  },

  progress => {
    if (progress.total > 0) {
      const percent = Math.round(
        progress.loaded / progress.total * 100
      );

      modelStatus.textContent = 'Monkey loading: ' + percent + '%';
    }
  },

  error => {
    console.error('Monkey model failed to load:', error);
    modelStatus.textContent =
      'Monkey failed. Check Monke_Rigged.glb filename and location.';
  }
);

// =====================================================
// PLAYER STATE
// =====================================================

let velocityY = 0;
let grounded = true;
let yaw = 0;
let pitch = 0;

let checkpointNumber = 0;
let deathCount = 0;
let won = false;

const startX = 0;
const startZ = 7.5;
const startY = 1.35;

playerRoot.position.set(startX, startY, startZ);

let checkpoint = {
  x: startX,
  y: startY,
  z: startZ
};

// =====================================================
// USER INTERFACE
// =====================================================

const ui = document.createElement('div');

ui.innerHTML = `
<style>
#oo-joystick {
  position:fixed;
  bottom:24px;
  left:20px;
  width:120px;
  height:120px;
  border-radius:50%;
  background:#ffffff55;
  border:3px solid white;
  z-index:20;
  touch-action:none;
}
#oo-stick {
  position:absolute;
  width:48px;
  height:48px;
  left:33px;
  top:33px;
  border-radius:50%;
  background:#ffffffdd;
}
#oo-jump {
  position:fixed;
  right:25px;
  bottom:40px;
  width:88px;
  height:88px;
  border-radius:50%;
  background:#65df75;
  border:3px solid white;
  font-size:18px;
  font-weight:bold;
  z-index:20;
  touch-action:none;
}
#oo-info {
  position:fixed;
  top:12px;
  right:12px;
  color:white;
  font:bold 14px Arial;
  text-align:right;
  text-shadow:2px 2px 4px black;
  z-index:30;
  pointer-events:none;
}
#oo-message {
  position:fixed;
  top:43%;
  left:50%;
  transform:translate(-50%,-50%);
  color:white;
  font:bold 27px Arial;
  text-align:center;
  text-shadow:2px 2px 5px black;
  z-index:30;
  pointer-events:none;
  width:90%;
}
</style>

<div id="oo-info">
TEST ${VERSION}<br>
Floor: 1/${FLOOR_COUNT}<br>
Checkpoint: 0/${FLOOR_COUNT}<br>
Deaths: 0
</div>

<div id="oo-message"></div>
<div id="oo-joystick"><div id="oo-stick"></div></div>
<button id="oo-jump">JUMP</button>
`;

document.body.appendChild(ui);

const joystick = document.getElementById('oo-joystick');
const stick = document.getElementById('oo-stick');
const jumpButton = document.getElementById('oo-jump');
const gameInfo = document.getElementById('oo-info');
const message = document.getElementById('oo-message');

let moveX = 0;
let moveY = 0;
let joyPointer = null;
let lookPointer = null;
let lastLookX = 0;
let lastLookY = 0;

function updateHUD() {
  const currentFloor = Math.min(
    FLOOR_COUNT,
    Math.floor(checkpointNumber) + 1
  );

  gameInfo.innerHTML =
    `TEST ${VERSION}<br>` +
    `Floor: ${currentFloor}/${FLOOR_COUNT}<br>` +
    `Checkpoint: ${checkpointNumber}/${FLOOR_COUNT}<br>` +
    `Deaths: ${deathCount}`;
}

function showMessage(text, duration = 1200) {
  message.textContent = text;

  if (duration > 0) {
    setTimeout(() => {
      if (message.textContent === text) {
        message.textContent = '';
      }
    }, duration);
  }
}

// =====================================================
// PHONE JOYSTICK
// =====================================================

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
  moveY = sy / 42;
});

function stopJoystick(e) {
  if (e.pointerId !== joyPointer) return;

  joyPointer = null;
  moveX = 0;
  moveY = 0;
  stick.style.transform = 'translate(0,0)';
}

joystick.addEventListener('pointerup', stopJoystick);
joystick.addEventListener('pointercancel', stopJoystick);

// =====================================================
// JUMP
// =====================================================

function jump() {
  if (!grounded || renderer.xr.isPresenting || won) return;

  velocityY = JUMP_POWER;
  grounded = false;
}

jumpButton.addEventListener('pointerdown', e => {
  e.preventDefault();
  jump();
});

// =====================================================
// PHONE LOOK
// =====================================================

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

  pitch = Math.max(-1.3, Math.min(1.3, pitch));

  lastLookX = e.clientX;
  lastLookY = e.clientY;
});

function stopLook(e) {
  if (e.pointerId === lookPointer) lookPointer = null;
}

renderer.domElement.addEventListener('pointerup', stopLook);
renderer.domElement.addEventListener('pointercancel', stopLook);

// =====================================================
// KEYBOARD
// =====================================================

const keys = {};

window.addEventListener('keydown', e => {
  keys[e.code] = true;

  if (e.code === 'Space') jump();
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

// =====================================================
// RESPAWN
// =====================================================

function respawn() {
  deathCount++;

  playerRoot.position.set(
    checkpoint.x,
    checkpoint.y,
    checkpoint.z
  );

  velocityY = 0;
  grounded = true;

  updateHUD();
  showMessage('RESPAWNED!');
}

// =====================================================
// CHECKPOINTS
// =====================================================

function checkCheckpoints() {
  for (const p of checkpoints) {
    if (p.floor <= checkpointNumber) continue;

    const dx = playerRoot.position.x - p.x;
    const dz = playerRoot.position.z - p.z;

    if (
      Math.abs(dx) < 2.5 &&
      Math.abs(dz) < 2.5 &&
      Math.abs(playerRoot.position.y - p.y) < 0.2 &&
      grounded
    ) {
      checkpointNumber = p.floor;

      checkpoint = {
        x: p.x,
        y: p.y,
        z: p.z
      };

      updateHUD();
      showMessage('CHECKPOINT ' + p.floor + ' ACTIVATED!');

      break;
    }
  }
}

// =====================================================
// HAZARDS
// =====================================================

function checkHazards() {
  for (const h of hazards) {
    const dx = playerRoot.position.x - h.x;
    const dz = playerRoot.position.z - h.z;

    if (
      Math.hypot(dx, dz) < h.radius &&
      Math.abs(playerRoot.position.y - h.top) < 1.6
    ) {
      respawn();
      return true;
    }
  }

  return false;
}

// =====================================================
// PLATFORM EFFECTS
// =====================================================

function checkPlatformEffects(platform) {
  if (!platform) return;

  if (platform.bounce) {
    velocityY = 17;
    grounded = false;
    showMessage('BOUNCE!');
  }

  if (platform.disappearing) {
    platform.disappearTimer = 0.8;
  }
}

function updatePlatformEffects(delta) {
  for (const p of platforms) {
    if (!p.disappearing) continue;

    if (p.disappearTimer > 0) {
      p.disappearTimer -= delta;

      if (p.disappearTimer <= 0) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }
}

// =====================================================
// COLLISION
// =====================================================

function findLandingPlatform(oldX, oldZ, oldY, newX, newZ, newY) {
  let best = null;

  for (const p of platforms) {
    if (!p.active) continue;

    if (oldY < p.top - 0.04 || newY > p.top) continue;

    const oldLocal = platformWorldToLocal(oldX, oldZ, p);
    const newLocal = platformWorldToLocal(newX, newZ, p);

    const hit = segmentHitsRectangle(
      oldLocal.x,
      oldLocal.z,
      newLocal.x,
      newLocal.z,
      -p.width / 2 - PLAYER_RADIUS,
      p.width / 2 + PLAYER_RADIUS,
      -p.depth / 2 - PLAYER_RADIUS,
      p.depth / 2 + PLAYER_RADIUS
    );

    if (hit && (!best || p.top > best.top)) {
      best = p;
    }
  }

  return best;
}

// =====================================================
// SUMMIT CHECK
// =====================================================

function checkVictory() {
  if (won) return;

  if (
    playerRoot.position.y >= summitY &&
    Math.hypot(playerRoot.position.x, playerRoot.position.z) < 5
  ) {
    won = true;
    showMessage('YOU BEAT THE TOWER!', 0);
  }
}

// =====================================================
// VR CONTROLLERS
// =====================================================

const controllers = [
  renderer.xr.getController(0),
  renderer.xr.getController(1)
];

controllers.forEach(controller => scene.add(controller));

const previousHands = [
  new THREE.Vector3(),
  new THREE.Vector3()
];

const currentHand = new THREE.Vector3();
const handPush = new THREE.Vector3();
const handTouching = [false, false];

renderer.xr.addEventListener('sessionstart', () => {
  handTouching[0] = false;
  handTouching[1] = false;

  joystick.style.display = 'none';
  jumpButton.style.display = 'none';
});

renderer.xr.addEventListener('sessionend', () => {
  joystick.style.display = 'block';
  jumpButton.style.display = 'block';

  handTouching[0] = false;
  handTouching[1] = false;
});

function updateVRLocomotion() {
  for (let i = 0; i < controllers.length; i++) {
    const controller = controllers[i];
    controller.getWorldPosition(currentHand);

    let touching = false;

    for (const p of platforms) {
      if (!p.active) continue;

      const local = platformWorldToLocal(
        currentHand.x,
        currentHand.z,
        p
      );

      if (
        Math.abs(local.x) < p.width / 2 &&
        Math.abs(local.z) < p.depth / 2 &&
        Math.abs(currentHand.y - p.top) < 0.4
      ) {
        touching = true;
        break;
      }
    }

    if (touching && handTouching[i]) {
      handPush.subVectors(previousHands[i], currentHand);

      if (handPush.length() > 0.25) {
        handPush.setLength(0.25);
      }

      playerRoot.position.addScaledVector(handPush, 1.5);
    }

    previousHands[i].copy(currentHand);
    handTouching[i] = touching;
  }

  const cameraWorld = new THREE.Vector3();
  camera.getWorldPosition(cameraWorld);

  if (cameraWorld.y < -12) {
    respawn();
  }
}

if ('xr' in navigator) {
  document.body.appendChild(VRButton.createButton(renderer));
}

// =====================================================
// MAIN PLAYER UPDATE
// =====================================================

function updatePlayer(delta) {
  if (renderer.xr.isPresenting) {
    updateVRLocomotion();

    if (playerRoot.position.y < -12) respawn();
    checkHazards();
    return;
  }

  if (won) return;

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
  let inputY = moveY;

  if (keys.KeyA || keys.ArrowLeft) inputX -= 1;
  if (keys.KeyD || keys.ArrowRight) inputX += 1;
  if (keys.KeyW || keys.ArrowUp) inputY -= 1;
  if (keys.KeyS || keys.ArrowDown) inputY += 1;

  const movement = new THREE.Vector3();

  movement.addScaledVector(right, inputX);
  movement.addScaledVector(forward, -inputY);

  if (movement.length() > 1) movement.normalize();

  playerRoot.position.addScaledVector(
    movement,
    MOVE_SPEED * delta
  );

  // Keep the player within the outer tower boundary.
  const distance = Math.hypot(
    playerRoot.position.x,
    playerRoot.position.z
  );

  if (distance > 10.15) {
    const scale = 10.15 / distance;
    playerRoot.position.x *= scale;
    playerRoot.position.z *= scale;
  }

  velocityY -= GRAVITY * delta;
  playerRoot.position.y += velocityY * delta;

  const newX = playerRoot.position.x;
  const newZ = playerRoot.position.z;
  const newY = playerRoot.position.y;

  grounded = false;

  if (velocityY <= 0) {
    const landing = findLandingPlatform(
      oldX, oldZ, oldY,
      newX, newZ, newY
    );

    if (landing) {
      playerRoot.position.y = landing.top;
      velocityY = 0;
      grounded = true;

      checkPlatformEffects(landing);
    }
  }

  updatePlatformEffects(delta);

  if (checkHazards()) return;

  checkCheckpoints();
  checkVictory();

  if (playerRoot.position.y < -12) {
    respawn();
    return;
  }

  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

// =====================================================
// START POSITION AND HUD
// =====================================================

checkpoint = {
  x: startX,
  y: startY,
  z: startZ
};

playerRoot.position.set(startX, startY, startZ);
updateHUD();

// =====================================================
// GAME LOOP
// =====================================================

const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05);

  updatePlayer(delta);
  renderer.render(scene, camera);
});

// =====================================================
// RESIZE
// =====================================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});

console.log(
  'OCEAN ORANGITANS TEST ' + VERSION + ' READY'
);
