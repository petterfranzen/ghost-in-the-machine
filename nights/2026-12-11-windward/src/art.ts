// Every mesh in Windward, built from primitives and vertex colours — nothing
// loads from the network at runtime, so a committed dist/ is the whole game.
//
// The look is a bright low-poly coast: flat-shaded hills, pastel sky, warm
// light. Where a mesh has to line up with the physics it reads heightAt(),
// the same function the flight model uses.

import * as THREE from 'three';
import { heightAt, groundColour, ISLAND_RADIUS } from './terrain.ts';
import { mulberry32 } from './rng.ts';
import { thermalCentre, type Thermal } from './course.ts';

const TERRAIN_SIZE = 4200;
const TERRAIN_SEGMENTS = 132;

export function buildSky(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: new THREE.Color(0xe4f1f6) },
      zenith: { value: new THREE.Color(0x5aa4d8) },
      ground: { value: new THREE.Color(0xbcd4c6) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform vec3 ground;
      void main() {
        float y = vDir.y;
        vec3 c = y > 0.0
          ? mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.62))
          : mix(horizon, ground, clamp(-y * 2.2, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 24, 16), mat);
  sky.renderOrder = -1;
  return sky;
}

export function buildSun(): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff7e2, fog: false });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(58, 16, 12), mat);
  sun.position.set(900, 1250, 620);
  return sun;
}

export function buildWater(): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x4a93bc,
    transparent: true,
    opacity: 0.88,
    roughness: 0.22,
    metalness: 0.0,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), mat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0;
  return sea;
}

export function buildTerrain(seed: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z, seed);
    pos.setY(i, h);
    const [r, g, b] = groundColour(x, z, h, seed);
    colours[i * 3] = r;
    colours[i * 3 + 1] = g;
    colours[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.95,
    metalness: 0,
  });
  return new THREE.Mesh(geo, mat);
}

// Trees on the grassy midslopes, placed where the ground is not too steep.
export function buildTrees(seed: number): THREE.InstancedMesh {
  const rand = mulberry32(seed ^ 0x5f3a);
  const geo = new THREE.ConeGeometry(3.6, 10, 6);
  geo.translate(0, 5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x2f6b3c, flatShading: true, roughness: 1 });
  const mesh = new THREE.InstancedMesh(geo, mat, 900);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let tries = 0; tries < 6000 && n < 900; tries += 1) {
    const x = (rand() * 2 - 1) * ISLAND_RADIUS * 0.94;
    const z = (rand() * 2 - 1) * ISLAND_RADIUS * 0.94;
    const h = heightAt(x, z, seed);
    if (h < 6 || h > 78) continue;
    const slope = Math.abs(heightAt(x + 8, z, seed) - h) + Math.abs(heightAt(x, z + 8, seed) - h);
    if (slope > 5.5) continue;
    dummy.position.set(x, h, z);
    const s = 0.7 + rand() * 0.8;
    dummy.scale.set(s, s, s);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
    n += 1;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function buildClouds(seed: number): THREE.InstancedMesh {
  const rand = mulberry32(seed ^ 0x1c9d);
  const geo = new THREE.SphereGeometry(1, 8, 6);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xf0f6fb, emissiveIntensity: 0.62, flatShading: true, roughness: 1,
  });
  const puffs = 90;
  const mesh = new THREE.InstancedMesh(geo, mat, puffs);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < puffs; i += 1) {
    const cluster = Math.floor(i / 4.5);
    const cx = Math.sin(cluster * 1.9) * (380 + cluster * 78);
    const cz = Math.cos(cluster * 1.3) * (380 + cluster * 86);
    dummy.position.set(
      cx + (rand() * 2 - 1) * 70,
      340 + rand() * 140,
      cz + (rand() * 2 - 1) * 70,
    );
    dummy.scale.set(30 + rand() * 26, 11 + rand() * 8, 26 + rand() * 20);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

// A little paper glider: a delta wing with a keel fin. Nose points +z so the
// mesh's yaw is the heading directly.
export function buildGlider(): THREE.Mesh {
  const nose = [0, 0, 2.7];
  const tail = [0, 0, -2.1];
  const ltip = [-2.4, 0.26, -1.7];
  const rtip = [2.4, 0.26, -1.7];
  const ridge = [0, 0.62, 0.22];
  const ftop = [0, 1.5, -1.85];
  const wing = [1.0, 0.98, 0.9];
  const keel = [0.95, 0.62, 0.24];
  const under = [0.88, 0.88, 0.85];
  const parts: Array<[number[][], number[]]> = [
    [[nose, ridge, ltip], wing],
    [[nose, rtip, ridge], wing],
    [[nose, ltip, rtip], under],
    [[ridge, ftop, tail], keel],
    [[ridge, tail, ftop], keel],
  ];
  const pos: number[] = [];
  const col: number[] = [];
  for (const [tris, c] of parts) {
    for (const v of tris) {
      pos.push(v[0], v[1], v[2]);
      col.push(c[0], c[1], c[2]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
    roughness: 0.42,
    emissive: 0xfff4e2,
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(1.3);
  return mesh;
}

// A column of warm air should read as a soft shaft of light, not as a tin can:
// the haze fades towards the silhouette and away at the top and bottom, so it
// never shows a hard cylindrical edge.
function columnMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffefc0) },
      uOpacity: { value: 0.26 },
    },
    vertexShader: `
      varying float vFade;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        vFade = smoothstep(0.0, 0.22, uv.y) * (1.0 - smoothstep(0.62, 1.0, uv.y));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        gl_FragColor = vec4(uColor, uOpacity * vFade * pow(facing, 1.7));
      }`,
  });
}

// Soft round sprites for the motes drifting up a column — a square point
// sprite reads as a glitch, a soft disc reads as warm air.
function moteSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
    grad.addColorStop(0.45, 'rgba(255, 240, 202, 0.5)');
    grad.addColorStop(1, 'rgba(255, 234, 190, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, 32, 0, Math.PI * 2);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function buildShadowBlob(): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ color: 0x24301f, transparent: true, opacity: 0.22, depthWrite: false });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(3.2, 18), mat);
  blob.rotation.x = -Math.PI / 2;
  return blob;
}

export function buildTower(): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xcbc3b2, flatShading: true, roughness: 0.9 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 8, 92, 8), stone);
  tower.position.y = 46;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.9, 6, 20), new THREE.MeshStandardMaterial({ color: 0xe0d8c4, flatShading: true }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 74;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffb23c, emissiveIntensity: 1.1 }),
  );
  beacon.position.y = 100;
  group.add(tower, ring, beacon);
  return group;
}

export function buildRingMesh(r: number): THREE.Mesh {
  const geo = new THREE.TorusGeometry(r, Math.max(1.5, r * 0.055), 8, 48);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd98a,
    emissive: 0xff9e2c,
    emissiveIntensity: 0.55,
    roughness: 0.45,
    metalness: 0,
  });
  return new THREE.Mesh(geo, mat);
}

// A column of warm air: a faint cone of light plus drifting motes, so the lift
// is something the player can see and aim at.
export class ThermalColumn {
  private readonly points: THREE.Points;
  private readonly shell: THREE.Mesh;
  private readonly offsets: Float32Array;
  private readonly speeds: Float32Array;
  private readonly n = 34;

  constructor(private readonly thermal: Thermal) {
    const h = thermal.y1 - thermal.y0;
    const pos = new Float32Array(this.n * 3);
    this.offsets = new Float32Array(this.n);
    this.speeds = new Float32Array(this.n);
    const rand = mulberry32(Math.floor(thermal.phase * 1000) ^ 0x77);
    for (let i = 0; i < this.n; i += 1) {
      this.offsets[i] = rand();
      this.speeds[i] = 0.10 + rand() * 0.14;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff2cf, size: 7, map: moteSprite(), transparent: true, opacity: 0.8,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.shell = new THREE.Mesh(new THREE.CylinderGeometry(thermal.r * 0.8, thermal.r * 0.66, h, 20, 1, true), columnMaterial());
    this.shell.position.y = thermal.y0 + h / 2;
  }

  addTo(scene: THREE.Scene): void {
    scene.add(this.points, this.shell);
  }

  removeFrom(scene: THREE.Scene): void {
    scene.remove(this.points, this.shell);
  }

  update(time: number, dt: number): void {
    const c = thermalCentre(this.thermal, time);
    const h = this.thermal.y1 - this.thermal.y0;
    this.shell.position.x = c.x;
    this.shell.position.z = c.z;
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i += 1) {
      this.offsets[i] = (this.offsets[i] + this.speeds[i] * dt) % 1;
      const t = this.offsets[i];
      const radius = this.thermal.r * (0.25 + 0.62 * ((i * 37) % 100) / 100);
      const angle = i * 2.399 + t * 6.2;
      pos.setXYZ(i, c.x + Math.cos(angle) * radius, this.thermal.y0 + t * h, c.z + Math.sin(angle) * radius);
    }
    pos.needsUpdate = true;
  }
}
