/* Lightweight 3D sparkle, jump-puff, and confetti particle manager. */
import * as THREE from '../vendor/three.module.min.js';

const SPARKLE_COLORS = ['#ffe14a', '#ff7ab8', '#49d6ff', '#a97bff', '#6ee798', '#ffffff'];
const CONFETTI_COLORS = ['#ff5d8f', '#ffe14a', '#49d6ff', '#6ee798', '#a97bff', '#ff8a3d'];

export class ParticleSystem {
  constructor(parent) {
    this.group = new THREE.Group();
    this.items = [];
    this.sphereGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.puffGeo = new THREE.SphereGeometry(0.13, 8, 6);
    this.confettiGeo = new THREE.BoxGeometry(0.16, 0.02, 0.1);
    parent.add(this.group);
  }

  sparkle(x, y, z, count = 14) {
    for (let i = 0; i < count; i++) {
      const color = SPARKLE_COLORS[i % SPARKLE_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.sphereGeo, mat);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.4;
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 2.2 + Math.random() * 2.6,
        vz: Math.sin(a) * spd,
        grav: -5.8,
        spin: (Math.random() - 0.5) * 9,
        age: 0,
        life: 0.55 + Math.random() * 0.3
      });
    }
  }

  jumpPuff(x, y, z) {
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.78 });
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      const a = (i / 8) * Math.PI * 2;
      mesh.position.set(x + Math.cos(a) * 0.18, y + 0.08, z + Math.sin(a) * 0.18);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * 1.15,
        vy: 0.55 + Math.random() * 0.4,
        vz: Math.sin(a) * 1.15,
        grav: -0.9,
        spin: 2,
        age: 0,
        life: 0.38
      });
    }
  }

  confetti(x, y, z, count = 48) {
    for (let i = 0; i < count; i++) {
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.8;
      mesh.position.set(x + (Math.random() - 0.5) * 1.2, y + Math.random() * 0.8, z + (Math.random() - 0.5) * 1.2);
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 4.2 + Math.random() * 3.8,
        vz: Math.sin(a) * spd,
        grav: -4.4,
        spin: (Math.random() - 0.5) * 11,
        age: 0,
        life: 1.5 + Math.random() * 0.8
      });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.group.remove(p.mesh);
        p.mat.dispose();
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      const t = 1 - p.age / p.life;
      p.mat.opacity = t;
      p.mesh.scale.setScalar(0.35 + t * 0.75);
    }
  }

  clear() {
    for (const p of this.items) {
      this.group.remove(p.mesh);
      p.mat.dispose();
    }
    this.items.length = 0;
  }
}
