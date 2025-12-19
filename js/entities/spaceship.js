import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Spaceship {
    constructor(scene) {
        this.mesh = new THREE.Group();
        this.scene = scene;
        this.modelLoaded = false;
        
        // Physics properties
        this.speed = 0;
        this.maxSpeed = 2.0;
        this.velocity = new THREE.Vector3();
        this.rotationVelocity = new THREE.Vector3();
        this.isAccelerating = false;

        this.loadModel();
        
        // Initial spawning position
        this.mesh.position.set(0, 20, 0); 
    }

    loadModel() {
        const loader = new GLTFLoader();
        // Now loading from local assets folder
        loader.load(
            'assets/models/ship.glb', 
            (gltf) => {
                const model = gltf.scene;
                
                // Adjust scale/rotation because downloaded models might be huge or facing wrong way
                // Quaternius models are usually good, but let's be safe
                model.scale.set(1.0, 1.0, 1.0); 
                model.rotation.y = Math.PI; // Most models face +Z, we fly towards -Z
                
                this.mesh.add(model);
                this.modelLoaded = true;
                
                // Add a cool engine light behind it
                const light = new THREE.PointLight(0x00ffff, 2, 10);
                light.position.set(0, 1, 4);
                this.mesh.add(light);
            },
            undefined,
            (error) => {
                console.error('Error loading ship:', error);
                this.buildProceduralShip();
            }
        );
    }

    buildProceduralShip() {
        // High fidelity procedural ship construction
        // "The Interceptor" Design
        
        // Materials
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4, metalness: 0.6 }); 
        const paintMat = new THREE.MeshStandardMaterial({ color: 0xcc3333, roughness: 0.6 }); // Red paint stripes
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.8 }); // Mechanical parts
        const glassMat = new THREE.MeshPhysicalMaterial({ 
            color: 0x88ccff, 
            metalness: 0.9, 
            roughness: 0.1, 
            transparent: true, 
            opacity: 0.8,
            transmission: 0.5
        });
        const engineGlowMat = new THREE.MeshBasicMaterial({ color: 0x00aaff });

        // 1. Fuselage (Central Body)
        // Main body is a stretched box
        const fuselageGeo = new THREE.BoxGeometry(1.2, 1.0, 6.0);
        const fuselage = new THREE.Mesh(fuselageGeo, bodyMat);
        this.mesh.add(fuselage);
        
        // Nose (Pointy front)
        const noseGeo = new THREE.ConeGeometry(0.8, 2.5, 4);
        const nose = new THREE.Mesh(noseGeo, bodyMat);
        nose.rotation.y = Math.PI / 4; // Align flat side
        nose.rotation.x = -Math.PI / 2;
        nose.position.z = -4.25;
        this.mesh.add(nose);

        // Cockpit (Glass bubble)
        const cockpitGeo = new THREE.BoxGeometry(0.9, 0.6, 2.0);
        const cockpit = new THREE.Mesh(cockpitGeo, glassMat);
        cockpit.position.set(0, 0.6, -1.0);
        this.mesh.add(cockpit);

        // 2. Wings (Swept back)
        // We create a custom shape for wings or use flattened cones
        const wingGeo = new THREE.BoxGeometry(4.0, 0.2, 2.0);
        
        // Left Wing
        const leftWing = new THREE.Mesh(wingGeo, bodyMat);
        leftWing.position.set(-2.5, 0, 1.0);
        // Tilt for cool factor
        leftWing.rotation.x = 0.1;
        leftWing.rotation.y = -0.2;
        this.mesh.add(leftWing);

        // Right Wing
        const rightWing = new THREE.Mesh(wingGeo, bodyMat);
        rightWing.position.set(2.5, 0, 1.0);
        rightWing.rotation.x = -0.1;
        rightWing.rotation.y = 0.2;
        this.mesh.add(rightWing);
        
        // Wing Tips (Vertical Stabilizers)
        const finGeo = new THREE.BoxGeometry(0.2, 1.5, 1.0);
        
        const leftFin = new THREE.Mesh(finGeo, paintMat);
        leftFin.position.set(-4.5, 0.5, 1.0);
        this.mesh.add(leftFin);

        const rightFin = new THREE.Mesh(finGeo, paintMat);
        rightFin.position.set(4.5, 0.5, 1.0);
        this.mesh.add(rightFin);

        // 3. Engines (Massive thrusters at the back)
        const engineGeo = new THREE.CylinderGeometry(0.7, 0.9, 2.5, 16);
        const engineMountL = new THREE.Mesh(engineGeo, darkMat);
        engineMountL.rotation.x = Math.PI / 2;
        engineMountL.position.set(-1.0, 0.2, 3.5);
        this.mesh.add(engineMountL);

        const engineMountR = new THREE.Mesh(engineGeo, darkMat);
        engineMountR.rotation.x = Math.PI / 2;
        engineMountR.position.set(1.0, 0.2, 3.5);
        this.mesh.add(engineMountR);
        
        // Engine Glows
        const glowGeo = new THREE.CircleGeometry(0.6, 16);
        const glowL = new THREE.Mesh(glowGeo, engineGlowMat);
        glowL.position.set(-1.0, 0.2, 4.76);
        glowL.rotation.y = Math.PI; // Face back
        this.mesh.add(glowL);
        
        const glowR = new THREE.Mesh(glowGeo, engineGlowMat);
        glowR.position.set(1.0, 0.2, 4.76);
        glowR.rotation.y = Math.PI;
        this.mesh.add(glowR);
        
        // Add Engine Lights
        const engineLight = new THREE.PointLight(0x00aaff, 2, 10);
        engineLight.position.set(0, 0.2, 6.0);
        this.mesh.add(engineLight);

        // 4. Details (Decorations)
        // Red Stripe on nose
        const stripeGeo = new THREE.BoxGeometry(0.8, 0.1, 4.0);
        const stripe = new THREE.Mesh(stripeGeo, paintMat);
        stripe.position.set(0, 0.51, -1.0);
        this.mesh.add(stripe);
        
        // Cannons
        const cannonGeo = new THREE.CylinderGeometry(0.1, 0.1, 4.0);
        const cannonL = new THREE.Mesh(cannonGeo, darkMat);
        cannonL.rotation.x = Math.PI / 2;
        cannonL.position.set(-4.5, 0, -1.0);
        this.mesh.add(cannonL);
        
        const cannonR = new THREE.Mesh(cannonGeo, darkMat);
        cannonR.rotation.x = Math.PI / 2;
        cannonR.position.set(4.5, 0, -1.0);
        this.mesh.add(cannonR);

        this.modelLoaded = true;
    }

    update(input, delta) {
        // --- Flight Controls ---
        
        // Acceleration
        if (input.forward) {
            this.speed = Math.min(this.speed + delta * 2, this.maxSpeed);
            this.isAccelerating = true;
        } else if (input.backward) {
            this.speed = Math.max(this.speed - delta * 2, -this.maxSpeed / 2);
            this.isAccelerating = false;
        } else {
            // Drag / Deceleration
            if (this.speed > 0) this.speed = Math.max(this.speed - delta * 0.5, 0);
            if (this.speed < 0) this.speed = Math.min(this.speed + delta * 0.5, 0);
            this.isAccelerating = false;
        }

        const turnSpeed = 1.0;
        
        if (input.left) {
            this.mesh.rotateY(turnSpeed * delta);
            this.mesh.rotateZ(turnSpeed * delta * 0.5); 
        }
        if (input.right) {
            this.mesh.rotateY(-turnSpeed * delta);
            this.mesh.rotateZ(-turnSpeed * delta * 0.5); 
        }
        
        // Auto-level banking
        if (!input.left && !input.right) {
            if (this.mesh.rotation.z > 0.01) this.mesh.rotation.z -= delta;
            if (this.mesh.rotation.z < -0.01) this.mesh.rotation.z += delta;
        }

        if (input.up) {
            this.mesh.rotateX(turnSpeed * delta);
        }
        if (input.down) {
            this.mesh.rotateX(-turnSpeed * delta);
        }

        this.mesh.translateZ(-this.speed);
    }
}
