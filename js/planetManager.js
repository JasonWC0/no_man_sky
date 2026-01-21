// PlanetManager.js
// Manages loading, switching, and unloading of planets for interstellar travel.
import { Planet } from './entities/planet.js';

export class PlanetManager {
  constructor(scene) {
    this.scene = scene;
    this.planets = [];
    this.currentPlanet = null;
  }

  // Load a new planet with given radius and detail, and optional position.
  loadPlanet(radius = 2000, detail = 128, position = new THREE.Vector3(0, 0, 0)) {
    const planet = new Planet(radius, detail);
    planet.mesh.position.copy(position);
    this.scene.add(planet.mesh);
    this.planets.push(planet);
    // If no current planet, set this as active.
    if (!this.currentPlanet) this.currentPlanet = planet;
    return planet;
  }

  // Switch active planet; hides previous and shows new.
  switchPlanet(index) {
    if (index < 0 || index >= this.planets.length) return;
    if (this.currentPlanet) {
      this.currentPlanet.mesh.visible = false;
    }
    this.currentPlanet = this.planets[index];
    this.currentPlanet.mesh.visible = true;
  }

  getCurrentPlanet() {
    return this.currentPlanet;
  }

  // Simple cleanup: remove all planets from scene.
  clearAll() {
    this.planets.forEach(p => {
      this.scene.remove(p.mesh);
    });
    this.planets = [];
    this.currentPlanet = null;
  }
}
