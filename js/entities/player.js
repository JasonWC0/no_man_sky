// player.js
// Simple player avatar that walks on a planet surface after landing.
import * as THREE from 'three';

export class Player {
  constructor(scene, planet) {
    this.scene = scene;
    this.planet = planet;
    // Simple representation: a small sphere
    const geometry = new THREE.SphereGeometry(5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ color: 0xffd700 }); // gold
    this.mesh = new THREE.Mesh(geometry, material);
    // Start at a point on the planet surface (e.g., above north pole)
    const startPos = new THREE.Vector3(0, planet.radius + 5, 0);
    this.mesh.position.copy(startPos);
    this.scene.add(this.mesh);
    this.speed = 30; // units per second
  }

  update(input, delta) {
    // Compute surface normal at current position
    const normal = this.mesh.position.clone().sub(this.planet.mesh.position).normalize();
    // Compute tangent vectors
    const up = new THREE.Vector3(0, 1, 0);
    let right = new THREE.Vector3().crossVectors(normal, up);
    if (right.lengthSq() < 0.0001) {
      // At poles, choose arbitrary right
      right = new THREE.Vector3(1, 0, 0);
    }
    right.normalize();
    const forward = new THREE.Vector3().crossVectors(right, normal).normalize();

    const move = new THREE.Vector3();
    if (input.forward) move.add(forward);
    if (input.backward) move.sub(forward);
    if (input.left) move.sub(right);
    if (input.right) move.add(right);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(this.speed * delta);
      this.mesh.position.add(move);
      // Keep on surface
      const surfaceY = this.planet.getSurfaceHeight(this.mesh.position);
      const dir = this.mesh.position.clone().sub(this.planet.mesh.position).normalize();
      this.mesh.position.copy(this.planet.mesh.position.clone().add(dir.multiplyScalar(surfaceY + 5)));
    }
    // Simple creature interaction: log when close to a creature
    this.planet.mesh.children.forEach(child => {
      if (child.userData && child.userData.type === 'creature') {
        const dist = child.position.distanceTo(this.mesh.position);
        if (dist < 10) {
          console.log('Player near creature');
        }
      }
    });
  }
}
