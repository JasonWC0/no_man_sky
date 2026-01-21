import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Spaceship {
    constructor(scene) {
        this.mesh = new THREE.Group();
        this.scene = scene;
        this.modelLoaded = false;
        this.landed = false; // Indicates if ship is landed on a planet
        
        // Physics properties
        this.speed = 0;
        this.maxSpeed = 2.0;
        this.velocity = new THREE.Vector3();
        this.rotationVelocity = new THREE.Vector3();
        this.isAccelerating = false;
        
        // Resource System
        this.inventory = {
            carbon: 0,
            iron: 0
        };
        this.isFiring = false;
        this.laserLine = null;
        
        this.createReentryGlow();
        
        this.loadModel();
        
        // Initial spawning position
        this.mesh.position.set(0, 20, 0); 
    }

    fireLaser(targetPoint) {
        // Visual effect for laser
        if (this.laserLine) this.scene.remove(this.laserLine);

        const points = [];
        // Laser starts from ship nose (approx (0, 0, -4))
        const nosePos = new THREE.Vector3(0, 0, -4).applyMatrix4(this.mesh.matrixWorld);
        points.push(nosePos);
        points.push(targetPoint);

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ 
            color: 0xff0000, 
            linewidth: 2,
            transparent: true,
            opacity: 0.8
        });
        
        this.laserLine = new THREE.Line(geometry, material);
        this.scene.add(this.laserLine);

        // Auto-remove after a short time
        setTimeout(() => {
            if (this.laserLine) {
                this.scene.remove(this.laserLine);
                this.laserLine = null;
            }
        }, 100);
    }

    createReentryGlow() {
        // Create an orange/yellow glow shell that appears during re-entry
        // A simple large sphere or cone ahead of the ship
        const geometry = new THREE.SphereGeometry(3, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff4400,
            transparent: true,
            opacity: 0,
            side: THREE.BackSide, // Visible from inside? Or FrontSide if it's an aura
            blending: THREE.AdditiveBlending
        });
        
        this.reentryGlow = new THREE.Mesh(geometry, material);
        this.reentryGlow.scale.set(1.5, 1, 3); // Stretched along Z
        this.reentryGlow.position.z = -1;
        this.mesh.add(this.reentryGlow);
    }

    setReentryEffect(intensity) {
        // intensity: 0.0 to 1.0
        if (!this.reentryGlow) return;
        
        this.reentryGlow.material.opacity = intensity * 0.6;
        // Pulse scale slightly based on intensity
        const s = 1.0 + intensity * 0.5;
        this.reentryGlow.scale.set(1.5 * s, 1.0 * s, 3.0 * s);
        
        // Adjust color to be more white/yellow at high intensity
        this.reentryGlow.material.color.setHSL(0.05, 1.0, 0.3 + intensity * 0.4);
    }

    loadModel() {
        const loader = new GLTFLoader();
        // Now loading from local assets folder
        loader.load(
            'assets/models/extracted/Vehicles/GLTF/Spaceship_RaeTheRedPanda.gltf', 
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

    update(input, delta, planet) {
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

        // Flight Parameters
        const rollSpeed = 2.0;
        const pitchSpeed = 1.5;
        const yawSpeed = 1.5;
        
        // --- 1. Determine Control Inputs (Keyboard Only) ---
        let targetPitch = 0;
        let targetYaw = 0;
        
        // Keyboard Inputs 
        // Note: In Three.js, rotateX with negative value pitches UP if we consider -Z forward.
        // Actually: RotateX positive looks DOWN, negative looks UP.
        // Let's verify standard Three.js orientation: Y up, -Z forward.
        // rotateX(pos) -> rotates around X axis (Right vector). Right hand rule: Thumb X, fingers curl Y to Z. 
        // So positive rotateX tilts nose UP? No, thumb right, fingers curl Y(up) towards Z(back). So Y goes back. Nose goes UP.
        // Wait, standard Right Hand Rule: Thumb +X (Right). Fingers curl from +Y (Up) to +Z (Back).
        // So a positive rotation about X moves +Y towards +Z. The "Nose" is usually -Z.
        // So the "Top" (+Y) moves to "Back" (+Z). This means the nose (-Z) moves to "Bottom" (-Y).
        // So positive rotateX = Pitch UP? No, Pitch DOWN?
        // Let's stick to observing behavior. If it was inverted before, we flip signs.
        
        if (input.up) targetPitch = -1.0 * pitchSpeed;
        if (input.down) targetPitch = 1.0 * pitchSpeed;
        if (input.left) targetYaw = 1.0 * yawSpeed;
        if (input.right) targetYaw = -1.0 * yawSpeed;

        // --- 2. Apply Rotations ---
        // Instead of accumulating rotation blindly, we apply local rotations
        // --- 2. Apply Rotations ---
        // Instead of accumulating rotation blindly, we apply local rotations
        if (!input.land) {
            // Pitch (X-axis)
            this.mesh.rotateX(targetPitch * delta);
            
            // Yaw (Y-axis)
            this.mesh.rotateY(targetYaw * delta);
        }

        // --- 3. Dynamic Rolling (Banking) ---
        // When turning (Yaw), we should Roll into the turn for realism
        // Target Roll angle is proportional to Yaw input
        const maxRollAngle = Math.PI / 3; // 60 degrees max bank
        const desiredRoll = -targetYaw * 0.8; // Yaw left (pos) -> Roll left (pos Z axis? No, Right Hand Rule... Z comes out. Rotate Z pos is CCW. Left bank is CCW? No Left bank is CW visually? Let's tune.)
        // Actually: RotateZ positive is tilt head left. If we yaw left (positive Y), we want to bank left (positive Z).
        
        // We use MathUtils.lerp to smoothly move current rotation.z to desiredRoll
        // However, we can't just set rotation.z if we are in arbitrary orientation (gimbal lock risk with Euler).
        // But for local Z rotation (banking) it's usually okay to just use rotateZ if we correct it back.
        
        // Better approach: Calculate the "Stability" roll
        // We want the ship's local Up vector to match the global Up (or planet Up) AS MUCH AS POSSIBLE, minus the banking offset.
        // For deep space, "Up" is just Y-axis 0,1,0.
        // But we are flying freely. 
        
        // Simple "Arcade" Banking:
        // Get current local Z rotation is tricky in Quaternion land without extraction.
        // Let's just apply a restorative Roll force to bring Z-local-rotation back to 0, PLUS the input roll.
        
        // We accumulate Roll separately or just rotateZ by the difference
        // This is the "lazy" way but works for simple flight
        
        // Calculate factor to return to level
        // Since we are using rotateX/Y/Z which are local, we can assume "level" is 0 local Z rot? 
        // No, because rotateX/Y change the frame.
        
        // "Fake" Rolling for visual effect:
        // We only change the mesh.rotation.z for the model inside the group? 
        // Ah, this.mesh IS the group.
        
        // Let's try: Apply Roll based on Input, and Apply Auto-Level if no input.
        if (targetYaw !== 0) {
            // Banking INTO the turn
            // If turning LEFT (Pos Yaw), we want to Roll LEFT (Pos Z)
            this.mesh.rotateZ(targetYaw * delta * 0.5); 
        } else {
            // Auto level Z (Damping)
            // We need to know "what is level". 
            // In Open Space, let's just decay local Z rotation? 
            // We can't easily know "local Z amount" from just the quaternion/matrix without decomposing.
            // But we can peek at the rotation.z (Euler) IF order is YXZ or similar. Default is XYZ.
            
            // This is the hacky stabilization that works "okay" for basic prototypes
            // A better way is to construct a LookAt matrix.
        }

        // --- STABILIZED FLIGHT LOGIC ---
        // Let's ignore complex Quaternion math for a second and fix the "spinning" issue.
        // The issue was NO DAMPING.
        // So we implemented direct mapping from Input -> Rotation Speed.
        // If Mouse is centered (input=0), targetYaw=0, so rotateY(0) -> No Spinning.
        // This alone should fix the "always spinning" issue.
        
        // Improve Banking:
        // Let's use a child mesh for banking if possible? No, we transform the whole group.
        // Let's add a "Roll Correction" step.
        // We want the ship's Local X axis to be generally "horizontal" relative to... nothing in space.
        // Okay, just let the User control Roll manually if they want? Or just Auto-bank.
        
        // Implemented: Auto-bank visual only?
        // Let's stick to: Yaw input causes Roll. 
        // And we strictly LIMIT the total roll?
        // It's hard to limit roll with accumulated rotations.
        
        // For this iteration, let's just use the Input-Direct-To-Rotate logic (Rate Control)
        // This stops the "infinite spin after key up" because key up = 0 input.
        
        // Also add manual Roll keys if needed, e.g. Q/E. None defined yet.


        this.mesh.translateZ(-this.speed);

        // --- Planet Interaction (Gravity/Landing) ---
        if (planet) {
            const distanceToCenter = this.mesh.position.distanceTo(planet.mesh.position);
            const surfaceRadius = planet.getSurfaceHeight(this.mesh.position);
            
            // Vertical Landing Mode (Manual Descent)
            if (input.land) {
                // Move towards planet center
                const gravityVec = planet.getGravityVector(this.mesh.position); // Points to center
                // Apply descent speed
                this.mesh.position.add(gravityVec.multiplyScalar(delta * 10.0)); // Descent speed
                
                // Auto-level ship to be parallel to ground
                // Up vector = -Gravity Vector (Surface Normal)
                const targetUp = gravityVec.clone().negate();
                
                // We calculate a target rotation that keeps the nose pointing roughly the same horizon direction,
                // but aligns the local Y axis with the global Up (TargetUp).
                
                // Get current forward vector
                const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.mesh.quaternion);
                
                // Project forward vector onto the plane defined by targetUp to get a stable "Horizon Heading"
                // v_projected = v - (v . n) * n
                const projectionFactor = forward.dot(targetUp);
                const horizonForward = forward.clone().sub(targetUp.clone().multiplyScalar(projectionFactor)).normalize();
                
                // Handle singularity: If we are looking straight down/up, horizonForward is zero length (or close to it)
                // In that case, keep current forward (it will be corrected by Up alignment anyway, might spin a bit but better than NaN)
                if (horizonForward.lengthSq() < 0.001) {
                    horizonForward.copy(forward);
                }

                // Create a dummy object to help us calculate the target rotation easily (Three.js LookAt helper)
                // We can't use this.mesh.lookAt directly because it snaps instantly.
                const dummy = new THREE.Object3D();
                dummy.position.copy(this.mesh.position);
                
                // We want the dummy to look at a point in the distance along the Horizon Forward...
                // AND we set the dummy.up to be our Target Surface Normal.
                dummy.up.copy(targetUp);
                dummy.lookAt(this.mesh.position.clone().add(horizonForward));
                
                // Now dummy.quaternion is our target orientation (Aligned to surface, keeping heading)
                this.mesh.quaternion.slerp(dummy.quaternion, delta * 5.0); // Faster alignment speed for stability speed
                
                // Decelerate forward speed while landing
                this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 2.0);
                // Mark as landed when close enough (handled later in collision check)
                this.landed = true;
            }

            // Vertical Takeoff Mode (Manual Ascent)
            if (input.takeoff) {
                 const gravityVec = planet.getGravityVector(this.mesh.position); // Points to center
                 const upVec = gravityVec.negate();
                 // Apply ascent speed
                 this.mesh.position.add(upVec.multiplyScalar(delta * 15.0));
                 // Reset landed flag
                 this.landed = false;
            }

            // Check if we are close to surface (Landing / Collision prevention)
            if (distanceToCenter < surfaceRadius + 1.0) {
                // Determine direction away from planet center
                const upVector = this.mesh.position.clone().sub(planet.mesh.position).normalize();
                
                // Force position to be at surface
                const newPos = planet.mesh.position.clone().add(upVector.multiplyScalar(surfaceRadius + 1.0));
                this.mesh.position.copy(newPos);
                
                // Align ship to be parallel to surface (simple gravity alignment)
                // We want the ship's 'up' to match the planet's surface normal (which is 'upVector' for a sphere)
                // We use quaternion slerp for smooth transition if needed, but here we can just lookAt mechanism or quaternion from unit vectors
                
                // Create a target quaternion where "Map Up" is "Planet Up"
                // This is a bit complex for a simple update, so we'll do a simple "push" logic
                // Avoid sinking:
                // Avoid sinking:
                // Collision / Ground Interaction Logic
                
                // If attempting to takeoff vertically (Key X) or Forward (Key W), allow it
                if (input.takeoff) {
                    // Vertical Takeoff: Push ship UP away from planet
                    const liftSpeed = 20.0;
                    this.mesh.position.add(upVector.multiplyScalar(delta * liftSpeed));
                    // Also slight forward speed to help
                    this.speed = Math.max(this.speed, 2.0);
                }
                else if (input.forward) {
                    // Forward Takeoff: Allow movement, standard flight physics will pitch up if user pulls up
                } 
                else if (input.land) {
                     // Actively landing: Force stop
                     this.speed = 0;
                }
                else if (Math.abs(this.speed) > 0.1) {
                   // Gliding / Sliding friction
                   this.speed *= 0.95; // Stronger friction on ground
                } 
                else {
                   // Parked / Complete Stop
                   this.speed = 0;
                }
            }
        }
    }
}
