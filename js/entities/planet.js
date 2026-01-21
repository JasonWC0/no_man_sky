
import * as THREE from 'three';
import { SimplexNoise } from '../utils/noise.js';

export class Planet {
    // Terrain generation parameters
    static NOISE_SCALE = 0.002;
    static HEIGHT_MULTIPLIER = 60.0;
    static SEA_LEVEL_MULTIPLIER = 0.2;

    constructor(radius = 10, detail = 50) {
        this.radius = radius;
        this.detail = detail;
        this.noise = new SimplexNoise();

        // Use SphereGeometry for large scale planets with controllable segments
        this.geometry = new THREE.SphereGeometry(radius, detail, detail);
        // Use class constants for terrain calculations
        this.noiseScale = Planet.NOISE_SCALE;
        this.heightMultiplier = Planet.HEIGHT_MULTIPLIER;
        this.seaLevelMultiplier = Planet.SEA_LEVEL_MULTIPLIER;
        
        // Material that uses vertex colors
        this.material = new THREE.MeshStandardMaterial({
            flatShading: true,
            vertexColors: true,
            roughness: 0.8,
            metalness: 0.1
        });

        this.mesh = new THREE.Mesh(this.geometry, this.material);
        
        this.generateTerrain();
        this.generateEnvironment();
    }

    generateEnvironment() {
        // We'll use InstancedMesh for performance
        // 1. Trees (Cones)
        const treeCount = 1000;
        const treeGeo = new THREE.ConeGeometry(2, 10, 8);
        const treeMat = new THREE.MeshStandardMaterial({ color: 0x2d5a27, flatShading: true });
        const treeMesh = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
        
        // 2. Rocks (Icosahedrons)
        const rockCount = 500;
        const rockGeo = new THREE.IcosahedronGeometry(3, 0);
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a7a7a, flatShading: true });
        const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);

        const dummy = new THREE.Object3D();
        let treesPlaced = 0;
        let rocksPlaced = 0;

        // Try to place objects
        for (let i = 0; i < 5000; i++) { // Max attempts
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * Math.PI;
            
            const dir = new THREE.Vector3(
                Math.sin(theta) * Math.cos(phi),
                Math.cos(theta),
                Math.sin(theta) * Math.sin(phi)
            );

            const noiseVal =
                this.noise.noise3d(dir.x * this.noiseScale, dir.y * this.noiseScale, dir.z * this.noiseScale) * 1.0 +
                this.noise.noise3d(dir.x * this.noiseScale * 2, dir.y * this.noiseScale * 2, dir.z * this.noiseScale * 2) * 0.5;

            // Only place on land (matching grass/forest colors)
            if (noiseVal > 0.05 && noiseVal < 0.6) {
                const height = noiseVal * this.heightMultiplier;
                const pos = dir.clone().multiplyScalar(this.radius + height);

                dummy.position.copy(pos);
                // Align with normal (outward vector)
                dummy.lookAt(pos.clone().add(dir));
                dummy.rotateX(Math.PI / 2); // Cone stands on base
                
                if (treesPlaced < treeCount && Math.random() > 0.3) {
                    dummy.scale.setScalar(0.5 + Math.random() * 1.0);
                    dummy.updateMatrix();
                    treeMesh.setMatrixAt(treesPlaced++, dummy.matrix);
                } else if (rocksPlaced < rockCount) {
                    dummy.scale.set(0.5 + Math.random(), 0.5 + Math.random(), 0.5 + Math.random());
                    dummy.updateMatrix();
                    rockMesh.setMatrixAt(rocksPlaced++, dummy.matrix);
                }
            }

            if (treesPlaced >= treeCount && rocksPlaced >= rockCount) break;
        }

        treeMesh.instanceMatrix.needsUpdate = true;
        rockMesh.instanceMatrix.needsUpdate = true;
        
        this.mesh.add(treeMesh);
        this.mesh.add(rockMesh);
    }

    generateTerrain() {
        const positionAttribute = this.geometry.attributes.position;
        const colorAttribute = new THREE.BufferAttribute(new Float32Array(positionAttribute.count * 3), 3);
        
        // Settings for noise
        // Adjusted for larger scale planets
        const noiseScale = this.noiseScale; 
        const heightMultiplier = this.heightMultiplier;
        
        const colors = {
            deepWater: new THREE.Color(0x000055),
            water: new THREE.Color(0x0000ff),
            sand: new THREE.Color(0xd2b48c),
            grass: new THREE.Color(0x228b22),
            forest: new THREE.Color(0x006400),
            rock: new THREE.Color(0x808080),
            snow: new THREE.Color(0xffffff)
        };

        const v = new THREE.Vector3();

        for (let i = 0; i < positionAttribute.count; i++) {
            v.fromBufferAttribute(positionAttribute, i);
            
            // Calculate noise value for this vertex
            // We normalize the position vector to get direction, then scale by noiseScale
            // But for simple sphere, we can just use position directly if radius is constant base
            
            let noiseVal = 0;
            // Fractal Brownian Motion (simple 2 octaves)
            noiseVal += this.noise.noise3d(v.x * noiseScale, v.y * noiseScale, v.z * noiseScale) * 1.0;
            noiseVal += this.noise.noise3d(v.x * noiseScale * 2, v.y * noiseScale * 2, v.z * noiseScale * 2) * 0.5;
            
            // Normalize noise roughly to -1 to 1 range (it varies)
            
            // Height deformation
            // Only raise terrain if noise is positive (continents)
            let height;
            if (noiseVal > 0) {
                height = noiseVal * heightMultiplier;
            } else {
                 // Slight depression for oceans
                 height = noiseVal * this.seaLevelMultiplier;
            }

            // Apply height to vertex
            // We need to move along the normal (which for a spehre is the normalized position)
            const normal = v.clone().normalize();
            const newPos = normal.multiplyScalar(this.radius + height);
            
            positionAttribute.setXYZ(i, newPos.x, newPos.y, newPos.z);
            
            // Determine Color based on height (normalized roughly)
            // height varies roughly from -1 to 2.5+
            
            let finalColor;
            
            if (height < -0.2) finalColor = colors.deepWater;
            else if (height < 0.1) finalColor = colors.water;
            else if (height < 0.3) finalColor = colors.sand;
            else if (height < 1.0) finalColor = colors.grass;
            else if (height < 1.8) finalColor = colors.forest;
            else if (height < 2.5) finalColor = colors.rock;
            else finalColor = colors.snow;

            colorAttribute.setXYZ(i, finalColor.r, finalColor.g, finalColor.b);
        }
        
        this.geometry.setAttribute('color', colorAttribute);
        
        // Recompute normals for lighting to look correct with new geometry
        this.geometry.computeVertexNormals();
        
        // Update attributes
        positionAttribute.needsUpdate = true;
        colorAttribute.needsUpdate = true;
    };

    update(time) {
        // Optional: Rotate planet slowly
        this.mesh.rotation.y = time * 0.05;
    }

    getGravityVector(position) {
        // Returns normalized vector pointing to planet center
        return this.mesh.position.clone().sub(position).normalize();
    }

    getSurfaceHeight(position) {
        // Compute surface height based on direction using the same noise parameters as terrain generation
        // The provided change for this line was syntactically incorrect and incomplete.
        // To maintain a syntactically correct file, the original line is kept.
        const dir = position.clone().sub(this.mesh.position).normalize();
        const terrainHeight = this.computeHeightAtDirection(dir);
        return this.radius + terrainHeight;
    }


    /**
     * Compute terrain height at a given direction vector from planet center.
     * Uses the same noise parameters as generateTerrain.
     * @param {THREE.Vector3} dir Normalized direction vector.
     * @returns {number} Height offset from base radius.
     */
    computeHeightAtDirection(dir) {
        const noiseVal =
            this.noise.noise3d(dir.x * this.noiseScale, dir.y * this.noiseScale, dir.z * this.noiseScale) * 1.0 +
            this.noise.noise3d(dir.x * this.noiseScale * 2, dir.y * this.noiseScale * 2, dir.z * this.noiseScale * 2) * 0.5;
        if (noiseVal > 0) {
            return noiseVal * this.heightMultiplier;
        } else {
            return noiseVal * this.seaLevelMultiplier;
        }
    }
    // Spawn simple creature placeholders on the planet surface
    spawnCreatures(count = 5) {
        // Simple creature: a small sphere with random color
        for (let i = 0; i < count; i++) {
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * Math.PI;
            const radius = this.radius + 1; // Slightly above surface
            const x = radius * Math.sin(theta) * Math.cos(phi);
            const y = radius * Math.cos(theta);
            const z = radius * Math.sin(theta) * Math.sin(phi);
            const creatureGeo = new THREE.SphereGeometry(5, 8, 8);
            const creatureMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.8, 0.5) });
            const creature = new THREE.Mesh(creatureGeo, creatureMat);
            creature.position.set(x, y, z);
            // Simple upward normal alignment
            creature.lookAt(this.mesh.position);
            // Tag for interaction
            creature.userData = { type: 'creature' };
            this.mesh.add(creature);
        }
    }
}
