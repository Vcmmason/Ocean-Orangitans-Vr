import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/webxr/VRButton.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x75d9f5);
scene.fog = new THREE.Fog(0x75d9f5, 100, 300);

const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 500
);
camera.position.set(0, 5, 15);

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

function box(x,y,z,w,h,d,color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w,h,d),
    new THREE.MeshStandardMaterial({color})
  );
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}

// Ocean
box(0,-5,0,500,2,500,0x0099cc);

// Tropical island
const island = new THREE.Mesh(
  new THREE.CylinderGeometry(35,45,8,48),
  new THREE.MeshStandardMaterial({color:0xd9b36c})
);
island.position.y = -1;
scene.add(island);

// Grass
const grass = new THREE.Mesh(
  new THREE.CylinderGeometry(32,40,2,48),
  new THREE.MeshStandardMaterial({color:0x299447})
);
grass.position.y = 3;
scene.add(grass);

// Climbing course
const platforms = [
 [0,5,0,12],[7,9,-5,8],[12,13,0,7],
 [5,17,8,8],[-5,21,5,7],[-12,25,-2,8],
 [-7,29,-10,7],[3,33,-14,8],[13,37,-8,7],
 [18,41,2,8],[10,45,12,7],[0,49,17,8],
 [-10,53,12,7],[-17,57,3,8],[-12,61,-8,7],
 [0,65,-13,8],[12,69,-8,7],[17,73,4,8],
 [8,77,14,7],[-5,81,18,10]
];

platforms.forEach((p,i)=>{
  box(p[0],p[1],p[2],p[3],1,p[3],
      i%2 ? 0x967044 : 0x55aa55);
});

// Checkpoint markers
const checkpoints = [
 [5,17,8],[-12,25,-2],[3,33,-14],
 [0,49,17],[8,77,14]
];

checkpoints.forEach(p=>{
  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(1,1,3,16),
    new THREE.MeshStandardMaterial({
      color:0x00ff66,
      emissive:0x003311
    })
  );
  marker.position.set(p[0],p[1]+2,p[2]);
  scene.add(marker);
});

// Palm trees
function tree(x,z){
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4,0.7,7,8),
    new THREE.MeshStandardMaterial({color:0x80502b})
  );
  trunk.position.set(x,6,z);
  scene.add(trunk);

  for(let i=0;i<6;i++){
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(1.2,5,5),
      new THREE.MeshStandardMaterial({color:0x168b38})
    );
    leaf.position.set(
      x+Math.cos(i*Math.PI/3)*2,
      9,
      z+Math.sin(i*Math.PI/3)*2
    );
    leaf.rotation.z=Math.PI/2;
    scene.add(leaf);
  }
}

for(let i=0;i<18;i++){
  const a=i*Math.PI/9;
  tree(Math.cos(a)*25,Math.sin(a)*25);
}

// Mobile controls
const joystick=document.createElement('div');
joystick.style.cssText=`
position:fixed;left:25px;bottom:25px;
width:110px;height:110px;border-radius:50%;
background:#ffffff55;z-index:20;
touch-action:none;border:3px solid white;
`;
document.body.appendChild(joystick);

const knob=document.createElement('div');
knob.style.cssText=`
position:absolute;width:45px;height:45px;
left:32px;top:32px;border-radius:50%;
background:#65df75;border:2px solid white;
`;
joystick.appendChild(knob);

let moveX=0,moveY=0;
let dragging=false;

joystick.addEventListener('pointerdown',e=>{
  dragging=true;
  joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const r=joystick.getBoundingClientRect();
  moveX=Math.max(-1,Math.min(1,(e.clientX-r.left-55)/35));
  moveY=Math.max(-1,Math.min(1,(e.clientY-r.top-55)/35));
  knob.style.left=(32+moveX*30)+'px';
  knob.style.top=(32+moveY*30)+'px';
});

function release(){
  dragging=false;
  moveX=0;moveY=0;
  knob.style.left='32px';
  knob.style.top='32px';
}

joystick.addEventListener('pointerup',release);
joystick.addEventListener('pointercancel',release);

// Movement prototype for phone
renderer.setAnimationLoop(()=>{
  if(!renderer.xr.isPresenting){
    camera.position.x += moveX*0.12;
    camera.position.z += moveY*0.12;
  }
  renderer.render(scene,camera);
});

window.addEventListener('resize',()=>{
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
});