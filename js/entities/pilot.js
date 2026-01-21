import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Pilot {
    constructor(scene, planet) {
        this.scene = scene;
        this.planet = planet;
        this.mesh = new THREE.Group();
        this.modelLoaded = false;
        
        // Build Mode Properties
        this.buildMode = false;
        this.ghostBuilding = null;
        this.buildings = [];
        
        // Physics Properties
        this.speed = 20; 
        this.velocity = new THREE.Vector3();
        
        this.loadModel();
        this.scene.add(this.mesh);
        
        // Raycaster for Building
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
    }

    loadModel() {
        const loader = new GLTFLoader();
        loader.load(
            'assets/models/extracted/Characters/GLTF/Astronaut_RaeTheRedPanda.gltf',
            (gltf) => {
                const model = gltf.scene;
                // Rae The Red Panda model scale might need adjustment
                model.scale.set(1.5, 1.5, 1.5);
                // Rotate to face forward (-Z)
                model.rotation.y = Math.PI; 
                this.mesh.add(model);
                this.modelLoaded = true;
            },
            undefined,
            (error) => {
                console.error('Error loading Pilot model:', error);
                // Fallback: simple sphere
                const geometry = new THREE.SphereGeometry(2, 16, 16);
                const material = new THREE.MeshStandardMaterial({ color: 0xffd700 });
                this.mesh.add(new THREE.Mesh(geometry, material));
                this.modelLoaded = true;
            }
        );
    }

    setBuildMode(active) {
        this.buildMode = active;
        if (active) {
            this.createGhostBuilding();
        } else {
            this.removeGhostBuilding();
        }
    }

    createGhostBuilding() {
        if (this.ghostBuilding) return;

        const loader = new GLTFLoader();
        loader.load(
            'assets/models/extracted/Environment/GLTF/Building_L.gltf',
            (gltf) => {
                this.ghostBuilding = gltf.scene;
                // Add transparency to ghost
                this.ghostBuilding.traverse((child) => {
                    if (child.isMesh) {
                        child.material = child.material.clone();
                        child.material.transparent = true;
                        child.material.opacity = 0.5;
                    }
                });
                this.scene.add(this.ghostBuilding);
                this.ghostBuilding.visible = false;
            }
        );
    }

    removeGhostBuilding() {
        if (this.ghostBuilding) {
            this.scene.remove(this.ghostBuilding);
            this.ghostBuilding = null;
        }
    }

    update(input, delta, camera) {
        if (!this.planet) return;

        // --- Movement Logic ---
        const normal = this.mesh.position.clone().sub(this.planet.mesh.position).normalize();
        
        // Orientation alignment to surface normal
        const dummy = new THREE.Object3D();
        dummy.position.copy(this.mesh.position);
        dummy.up.copy(normal);
        
        // Forward direction relative to camera/planet
        const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        // Project camForward onto the tangent plane
        const projectionFactor = camForward.dot(normal);
        const tangentForward = camForward.clone().sub(normal.clone().multiplyScalar(projectionFactor)).normalize();
        
        if (tangentForward.lengthSq() < 0.001) {
            // Fallback to current forward
            const currentForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.mesh.quaternion);
            tangentForward.copy(currentForward);
        }

        dummy.lookAt(this.mesh.position.clone().add(tangentForward));
        this.mesh.quaternion.slerp(dummy.quaternion, 0.2);

        // Actual movement
        const move = new THREE.Vector3();
        const right = new THREE.Vector3().crossVectors(normal, tangentForward).normalize().negate();

        if (input.forward) move.add(tangentForward);
        if (input.backward) move.sub(tangentForward);
        if (input.left) move.sub(right);
        if (input.right) move.add(right);

        if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(this.speed * delta);
            this.mesh.position.add(move);
        }

        // Stick to surface
        const surfaceHeight = this.planet.getSurfaceHeight(this.mesh.position);
        const center = this.planet.mesh.position;
        const currentDir = this.mesh.position.clone().sub(center).normalize();
        this.mesh.position.copy(center.clone().add(currentDir.multiplyScalar(surfaceHeight + 0.5))); // Offset slightly above ground

        // --- Build Mode Logic ---
        if (this.buildMode && this.ghostBuilding) {
            this.updateGhostPlacement(camera);
        }
    }

    updateGhostPlacement(camera) {
        // Cast ray from camera to planet
        this.raycaster.setFromCamera(this.mouse, camera);
        const intersects = this.raycaster.intersectObject(this.planet.mesh);

        if (intersects.length > 0) {
            const hit = intersects[0];
            this.ghostBuilding.position.copy(hit.point);
            
            // Align ghost with surface normal
            const normal = hit.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(this.planet.mesh.matrixWorld));
            const dummy = new THREE.Object3D();
            dummy.position.copy(hit.point);
            dummy.up.copy(normal);
            
            // Fixed heading for buildings (e.g., towards the planet's north pole or just stable)
            const up = new THREE.Vector3(0, 1, 0);
            let forward = new THREE.Vector3().crossVectors(normal, up);
            if (forward.lengthSq() < 0.001) forward = new THREE.Vector3(1, 0, 0);
            
            dummy.lookAt(hit.point.clone().add(forward));
            this.ghostBuilding.quaternion.copy(dummy.quaternion);
            this.ghostBuilding.visible = true;
        } else {
            this.ghostBuilding.visible = false;
        }
    }

    placeBuilding() {
        if (this.buildMode && this.ghostBuilding && this.ghostBuilding.visible) {
            // Instantiate a real building
            const loader = new GLTFLoader();
            loader.load(
                'assets/models/extracted/Environment/GLTF/Building_L.gltf',
                (gltf) => {
                    const building = gltf.scene;
                    building.position.copy(this.ghostBuilding.position);
                    building.quaternion.copy(this.ghostBuilding.quaternion);
                    this.scene.add(building);
                    this.buildings.push(building);
                    console.log('Building placed at:', building.position);
                }
            );
        }
    }

    handleMouseMove(event) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }
}
