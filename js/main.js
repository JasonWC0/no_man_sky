import * as THREE from 'three';
import { Planet } from './entities/planet.js';
import { Spaceship } from './entities/spaceship.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050510);
scene.fog = new THREE.FogExp2(0x050510, 0.002);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
// Enable shadows for depth
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0x404040, 0.5); 
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 3);
sunLight.position.set(100, 50, 100);
sunLight.castShadow = true;
scene.add(sunLight);

// --- Starfield ---
function createStars() {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    for (let i = 0; i < 5000; i++) {
        vertices.push(
            THREE.MathUtils.randFloatSpread(2000),
            THREE.MathUtils.randFloatSpread(2000),
            THREE.MathUtils.randFloatSpread(2000)
        );
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7 });
    scene.add(new THREE.Points(geometry, material));
}
createStars();

// --- Entities ---

// 1. Planets
const planet = new Planet(50, 60); // Larger planet
planet.mesh.position.set(0, -60, -200); // Position it in front
scene.add(planet.mesh);

const moon = new Planet(15, 30);
moon.mesh.position.set(100, 20, -100);
scene.add(moon.mesh);

// 2. Spaceship (Player)
const spaceship = new Spaceship(scene);
scene.add(spaceship.mesh);

// --- Inputs ---
const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false
};

window.addEventListener('keydown', (e) => {
    switch(e.code) {
        case 'KeyW': input.forward = true; break;
        case 'KeyS': input.backward = true; break;
        case 'KeyA': input.left = true; break;
        case 'KeyD': input.right = true; break;
        case 'ArrowUp': input.up = true; break;
        case 'ArrowDown': input.down = true; break;
        case 'ArrowLeft': input.left = true; break;
        case 'ArrowRight': input.right = true; break;
    }
});

window.addEventListener('keyup', (e) => {
    switch(e.code) {
        case 'KeyW': input.forward = false; break;
        case 'KeyS': input.backward = false; break;
        case 'KeyA': input.left = false; break;
        case 'KeyD': input.right = false; break;
        case 'ArrowUp': input.up = false; break;
        case 'ArrowDown': input.down = false; break;
        case 'ArrowLeft': input.left = false; break;
        case 'ArrowRight': input.right = false; break;
    }
});

// Mouse Control for Pitch/Yaw
document.body.addEventListener('mousemove', (e) => {
    // Simple logic: if mouse is near edges, turn
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    
    // Deadzone in middle
    const threshold = 100;

    if (e.clientX < centerX - threshold) input.left = true;
    else if (e.clientX > centerX + threshold) input.right = true;
    else { input.left = false; input.right = false; }

    if (e.clientY < centerY - threshold) input.up = true;
    else if (e.clientY > centerY + threshold) input.down = true;
    else { input.up = false; input.down = false; }
});


// --- Game Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const time = clock.getElapsedTime();

    // Update Entities
    spaceship.update(input, delta);
    planet.update(time);

    // Chase Camera Logic
    // Desired position: slightly behind and above the ship
    // We must transform the offset relative to ship rotation
    const relativeOffset = new THREE.Vector3(0, 5, 12); 
    const cameraOffset = relativeOffset.applyMatrix4(spaceship.mesh.matrixWorld);
    
    // Smoothly interpolate camera position for "heavy" feel
    camera.position.lerp(cameraOffset, 0.1);
    
    // Look at ship
    camera.lookAt(spaceship.mesh.position);

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
