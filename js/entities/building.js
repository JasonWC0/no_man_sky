// building.js
import * as THREE from 'three';

export class Building {
    constructor(scene, type = 'cube') {
        this.scene = scene;
        this.type = type;
        this.mesh = this.createMesh(type);
    }

    createMesh(type) {
        let geometry, material;
        switch (type) {
            case 'cube':
                geometry = new THREE.BoxGeometry(10, 10, 10);
                material = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.5 });
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(5, 5, 20, 16);
                material = new THREE.MeshStandardMaterial({ color: 0xaa4444, roughness: 0.7 });
                break;
            default:
                geometry = new THREE.SphereGeometry(5, 16, 16);
                material = new THREE.MeshStandardMaterial({ color: 0x4444aa });
        }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
    }

    place(position, normal) {
        this.mesh.position.copy(position);
        
        // Align with surface normal
        const up = new THREE.Vector3(0, 1, 0);
        this.mesh.quaternion.setFromUnitVectors(up, normal);
        
        this.scene.add(this.mesh);
    }
}
