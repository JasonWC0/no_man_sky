// buildingUI.js
import { Building } from '../entities/building.js';

export class BuildingUI {
    constructor(scene, camera, planetManager) {
        this.scene = scene;
        this.camera = camera;
        this.planetManager = planetManager;
        this.active = false;
        this.selectedType = 'cube';
        this.buildings = [];

        this.createUI();
        this.setupEventListeners();
    }

    createUI() {
        const div = document.createElement('div');
        div.id = 'building-ui';
        div.style.position = 'absolute';
        div.style.top = '20px';
        div.style.right = '20px';
        div.style.padding = '10px';
        div.style.background = 'rgba(0, 0, 0, 0.7)';
        div.style.color = 'white';
        div.style.fontFamily = 'Arial, sans-serif';
        div.style.borderRadius = '8px';
        div.style.display = 'none';
        div.innerHTML = `
            <h3>Building Mode</h3>
            <p>Press 'B' to toggle</p>
            <button onclick="window.setBuildingType('cube')">Cube</button>
            <button onclick="window.setBuildingType('cylinder')">Cylinder</button>
            <p>Click to place</p>
        `;
        document.body.appendChild(div);

        window.setBuildingType = (type) => {
            this.selectedType = type;
            console.log('Selected building type:', type);
        };
    }

    setupEventListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyB') {
                this.toggle();
            }
        });

        window.addEventListener('mousedown', (e) => {
            if (this.active) {
                this.placeBuilding();
            }
        });
    }

    toggle() {
        this.active = !this.active;
        document.getElementById('building-ui').style.display = this.active ? 'block' : 'none';
    }

    placeBuilding() {
        const raycaster = new THREE.Raycaster();
        // Mouse is always centered for this prototype (since we usually have a crosshair or similar)
        // Or we use the player's position if they are centered.
        // Let's assume placement in front of the camera/player.
        
        const currentPlanet = this.planetManager.getCurrentPlanet();
        if (!currentPlanet) return;

        // For simplicity, let's place it at the point the camera is looking at on the planet surface.
        // We shooting a ray from camera center.
        raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
        
        const avoids = [currentPlanet.mesh];
        const intersects = raycaster.intersectObjects(avoids);

        if (intersects.length > 0) {
            const hit = intersects[0];
            const building = new Building(this.scene, this.selectedType);
            building.place(hit.point, hit.face.normal.clone().transformDirection(currentPlanet.mesh.matrixWorld));
            this.buildings.push(building);
            console.log('Building placed at:', hit.point);
        }
    }
}
