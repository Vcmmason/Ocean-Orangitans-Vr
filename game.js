
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/webxr/VRButton.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x75d9f5);
scene.fog = new THREE.Fog(0x75d9f5, 100, 300);

const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

scene.add(new THREE.HemisphereLight(0xffffff, 0x446644, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 60, 20);
scene.add(sun);

// World objects
function box(x, y, z, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

box(0, -5, 0, 500, 2, 500, 0x0099cc);

const island = new THREE.Mesh(
  new THREE.CylinderGeometry(35, 45, 8, 48),
  new THREE.MeshStandardMaterial({ color: 0xd9b36c })
);
island.position.y = -1;
scene.add(island);

const grass = new THREE.Mesh(
  new THREE.CylinderGeometry(32, 40, 2, 48),
  new THREE.MeshStandardMaterial({ color: 0x299447 })
);
grass.position.y = 3;
scene.add(grass);

// Climbing platforms
const platformData = [
  [0,5,0,12],[7,9,-5,8],[12,13,0,7],
  [5,17,8,8],[-5,21,5,7],[-12,25,-2,8],
  [-7,29,-10,7],[3,33,-14,8],[13,37,-8,7],
  [18,41,2,8],[10,45,12,7],[0,49,17,8],
  [-10,53,12,7],[-17,57,3,8],[-12,61,-8,7],
  [0,65,-13,8],[12,69,-8,7],[17,73,4,8],
  [8,77,14,7],[-5,81,18,10]
];

const platforms = [];

platformData.forEach((p, i) => {
  const mesh = box(
    p[0], p[1], p[2], p[3], 1, p[3],
    i % 2 ? 0x967044 : 0x55aa55
  );

  platforms.push({
    x: p[0], z: p[2],
    top: p[1] + 0.5,
    size: p[3]
  });
});

// Checkpoints
const checkpointData = [
  [5,17,8],[-12,25,-2],[3,33,-14],
  [0,49,17],[8,77,14]
];

const checkpointMeshes = [];

checkpointData.forEach((p, i) => {
  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 3, 16),
    new THREE.MeshStandardMaterial({
      color: 0x00ff66,
      emissive: 0x003311
    })
  );

  marker.position.set(p[0], p[1] + 2, p[2]);
  scene.add(marker);

  checkpointMeshes.push({
    x: p[0], y: p[1], z: p[2],
    mesh: marker
  });
});

// Palm trees
function tree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.7, 7, 8),
    new THREE.MeshStandardMaterial({ color: 0x80502b })
  );
  trunk.position.set(x, 6, z);
  scene.add(trunk);

  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(1.2, 5, 5),
      new THREE.MeshStandardMaterial({ color: 0x168b38 })
    );
    leaf.position.set(
      x + Math.cos(i * Math.PI / 3) * 2,
      9,
      z + Math.sin(i * Math.PI / 3) * 2
    );
    leaf.rotation.z = Math.PI / 2;
    scene.add(leaf);
  }
}

for (let i = 0; i < 18; i++) {
  const a = i * Math.PI / 9;
  tree(Math.cos(a) * 25, Math.sin(a) * 25);
}

// Player physics
const player = {
  x: 0,
  y: 4,
  z: 0,
  vy: 0,
  grounded: true
};

const playerHeight = 1.6;
const gravity = 20;
const jumpPower = 9;
const speed = 9;

let yaw = 0;
let pitch = 0;
let checkpoint = { x: 0, y: 4, z: 0 };
let checkpointNumber = 0;

const status = document.createElement('div');
status.style.cssText =
  'position:fixed;top:15px;left:15px;color:white;font:bold 17px Arial;z-index:30;text-shadow:1px 2px 4px black;';
status.textContent = 'OCEAN ORANGUTANS';
document.body.appendChild(status);

// Mobile joystick
const joystick = document.createElement('div');
joystick.style.cssText =
  'position:fixed;left:25px;bottom:25px;width:110px;height:110px;border-radius:50%;background:#ffffff55;border:3px solid white;z-index:30;touch-action:none;';
document.body.appendChild(joystick);

const knob = document.createElement('div');
knob.style.cssText =
  'position:absolute;width:45px;height:45px;left:32px;top:32px;border-radius:50%;background:#65df75;border:2px solid white;';
joystick.appendChild(knob);

let moveX = 0;
let moveY = 0;
let dragging = false;

joystick.addEventListener('pointerdown', e => {
  dragging = true;
  joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener('pointermove', e => {
  if (!dragging) return;

  const r = joystick.getBoundingClientRect();
  moveX = THREE.MathUtils.clamp((e.clientX-r.left-55)/35,-1,1);
  moveY = THREE.MathUtils.clamp((e.clientY-r.top-55)/35,-1,1);

  knob.style.left = (32 + moveX*30) + 'px';
  knob.style.top = (32 + moveY*30) + 'px';
});

function releaseJoystick() {
  dragging = false;
  moveX = 0;
  moveY = 0;
  knob.style.left = '32px';
  knob.style.top = '32px';
}

joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);

// Jump button
const jumpButton = document.createElement('button');
jumpButton.textContent = 'JUMP';
jumpButton.style.cssText =
  'position:fixed;right:25px;bottom:35px;width:85px;height:85px;border-radius:50%;background:#65df75;border:3px solid white;font-weight:bold;font-size:17px;z-index:30;touch-action:none;';
document.body.appendChild(jumpButton);

function jump() {
  if (player.grounded) {
    player.vy = jumpPower;
    player.grounded = false;
  }
}

jumpButton.addEventListener('pointerdown', e => {
  e.preventDefault();
  jump();
});

// Swipe to look around
let looking = false;
let lastX = 0;
let lastY = 0;

renderer.domElement.style.touchAction = 'none';

renderer.domElement.addEventListener('pointerdown', e => {
  looking = true;
  lastX = e.clientX;
  lastY = e.clientY;
});

renderer.domElement.addEventListener('pointermove', e => {
  if (!looking) return;

  yaw -= (e.clientX - lastX) * 0.006;
  pitch -= (e.clientY - lastY) * 0.006;

  pitch = THREE.MathUtils.clamp(pitch, -1.3, 1.3);

  lastX = e.clientX;
  lastY = e.clientY;
});

renderer.domElement.addEventListener('pointerup', () => looking = false);
renderer.domElement.addEventListener('pointercancel', () => looking = false);

// Keyboard controls for testing
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.code === 'Space') jump();
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

// Physics and collisions
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.04);

  if (!renderer.xr.isPresenting) {
    const forward = moveY || (keys.w ? -1 : keys.s ? 1 : 0);
    const sideways = moveX || (keys.a ? -1 : keys.d ? 1 : 0);

    const dx = (sideways * Math.cos(yaw) - forward * Math.sin(yaw)) * speed * dt;
    const dz = (sideways * Math.sin(yaw) + forward * Math.cos(yaw)) * speed * dt;

    player.x += dx;
    player.z += dz;

    const oldY = player.y;
    player.vy -= gravity * dt;
    player.y += player.vy * dt;
    player.grounded = false;

    // Island collision
    if (player.y <= 4 && Math.hypot(player.x, player.z) < 30) {
      player.y = 4;
      player.vy = 0;
      player.grounded = true;
    }

    // Platform landing collision
    for (const p of platforms) {
      const inside =
        Math.abs(player.x - p.x) < p.size/2 - 0.3 &&
        Math.abs(player.z - p.z) < p.size/2 - 0.3;

      if (inside && oldY >= p.top && player.y <= p.top && player.vy <= 0) {
        player.y = p.top;
        player.vy = 0;
        player.grounded = true;
      }
    }

    // Checkpoint activation
    for (let i = 0; i < checkpointMeshes.length; i++) {
      const c = checkpointMeshes[i];
      const close =
        Math.hypot(player.x-c.x, player.z-c.z) < 3 &&
        Math.abs(player.y-c.y) < 3;

      if (close && i >= checkpointNumber) {
        checkpointNumber = i + 1;
        checkpoint = { x: c.x, y: c.y, z: c.z };
        status.textContent = 'CHECKPOINT ' + checkpointNumber + ' SAVED!';
        c.mesh.material.color.set(0xffff00);
      }
    }

    // Fall respawn
    if (player.y < -15) {
      player.x = checkpoint.x;
      player.y = checkpoint.y;
      player.z = checkpoint.z;
      player.vy = 0;
      player.grounded = true;
      status.textContent = 'RESPAWNED AT CHECKPOINT ' + checkpointNumber;
    }

    camera.position.set(player.x, player.y + playerHeight, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
