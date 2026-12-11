// The world: three.js scene, the chase camera, and the one update() that
// moves everything to match the flight model. The camera follows the glider's
// heading and leans into its bank, so a turn reads before the HUD says so.

import * as THREE from 'three';
import { heightAt } from './terrain.ts';
import type { Course } from './course.ts';
import type { Flight } from './flight.ts';
import {
  buildSky, buildSun, buildWater, buildTerrain, buildTrees, buildClouds,
  buildGlider, buildShadowBlob, buildTower, buildRingMesh, ThermalColumn,
} from './art.ts';

const Z_AXIS = new THREE.Vector3(0, 0, 1);

export class World {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  private readonly glider = buildGlider();
  private readonly shadow = buildShadowBlob();
  private readonly tower = buildTower();
  private rings: THREE.Mesh[] = [];
  private columns: ThermalColumn[] = [];
  private reduced = false;
  private readonly forward = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private roll = 0;

  constructor(canvas: HTMLCanvasElement, private course: Course) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.5, 5000);

    this.scene.fog = new THREE.Fog(0xd8ecf4, 620, 2300);
    this.scene.add(buildSky(), buildSun(), buildWater());
    this.scene.add(buildTerrain(course.terrainSeed));
    this.scene.add(buildTrees(course.terrainSeed));
    this.scene.add(buildClouds(course.terrainSeed));
    this.scene.add(this.glider, this.shadow);
    const hemi = new THREE.HemisphereLight(0xdff0ff, 0x5d7f42, 1.15);
    const sun = new THREE.DirectionalLight(0xfff2d6, 2.1);
    sun.position.set(0.5, 1, 0.35).normalize().multiplyScalar(600);
    this.scene.add(hemi, sun);
    this.setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.setCourse(course);
  }

  setReduced(reduced: boolean): void {
    this.reduced = reduced;
  }

  setCourse(course: Course): void {
    this.course = course;
    for (const r of this.rings) this.scene.remove(r);
    for (const c of this.columns) c.removeFrom(this.scene);
    this.rings = course.rings.map((ring, i) => {
      const mesh = buildRingMesh(ring.r);
      mesh.position.set(ring.x, ring.y, ring.z);
      const from = i === 0 ? course.start : course.rings[i - 1];
      const dir = Z_AXIS.clone();
      dir.set(ring.x - from.x, ring.y - from.y, ring.z - from.z).normalize();
      mesh.quaternion.setFromUnitVectors(Z_AXIS, dir.lengthSq() ? dir : Z_AXIS.clone());
      this.scene.add(mesh);
      return mesh;
    });
    this.columns = course.thermals.map((t) => {
      const col = new ThermalColumn(t);
      col.addTo(this.scene);
      return col;
    });
    this.tower.position.set(course.tower.x, course.tower.y, course.tower.z);
    this.scene.add(this.tower);
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, flight: Flight): void {
    const g = flight.glider;
    this.glider.position.set(g.x, g.y, g.z);
    this.glider.rotation.set(-g.pitch, g.heading, g.bank, 'YXZ');
    const ground = heightAt(g.x, g.z, this.course.terrainSeed);
    this.shadow.position.set(g.x, Math.max(ground, 0) + 0.4, g.z);
    const drop = Math.max(0.15, Math.min(1, (g.y - ground) / 120));
    this.shadow.scale.setScalar(0.6 + drop);

    this.forward.set(Math.sin(g.heading), 0, Math.cos(g.heading));
    // The camera sits a fixed distance behind the wing: a chase view that can
    // never lose the glider, however hard the turn.
    this.camera.position.set(g.x - this.forward.x * 20, g.y + 6.2, g.z - this.forward.z * 20);

    const ring = flight.nextRing;
    this.look.set(g.x + this.forward.x * 26, g.y + 5.4 + (this.reduced ? 0 : g.bank * 2), g.z + this.forward.z * 26);
    if (ring) this.look.lerp(new THREE.Vector3(ring.x, ring.y, ring.z), 0.28);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.look);
    if (!this.reduced) {
      this.roll += (g.bank * 0.28 - this.roll) * Math.min(1, dt * 6);
      this.camera.rotateZ(this.roll);
    }
  }

  updateCourse(dt: number, flight: Flight, time: number): void {
    for (let i = 0; i < this.rings.length; i += 1) {
      const mesh = this.rings[i];
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const isNext = i === flight.passed && flight.state === 'flying';
      const done = i < flight.passed;
      mat.emissiveIntensity = done ? 0.06 : isNext ? 0.9 + Math.sin(time * 3.2) * 0.25 : 0.4;
      mesh.scale.setScalar(isNext && !this.reduced ? 1 + Math.sin(time * 3.2) * 0.03 : 1);
      mat.color.setHex(done ? 0xa9b0a2 : 0xffd98a);
    }
    for (const col of this.columns) col.update(time, dt);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
