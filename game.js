
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// OCEAN ORANGITANS
// TEST 0.0.0.6

const VERSION = '0.0.0.6';
const MULTIPLAYER_URL =
  'wss://ocean-orangitans-vr.wood-mason22.workers.dev/room';

const FLOOR_COUNT = 20;
const PLATFORMS_PER_FLOOR = 12;
const PLAYER_RADIUS = 0.38;
const GRAVITY = 22;
const JUMP_POWER = 14.5;
const MOVE_SPEED = 8;
const TOWER_RADIUS = 7.5;

const status = document.getElementById('status') || (() => {
  const el = document.createElement('div');
  el.id = 'status';
  document.body.appendChild(el);
  return el;
})();

status.style.cssText =
  'position:fixed;top:10px;left:10px;z-index:20;color:white;' +
  'background:#102b38;padding:9px 12px;border-radius:8px;' +
  'font:14px Arial;';

function setStatus(message) {
  status.textContent = `Ocean Orangitans ${VERSION} | ${message}`;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x79cde8);
scene.fog = new THREE.Fog(0x79cde8, 65, 180);

const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9f3ff, 0x426044, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
sunlight.position.set(30, 60, 20);
sunlight.castShadow = true;
scene.add(sunlight);

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x369b53 }),
  dirt: new THREE.MeshStandardMaterial({ color: 0x755039 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x777e89 }),
  water: new THREE.MeshStandardMaterial({
    color: 0x168bc2, roughness: 0.25, metalness: 0.15
  }),
  platform: new THREE.MeshStandardMaterial({ color: 0x40bd8a }),
  spike: new THREE.MeshStandardMaterial({ color: 0xe63838 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffcf42 }),
  white: new THREE.MeshStandardMaterial({ color: 0xffffff })
};

const rig = new THREE.Group();
scene.add(rig);

camera.position.set(0, 1.65, 0);
rig.add(camera);

const modelLoader = new GLTFLoader();
let monkey = null;
let monkeyBones = {};
let modelReady = false;

function findMonkeyBones(root) {
  const names = [
    'Root', 'Spine', 'Chest', 'Neck', 'Head',
    'LeftShoulder', 'LeftUpperArm', 'LeftForearm', 'LeftHand',
    'LeftIndex', 'LeftMiddle', 'LeftRing', 'LeftThumb',
    'RightShoulder', 'RightUpperArm', 'RightForearm', 'RightHand',
    'RightIndex', 'RightMiddle', 'RightRing', 'RightThumb'
  ];

  const found = {};
  root.traverse(object => {
    if (names.includes(object.name)) found[object.name] = object;
  });
  return found;
}

modelLoader.load(
  './Monke_Rigged.glb',
  gltf => {
    monkey = gltf.scene;
    monkey.scale.setScalar(1);
    monkey.position.set(0, -1.25, 0);
    monkey.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    rig.add(monkey);
    monkeyBones = findMonkeyBones(monkey);
    modelReady = true;
    setStatus('Monkey loaded!');
    console.log('Monkey loaded. Bones:', Object.keys(monkeyBones));
  },
  undefined,
  error => {
    console.error('Monkey model failed to load:', error);
    setStatus('Model failed to load. Check filename.');
  }
);

// WORLD

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  materials.water
);
water.rotation.x = -Math.PI / 2;
water.position.y = -4;
scene.add(water);

const island = new THREE.Mesh(
  new THREE.CylinderGeometry(17, 20, 3, 48),
  materials.grass
);
island.position.y = -1.5;
island.receiveShadow = true;
scene.add(island);

const islandTop = 0;

const startPlatform = new THREE.Mesh(
  new THREE.CylinderGeometry(3.5, 3.5, 0.6, 32),
  materials.gold
);
startPlatform.position.set(0, -0.3, 0);
startPlatform.receiveShadow = true;
startPlatform.castShadow = true;
scene.add(startPlatform);

const platforms = [];
const hazards = [];
const checkpoints = [];

const themes = [
  0x3cbf65, 0x268c45, 0x8d8874, 0x32a6c4,
  0xc9a05a, 0xff85c2, 0x9feaff, 0xeaf6ff,
  0xff641e, 0xd83218, 0x26e6dc, 0x754cff,
  0xc5eaff, 0x526dff, 0x9e70ff, 0x42345c,
  0x8c9aa5, 0x8d9aff, 0xff4b8a, 0xffd447
];

function makeMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7,
    metalness: 0.05
  });
}

function makeSpike(x, y, z, parent) {
  const spike = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.75, 5),
    materials.spike
  );
  spike.position.set(x, y + 0.35, z);
  spike.castShadow = true;
  parent.add(spike);
  return spike;
}

function createPlatform(index) {
  const floor = Math.floor(index / PLATFORMS_PER_FLOOR);
  const step = index % PLATFORMS_PER_FLOOR;
  const angle = index * 0.43;
  const radius = TOWER_RADIUS + Math.sin(index * 0.7) * 0.65;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const top = 0.5 + index * 0.34;
  const width = 4;
  const depth = 3.7;

  const material = makeMaterial(themes[floor]);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.55, depth),
    material
  );

  mesh.position.set(x, top - 0.275, z);
  mesh.rotation.y = -angle;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  const platform = {
    x, z, angle, top, width, depth, mesh,
    checkpoint: step === 0,
    bounce: floor === 5 && step % 4 === 0,
    disappearing: floor === 7 && step % 3 === 0,
    spike: floor === 8 && step % 3 === 1,
    active: true,
    timer: 0,
    respawnTimer: 0
  };

  if (platform.spike) {
    const group = new THREE.Group();
    group.position.set(x, top, z);
    group.rotation.y = -angle;
    scene.add(group);
    for (let i = -1; i <= 1; i++) {
      makeSpike(i * 0.8, 0, 0, group);
    }
    platform.spikeGroup = group;
  }

  if (platform.checkpoint) {
    const marker = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.09, 8, 24),
      materials.gold
    );
    marker.position.set(x, top + 0.35, z);
    marker.rotation.x = Math.PI / 2;
    scene.add(marker);
    checkpoints.push({
      x, z, y: top, floor, angle, width, depth
    });
  }

  platforms.push(platform);
}

// Tower scenery

const tower = new THREE.Mesh(
  new THREE.CylinderGeometry(2.2, 3.2, 90, 24, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0x426c7c,
    side: THREE.DoubleSide,
    wireframe: true
  })
);
tower.position.y = 35;
scene.add(tower);

for (let i = 0; i < FLOOR_COUNT * PLATFORMS_PER_FLOOR; i++) {
  createPlatform(i);
}

const summitY = 0.5 + platforms.length * 0.34 + 1.5;

const summit = new THREE.Mesh(
  new THREE.CylinderGeometry(5, 5, 1, 32),
  materials.gold
);
summit.position.set(0, summitY - 0.5, 0);
summit.castShadow = true;
scene.add(summit);

const summitSign = new THREE.Mesh(
  new THREE.BoxGeometry(3.5, 1.2, 0.25),
  materials.white
);
summitSign.position.set(0, summitY + 1.1, 0);
scene.add(summitSign);

// Simple scenery around the island

for (let i = 0; i < 28; i++) {
  const angle = i * Math.PI * 2 / 28;
  const radius = 12 + Math.random() * 5;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 2.4, 7),
    materials.dirt
  );
  trunk.position.set(
    Math.cos(angle) * radius,
    1.2,
    Math.sin(angle) * radius
  );
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 8, 8),
    materials.grass
  );
  leaves.position.set(trunk.position.x, 2.7, trunk.position.z);
  scene.add(leaves);
}

// CONTROLS

let velocityY = 0;
let grounded = true;
let jumpPressed = false;
let yaw = 0;
let pitch = 0;
let lastCheckpoint = new THREE.Vector3(0, 1.2, 0);
let currentCheckpoint = 0;
let won = false;

const keys = {};
window.addEventListener('keydown', event => {
  keys[event.code] = true;
  if (event.code === 'Space') jumpPressed = true;
});
window.addEventListener('keyup', event => {
  keys[event.code] = false;
});

const controls = document.createElement('div');
controls.style.cssText =
  'position:fixed;bottom:18px;left:15px;z-index:10;' +
  'display:flex;gap:12px;align-items:end;';

const joystick = document.createElement('div');
joystick.style.cssText =
  'width:110px;height:110px;border-radius:50%;' +
  'background:#ffffff55;border:2px solid white;touch-action:none;';

const knob = document.createElement('div');
knob.style.cssText =
  'width:42px;height:42px;border-radius:50%;' +
  'background:#ffffffcc;position:relative;left:32px;top:32px;';
joystick.appendChild(knob);

const jumpButton = document.createElement('button');
jumpButton.textContent = 'JUMP';
jumpButton.style.cssText =
  'width:82px;height:65px;border-radius:18px;' +
  'border:2px solid white;background:#ffcf42;color:#222;' +
  'font-weight:bold;font-size:15px;touch-action:none;';

controls.append(joystick, jumpButton);
document.body.appendChild(controls);

let joyX = 0;
let joyY = 0;
let joyActive = false;

joystick.addEventListener('pointerdown', event => {
  joyActive = true;
  joystick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});
joystick.addEventListener('pointermove', event => {
  if (joyActive) updateJoystick(event);
});
function updateJoystick(event) {
  const rect = joystick.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  const length = Math.max(1, Math.hypot(dx, dy));
  const scale = Math.min(1, 35 / length);
  joyX = dx / 35 * scale;
  joyY = dy / 35 * scale;
  knob.style.left = `${32 + joyX * 35}px`;
  knob.style.top = `${32 + joyY * 35}px`;
}
function stopJoystick() {
  joyActive = false;
  joyX = 0;
  joyY = 0;
  knob.style.left = '32px';
  knob.style.top = '32px';
}
joystick.addEventListener('pointerup', stopJoystick);
joystick.addEventListener('pointercancel', stopJoystick);

jumpButton.addEventListener('pointerdown', event => {
  event.preventDefault();
  jumpPressed = true;
});

// Swipe look on phones
let lookPointer = null;
let lastLookX = 0;
let lastLookY = 0;

renderer.domElement.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' &&
      event.clientX > window.innerWidth * 0.42) {
    lookPointer = event.pointerId;
    lastLookX = event.clientX;
    lastLookY = event.clientY;
  }
});

renderer.domElement.addEventListener('pointermove', event => {
  if (lookPointer !== event.pointerId) return;
  const dx = event.clientX - lastLookX;
  const dy = event.clientY - lastLookY;
  yaw -= dx * 0.004;
  pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.2, 1.2);
  lastLookX = event.clientX;
  lastLookY = event.clientY;
});

function stopLook(event) {
  if (lookPointer === event.pointerId) lookPointer = null;
}
renderer.domElement.addEventListener('pointerup', stopLook);
renderer.domElement.addEventListener('pointercancel', stopLook);

// VR CONTROLLER HAND TRACKING

const controller1 = renderer.xr.getController(0);
const controller2 = renderer.xr.getController(1);
rig.add(controller1);
rig.add(controller2);

const controllerPositions = [
  new THREE.Vector3(),
  new THREE.Vector3()
];

function updateHandBones() {
  if (!modelReady) return;

  const controllers = [controller1, controller2];
  const names = ['LeftHand', 'RightHand'];

  controllers.forEach((controller, index) => {
    const bone = monkeyBones[names[index]];
    if (!bone || !bone.parent) return;

    controller.getWorldPosition(controllerPositions[index]);
    const localPosition = monkey.worldToLocal(
      controllerPositions[index].clone()
    );

    const parentLocal = bone.parent.worldToLocal(
      controllerPositions[index].clone()
    );

    bone.position.lerp(parentLocal, 0.65);
  });
}

// COLLISIONS

function insidePlatform(x, z, platform) {
  const dx = x - platform.x;
  const dz = z - platform.z;
  const c = Math.cos(platform.angle);
  const s = Math.sin(platform.angle);
  const localX = dx * c - dz * s;
  const localZ = dx * s + dz * c;

  return Math.abs(localX) <= platform.width / 2 - PLAYER_RADIUS * 0.35 &&
         Math.abs(localZ) <= platform.depth / 2 - PLAYER_RADIUS * 0.35;
}

function respawn() {
  rig.position.copy(lastCheckpoint);
  velocityY = 0;
  grounded = true;
  setStatus(`Respawned at checkpoint ${currentCheckpoint + 1}`);
}

function updatePlatformTimers(delta) {
  for (const platform of platforms) {
    if (platform.disappearing && !platform.active) {
      platform.respawnTimer -= delta;
      if (platform.respawnTimer <= 0) {
        platform.active = true;
        platform.mesh.visible = true;
      }
    }
  }
}

function checkPlatformCollisions(previousY, delta) {
  const feet = rig.position.y;
  let landed = false;

  // Start platform
  const startDistance = Math.hypot(rig.position.x, rig.position.z);
  if (
    velocityY <= 0 &&
    previousY >= islandTop - 0.2 &&
    feet <= islandTop + 0.25 &&
    startDistance <= 3.15
  ) {
    rig.position.y = islandTop;
    velocityY = 0;
    grounded = true;
    landed = true;
  }

  for (const platform of platforms) {
    if (!platform.active) continue;
    if (!insidePlatform(rig.position.x, rig.position.z, platform)) continue;

    if (
      velocityY <= 0 &&
      previousY >= platform.top - 0.25 &&
      feet <= platform.top + 0.25
    ) {
      rig.position.y = platform.top;
      velocityY = 0;
      grounded = true;
      landed = true;

      if (platform.checkpoint) {
        const index = checkpoints.findIndex(c =>
          c.floor === Math.floor(platforms.indexOf(platform) /
            PLATFORMS_PER_FLOOR)
        );
        if (index >= 0 && index > currentCheckpoint) {
          currentCheckpoint = index;
          lastCheckpoint.set(
            platform.x,
            platform.top + 0.02,
            platform.z
          );
          setStatus(`Checkpoint ${index + 1} reached!`);
        }
      }

      if (platform.bounce) {
        velocityY = JUMP_POWER * 1.25;
        grounded = false;
      }

      if (platform.disappearing) {
        platform.active = false;
        platform.mesh.visible = false;
        platform.respawnTimer = 3.5;
      }

      if (platform.spike) {
        respawn();
        return true;
      }
    }
  }

  // Summit landing
  if (
    velocityY <= 0 &&
    previousY >= summitY - 0.3 &&
    feet <= summitY + 0.25 &&
    Math.hypot(rig.position.x, rig.position.z) <= 4.5
  ) {
    rig.position.y = summitY;
    velocityY = 0;
    grounded = true;
    landed = true;
    if (!won) {
      won = true;
      setStatus('YOU REACHED THE SUMMIT!');
    }
  }

  if (!landed && velocityY <= 0) grounded = false;
  return landed;
}

function updateMovement(delta) {
  const previousY = rig.position.y;

  let forward = 0;
  let side = 0;

  if (keys.KeyW || keys.ArrowUp) forward += 1;
  if (keys.KeyS || keys.ArrowDown) forward -= 1;
  if (keys.KeyD || keys.ArrowRight) side += 1;
  if (keys.KeyA || keys.ArrowLeft) side -= 1;

  forward += -joyY;
  side += joyX;

  const length = Math.hypot(forward, side);
  if (length > 1) {
    forward /= length;
    side /= length;
  }

  const direction = new THREE.Vector3(side, 0, -forward);
  direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

  rig.position.x += direction.x * MOVE_SPEED * delta;
  rig.position.z += direction.z * MOVE_SPEED * delta;

  if (jumpPressed && grounded) {
    velocityY = JUMP_POWER;
    grounded = false;
  }
  jumpPressed = false;

  velocityY -= GRAVITY * delta;
  rig.position.y += velocityY * delta;

  checkPlatformCollisions(previousY, delta);

  if (rig.position.y < -12) respawn();

  // Keep desktop camera facing the direction of travel.
  if (!renderer.xr.isPresenting) {
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }
}

// MULTIPLAYER

let socket = null;
let myPlayerId = null;
let multiplayerConnected = false;
let lastNetworkSend = 0;

const remotePlayers = new Map();

function makeRemotePlayer(id) {
  const remote = new THREE.Group();
  remote.userData.id = id;
  scene.add(remote);

  if (modelReady && monkey) {
    const avatar = cloneSkeleton(monkey);
    avatar.position.set(0, -1.25, 0);
    remote.add(avatar);
    remote.userData.avatar = avatar;
  } else {
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.4, 0.8, 4, 8),
      makeMaterial(0xffa34d)
    );
    body.position.y = 0.8;
    remote.add(body);
  }

  remotePlayers.set(id, remote);
  return remote;
}

function removeRemotePlayer(id) {
  const remote = remotePlayers.get(id);
  if (!remote) return;
  scene.remove(remote);
  remotePlayers.delete(id);
}

function handleNetworkMessage(message) {
  if (typeof message === 'string') {
    try {
      message = JSON.parse(message);
    } catch {
      return;
    }
  }

  if (message.type === 'welcome') {
    myPlayerId = message.id;
    multiplayerConnected = true;
    for (const id of message.players || []) {
      if (id !== myPlayerId) makeRemotePlayer(id);
    }
    setStatus('Connected to public lobby');
  }

  if (message.type === 'playerJoined') {
    if (message.id !== myPlayerId) makeRemotePlayer(message.id);
  }

  if (message.type === 'playerLeft') {
    removeRemotePlayer(message.id);
  }

  if (message.type === 'playerUpdate') {
    let data = message.data;
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch {
        return;
      }
    }

    if (!data || !data.position) return;
    if (message.id === myPlayerId) return;

    const remote = remotePlayers.get(message.id) ||
      makeRemotePlayer(message.id);

    remote.position.set(
      data.position.x,
      data.position.y,
      data.position.z
    );
    remote.rotation.y = data.yaw || 0;

    const avatar = remote.userData.avatar;
    if (avatar && data.hands) {
      const bones = findMonkeyBones(avatar);
      for (const hand of ['LeftHand', 'RightHand']) {
        const bone = bones[hand];
        const point = data.hands[hand];
        if (bone && point) {
          bone.position.set(point.x, point.y, point.z);
        }
      }
    }
  }
}

function connectMultiplayer() {
  try {
    socket = new WebSocket(MULTIPLAYER_URL);

    socket.addEventListener('open', () => {
      setStatus('Server reached. Joining lobby...');
    });

    socket.addEventListener('message', event => {
      handleNetworkMessage(event.data);
    });

    socket.addEventListener('close', () => {
      multiplayerConnected = false;
      setStatus('Multiplayer offline');
    });

    socket.addEventListener('error', () => {
      multiplayerConnected = false;
      setStatus('Multiplayer server setup needed');
    });
  } catch (error) {
    console.error('Multiplayer connection error:', error);
    setStatus('Multiplayer unavailable');
  }
}

function sendNetworkUpdate() {
  if (!socket || socket.readyState !== WebSocket.OPEN ||
      !multiplayerConnected) return;

  const hands = {};

  for (const name of ['LeftHand', 'RightHand']) {
    const bone = monkeyBones[name];
    if (bone) {
      const p = new THREE.Vector3();
      bone.getWorldPosition(p);
      hands[name] = {
        x: p.x - rig.position.x,
        y: p.y - rig.position.y,
        z: p.z - rig.position.z
      };
    }
  }

  socket.send(JSON.stringify({
    position: {
      x: rig.position.x,
      y: rig.position.y,
      z: rig.position.z
    },
    yaw,
    hands
  }));
}

connectMultiplayer();

// VR BUTTON

if (navigator.xr) {
  document.body.appendChild(
    VRButton.createButton(renderer)
  );
}

renderer.xr.addEventListener('sessionstart', () => {
  controls.style.display = 'none';
  setStatus('VR mode');
});

renderer.xr.addEventListener('sessionend', () => {
  controls.style.display = 'flex';
  setStatus('Back to normal mode');
});

// RESIZE

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// GAME LOOP

const clock = new THREE.Clock();

function animate() {
  const delta = Math.min(clock.getDelta(), 0.04);

  updatePlatformTimers(delta);

  if (renderer.xr.isPresenting) {
    updateHandBones();
  }

  updateMovement(delta);

  lastNetworkSend += delta;
  if (lastNetworkSend >= 0.05) {
    sendNetworkUpdate();
    lastNetworkSend = 0;
  }

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

setStatus('Loading game...');
console.log('Ocean Orangitans Test', VERSION);
