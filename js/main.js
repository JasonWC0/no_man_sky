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
// 1. Planets
const planetRadius = 2000;
const planet = new Planet(planetRadius, 128); // Huge planet
planet.mesh.position.set(0, -planetRadius, 0); // Position center so top surface is at approx (0,0,0)
scene.add(planet.mesh);

const moon = new Planet(200, 64);
moon.mesh.position.set(2500, 1000, -2000);
scene.add(moon.mesh);

// 2. Spaceship (Player)
const spaceship = new Spaceship(scene);
spaceship.mesh.position.set(0, 100, 0); // Start higher up
scene.add(spaceship.mesh);

// --- Inputs ---
const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    land: false,
    takeoff: false
};

window.addEventListener('keydown', (e) => {
    switch(e.code) {
        case 'KeyW': input.forward = true; break;
        case 'KeyS': input.backward = true; break;
        case 'KeyA': input.left = true; break;
        case 'KeyD': input.right = true; break;
        case 'KeyZ': input.land = true; break;
        case 'KeyX': input.takeoff = true; break; // Vertical Takeoff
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
        case 'KeyZ': input.land = false; break;
        case 'KeyX': input.takeoff = false; break;
        case 'ArrowUp': input.up = false; break;
        case 'ArrowDown': input.down = false; break;
        case 'ArrowLeft': input.left = false; break;
        case 'ArrowRight': input.right = false; break;
    }
});

// --- Game Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const time = clock.getElapsedTime();

    // Update Entities
    // Update Entities
    spaceship.update(input, delta, planet);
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
