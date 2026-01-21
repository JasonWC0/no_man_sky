import * as THREE from 'three';
import { Planet } from './entities/planet.js';
import { Spaceship } from './entities/spaceship.js';
import { PlanetManager } from './planetManager.js';
import { Pilot } from './entities/pilot.js';
// import { BuildingUI } from './utils/buildingUI.js'; // Deciding to use Pilot's build mode for now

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
const planetManager = new PlanetManager(scene);
// Load main planet
const planet = planetManager.loadPlanet(planetRadius, 128, new THREE.Vector3(0, -planetRadius, 0));
planet.spawnCreatures(20);
// Load moon as another planet
const moon = planetManager.loadPlanet(200, 64, new THREE.Vector3(2500, 1000, -2000));
moon.spawnCreatures(10);

// 2. Spaceship (Player)
const spaceship = new Spaceship(scene);
spaceship.mesh.position.set(0, 100, 0); // Start higher up
scene.add(spaceship.mesh);

let controlMode = 'SHIP'; // 'SHIP' or 'PILOT'
let pilot = null; 
// const buildingUI = new BuildingUI(scene, camera, planetManager);

// --- Inputs ---
const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    land: false,
    takeoff: false,
    fire: false,
    nextPlanet: false
};

window.addEventListener('keydown', (e) => {
    switch(e.code) {
        case 'KeyW': input.forward = true; break;
        case 'KeyS': input.backward = true; break;
        case 'KeyA': input.left = true; break;
        case 'KeyD': input.right = true; break;
        case 'KeyZ': input.land = true; break;
        case 'KeyX': input.takeoff = true; break; 
        case 'Space': 
            if (controlMode === 'SHIP' && spaceship.landed) {
                // Exit Ship
                controlMode = 'PILOT';
                if (!pilot) {
                    pilot = new Pilot(scene, planetManager.getCurrentPlanet());
                }
                pilot.mesh.position.copy(spaceship.mesh.position);
                // Offset pilot slightly so they don't spawn inside ship center
                const offset = new THREE.Vector3(5, 0, 5).applyQuaternion(spaceship.mesh.quaternion);
                pilot.mesh.position.add(offset);
                scene.add(pilot.mesh);
            } else if (controlMode === 'PILOT') {
                // Enter Ship if close
                const dist = pilot.mesh.position.distanceTo(spaceship.mesh.position);
                if (dist < 15) {
                    controlMode = 'SHIP';
                    scene.remove(pilot.mesh);
                }
            }
            input.fire = true; 
            break;
        case 'KeyB':
            if (controlMode === 'PILOT') {
                pilot.setBuildMode(!pilot.buildMode);
            }
            break;
        case 'ArrowUp': input.up = true; break;
        case 'ArrowDown': input.down = true; break;
        case 'ArrowLeft': input.left = true; break;
        case 'ArrowRight': input.right = true; break;
        case 'Tab': 
            e.preventDefault(); 
            input.nextPlanet = true; 
            break;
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
        case 'Space': input.fire = false; break;
        case 'ArrowUp': input.up = false; break;
        case 'ArrowDown': input.down = false; break;
        case 'ArrowLeft': input.left = false; break;
        case 'ArrowRight': input.right = false; break;
        case 'Tab': input.nextPlanet = false; break;
    }
});

// --- Mouse Listeners for Building ---
window.addEventListener('mousemove', (e) => {
    if (controlMode === 'PILOT' && pilot) {
        pilot.handleMouseMove(e);
    }
});

window.addEventListener('click', (e) => {
    if (controlMode === 'PILOT' && pilot && pilot.buildMode) {
        pilot.placeBuilding();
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
    // Update Entities
    const currentPlanet = planetManager.getCurrentPlanet();
    
    if (controlMode === 'SHIP') {
        spaceship.update(input, delta, currentPlanet);
    } else if (controlMode === 'PILOT' && pilot) {
        pilot.update(input, delta, camera);
    }

    currentPlanet.update(time); 

    // --- Atmospheric Entry Effects ---
    let reentryIntensity = 0;
    if (!spaceship.landed && currentPlanet) {
        const dist = spaceship.mesh.position.distanceTo(currentPlanet.mesh.position);
        const altitude = dist - currentPlanet.radius;
        
        // entry range from 300 to 40 altitude
        if (altitude < 300 && altitude > 40) {
            // Intensity based on altitude (bell curve or simple ramp)
            // Peak at altitude 150
            const rangeIntensity = Math.max(0, 1 - Math.abs(altitude - 150) / 150);
            
            // Scaled by speed (re-entry only happens at high speed)
            const speedFactor = THREE.MathUtils.clamp(spaceship.speed * 2.0, 0, 1);
            reentryIntensity = rangeIntensity * speedFactor;
        }
    }
    spaceship.setReentryEffect(reentryIntensity);

    // --- Mining Logic ---
    if (input.fire) {
        handleMining(spaceship, currentPlanet);
    }

    // Camera Logic
    let cameraTargetPosition;
    let cameraLookAt;

    if (controlMode === 'SHIP') {
        // Chase Camera for Spaceship
        const relativeOffset = new THREE.Vector3(0, 5, 12); 
        cameraTargetPosition = relativeOffset.applyMatrix4(spaceship.matrixWorld || spaceship.mesh.matrixWorld);
        
        // Add Shake Effect if re-entering
        if (reentryIntensity > 0.1) {
            const shake = reentryIntensity * 0.5;
            cameraTargetPosition.x += (Math.random() - 0.5) * shake;
            cameraTargetPosition.y += (Math.random() - 0.5) * shake;
            cameraTargetPosition.z += (Math.random() - 0.5) * shake;
        }
        
        cameraLookAt = spaceship.mesh.position;
    } else if (controlMode === 'PILOT' && pilot) {
        // Chase Camera for Pilot
        const normal = pilot.mesh.position.clone().sub(currentPlanet.mesh.position).normalize();
        
        // Follow pilot from behind
        const offset = new THREE.Vector3(0, 8, 15).applyQuaternion(pilot.mesh.quaternion);
        cameraTargetPosition = pilot.mesh.position.clone().add(offset);
        
        cameraLookAt = pilot.mesh.position.clone().add(normal.multiplyScalar(2));
    }
    
    camera.position.lerp(cameraTargetPosition, 0.1);
    camera.lookAt(cameraLookAt);

    if (input.nextPlanet) {
        // Debounce: only switch once per press
        input.nextPlanet = false; 
        const currentIndex = planetManager.planets.indexOf(currentPlanet);
        const nextIndex = (currentIndex + 1) % planetManager.planets.length;
        planetManager.switchPlanet(nextIndex);
        console.log('Switched to planet:', nextIndex);
        
        // Reset pilot if exists to spawn on new planet
        if (pilot) {
            scene.remove(pilot.mesh);
            pilot = null;
            controlMode = 'SHIP';
            spaceship.landed = false; // Reset to flight
            spaceship.mesh.position.set(0, 100, 0); // Start high
        }
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();

// --- Mining System Helpers ---
const raycaster = new THREE.Raycaster();

function handleMining(ship, planet) {
    if (!planet || !planet.mesh) return;

    // Raycast from ship forward relative to its orientation
    const shipPos = ship.mesh.position;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(ship.mesh.quaternion);
    
    raycaster.set(shipPos, forward);
    raycaster.far = 150; // Mining range

    // Environment meshes (InstancedMesh) are children of planet.mesh
    const environmentMeshes = planet.mesh.children.filter(c => c instanceof THREE.InstancedMesh);
    const intersects = raycaster.intersectObjects(environmentMeshes);

    if (intersects.length > 0) {
        const hit = intersects[0];
        const instMesh = hit.object;
        const instanceId = hit.instanceId;

        // Fire laser visual towards the hit point
        ship.fireLaser(hit.point);

        // Determine resource type based on geometry
        let resourceType = '';
        if (instMesh.geometry.type === 'ConeGeometry') resourceType = 'carbon';
        if (instMesh.geometry.type === 'IcosahedronGeometry') resourceType = 'iron';

        if (resourceType) {
            // Add to inventory
            ship.inventory[resourceType] += 0.5; // Mining rate per frame/tick
            updateHUD(ship.inventory);

            // Visual feedback: Scaling down the object (InstancedMesh matrix manipulation)
            const matrix = new THREE.Matrix4();
            instMesh.getMatrixAt(instanceId, matrix);
            
            // Extract current scale or just use a decreasing factor
            const scale = new THREE.Vector3();
            const position = new THREE.Vector3();
            const quaternion = new THREE.Quaternion();
            matrix.decompose(position, quaternion, scale);
            
            if (scale.x > 0.1) {
                scale.multiplyScalar(0.95); // Shrink it
                matrix.compose(position, quaternion, scale);
                instMesh.setMatrixAt(instanceId, matrix);
                instMesh.instanceMatrix.needsUpdate = true;
            } else {
                // Effectively remove it if too small
                matrix.makeScale(0, 0, 0);
                instMesh.setMatrixAt(instanceId, matrix);
                instMesh.instanceMatrix.needsUpdate = true;
            }
        }
    } else {
        // Fire laser into space (max range)
        const dummyTarget = shipPos.clone().add(forward.multiplyScalar(150));
        ship.fireLaser(dummyTarget);
    }
}

function updateHUD(inventory) {
    // Round for display
    const carbonElem = document.getElementById('carbon-count');
    const ironElem = document.getElementById('iron-count');
    if (carbonElem) carbonElem.innerText = Math.floor(inventory.carbon);
    if (ironElem) ironElem.innerText = Math.floor(inventory.iron);
}
