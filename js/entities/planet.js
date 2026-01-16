import * as THREE from 'three';
import { SimplexNoise } from '../utils/noise.js';

export class Planet {
    constructor(radius = 10, detail = 50) {
        this.radius = radius;
        this.detail = detail;
        this.noise = new SimplexNoise();
        
        // Use SphereGeometry for large scale planets with controllable segments
        this.geometry = new THREE.SphereGeometry(radius, detail, detail);
        
        // Material that uses vertex colors
        this.material = new THREE.MeshStandardMaterial({
            flatShading: true,
            vertexColors: true,
            roughness: 0.8,
            metalness: 0.1
        });

        this.mesh = new THREE.Mesh(this.geometry, this.material);
        
        this.generateTerrain();
    }

    generateTerrain() {
        const positionAttribute = this.geometry.attributes.position;
        const colorAttribute = new THREE.BufferAttribute(new Float32Array(positionAttribute.count * 3), 3);
        
        // Settings for noise
        // Adjusted for larger scale planets
        const noiseScale = 0.002; 
        const heightMultiplier = 60.0;
        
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
            let height = 0;
            if (noiseVal > 0) {
                height = noiseVal * heightMultiplier;
            } else {
                 // Slight depression for oceans
                 height = noiseVal * 0.2;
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
    }

    update(time) {
        // Optional: Rotate planet slowly
        this.mesh.rotation.y = time * 0.05;
    }

    getGravityVector(position) {
        // Returns normalized vector pointing to planet center
        return this.mesh.position.clone().sub(position).normalize();
    }

    getSurfaceHeight(position) {
        // For now, approximate with radius + max terrain height
        // In a real implementation, we would raycast or sample noise at that position
        // The noise heightMultiplier is 2.5, radius is this.radius
        // We'll return a safe distance slightly above max terrain
        return this.radius + 2.5;
    }
}
