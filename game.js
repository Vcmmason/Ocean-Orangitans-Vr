import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/webxr/VRButton.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 80, 300);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 3, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

scene.add(new THREE.HemisphereLight(0xffffff, 0x446644, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 60, 20);
scene.add(sun);

function block(x, y, z, w, h, d, color) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color })
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
}

// Ocean
block(0, -5, 0, 500, 2, 500, 0x0099cc);

// Island
const island = new THREE.Mesh(
    new THREE.CylinderGeometry(35, 45, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0xd9b36c })
);
island.position.y = -1;
scene.add(island);

// Jungle platforms and climbing course
const platforms = [
    [0, 3, 0, 12],
    [7, 7, -5, 8],
    [12, 11, 0, 7],
    [5, 15, 8, 8],
    [-5, 19, 5, 7],
    [-12, 23, -2, 8],
    [-7, 27, -10, 7],
    [3, 31, -14, 8],
    [13, 35, -8, 7],
    [18, 39, 2, 8],
    [10, 43, 12, 7],
    [0, 47, 17, 8],
    [-10, 51, 12, 7],
    [-17, 55, 3, 8],
    [-12, 59, -8, 7],
    [0, 63, -13, 8],
    [12, 67, -8, 7],
    [17, 71, 4, 8],
    [8, 75, 14, 7],
    [-5, 79, 18, 10]
];

platforms.forEach((p, i) => {
    block(p[0], p[1], p[2], p[3], 1, p[3], i % 2 ? 0x967044 : 0x55aa55);
});

// Checkpoints
const checkpoints = [
    [5, 15, 8],
    [-12, 23, -2],
    [3, 31, -14],
    [0, 47, 17],
    [8, 75, 14]
];

checkpoints.forEach((p, i) => {
    const marker = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 3, 16),
        new THREE.MeshStandardMaterial({ color: 0x00ff66, emissive: 0x003311 })
    );
    marker.position.set(p[0], p[1] + 2, p[2]);
    scene.add(marker);
});

// Palm trees
function tree(x, z) {
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.7, 7, 8),
        new THREE.MeshStandardMaterial({ color: 0x80502b })
    );
    trunk.position.set(x, 3, z);
    scene.add(trunk);

    for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(
            new THREE.ConeGeometry(1.2, 5, 5),
            new THREE.MeshStandardMaterial({ color: 0x168b38 })
        );
        leaf.position.set(
            x + Math.cos(i * Math.PI / 3) * 2,
            6,
            z + Math.sin(i * Math.PI / 3) * 2
        );
        leaf.rotation.z = Math.PI / 2;
        scene.add(leaf);
    }
}

for (let i = 0; i < 18; i++) {
    const angle = i * Math.PI / 9;
    tree(Math.cos(angle) * 25, Math.sin(angle) * 25);
}

renderer.setAnimationLoop(() => {
    renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});