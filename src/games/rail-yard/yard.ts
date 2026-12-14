import * as THREE from "three";
import { districts } from "./districts";

const scenery = ["track", "depot", "signal", "tower", "shade", "foundry", "trestle", "pine", "windmill", "basalt"];
const limit = 256;

// Shared miniature set. Box parts are in metres; the illustrated facades
// are separate cutouts, so only their front faces carry the painted detail.
// One draw call per finish, regardless of the size of the horde.
export class Yard {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(60, 1, .08, 95);
  private readonly box = new THREE.BoxGeometry();
  private readonly panel = new THREE.PlaneGeometry();
  private readonly part = new THREE.Object3D();
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly batches = new Map<string, THREE.InstancedMesh>();
  private width = 0;
  private height = 0;
  private span = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.scene.fog = new THREE.Fog(0x9f5738, 16, 65);
  }

  async load(slug: string, art: readonly string[]) {
    const loader = new THREE.TextureLoader();
    await Promise.all([...scenery, ...art].map(async name => {
      const folder = scenery.includes(name) ? "rail-yard" : slug;
      const texture = await loader.loadAsync(`/assets/games/${folder}/${name}.svg`);
      if (this.disposed) return texture.dispose();
      texture.colorSpace = THREE.SRGBColorSpace;
      if (name === "track") {
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.y = 16;
        texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      }
      this.textures.set(name, texture);
    }));
  }

  get aspect() { return this.width / this.height; }

  resize(width: number, height: number) {
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.span = 0;
  }

  private place(key: string, flat: boolean, x: number, y: number, z: number,
    w: number, h: number, d: number, pitch: number, yaw: number, roll: number) {
    let batch = this.batches.get(key);
    if (!batch) {
      const map = this.textures.get(key);
      const shadow = key === "shade";
      const material = new THREE.MeshBasicMaterial({
        color: map ? 0xffffff : key, map: map ?? null, alphaTest: map ? .4 : 0,
        transparent: shadow, opacity: shadow ? .5 : 1, depthWrite: !shadow,
      });
      batch = new THREE.InstancedMesh(flat ? this.panel : this.box, material, limit);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.frustumCulled = false;
      batch.count = 0;
      this.batches.set(key, batch);
      this.scene.add(batch);
    }
    this.part.position.set(x, y, -z);
    this.part.scale.set(w, h, d);
    this.part.rotation.set(pitch, yaw, roll);
    this.part.updateMatrix();
    batch.setMatrixAt(batch.count++, this.part.matrix);
  }

  block(color: string, x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0, yaw = 0, roll = 0) {
    this.place(color, false, x, y, z, w, h, d, pitch, yaw, roll);
  }

  decal(name: string, x: number, y: number, z: number, w: number, h: number, yaw = 0, roll = 0, pitch = 0) {
    this.place(name, true, x, y, z, w, h, 1, pitch, yaw, roll);
  }

  shadow(x: number, z: number, w: number, depth: number) {
    this.decal("shade", x, .018, z, w, depth, 0, 0, -Math.PI / 2);
  }

  begin(x: number, eye: number, span: number, horizon: number, distance: number, district: number) {
    for (const batch of this.batches.values()) batch.count = 0;
    if (this.span !== span) {
      this.span = span;
      this.camera.fov = 2 * Math.atan(span / 2) * 180 / Math.PI;
      this.camera.setViewOffset(this.width, this.height, 0, (.5 - horizon) * this.height, this.width, this.height);
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(x, eye, 0);
    this.scene.fog!.color.setHex(districts[district].fog);
    this.block(districts[district].ground, 0, -.12, 41, 164, .2, 90);
    this.textures.get("track")!.offset.y = distance / 5.6;
    for (const lane of [-2.8, 0, 2.8]) {
      this.decal("track", lane, 0, 42, 2.8, 89.6, 0, 0, -Math.PI / 2);
    }
    for (const side of [-1, 1]) {
      this.block("#4a3024", 6.1 * side, .15, 39, 2.1, .34, 84);
      this.block("#cd9059", 5.16 * side, .33, 39, .18, .04, 84);
    }
    // The runner passes repeating 48 m station blocks. Recycling happens
    // behind the camera or past the fog plane, never inside the play area.
    const offset = distance % 48;
    for (let i = -1; i <= 2; ++i) {
      const start = 48 * i - offset;
      if (district === 3 || district === 4) {
        this.pass(start, district === 4);
        continue;
      }
      if (district === 1) {
        this.woods(start);
        continue;
      }
      if (district === 2) {
        this.mill(start);
      } else {
        this.station(-1, start + 13, 5.7);
        this.station(1, start + 18, 4.6);
        this.station(-1, start + 38, 3.8);
        this.station(1, start + 45, 6.4);
        if (start + 24 > 0) this.decal("tower", -7.8, 6.4, start + 24, 6.4, 12.8);
        if (start + 31 > 0) this.decal("tower", 9.6, 5, start + 31, 5, 10);
      }
      for (let j = 0; j < 4; ++j) {
        const z = start + j * 12 + 7.4;
        if (z < 0 || z > 68) continue;
        this.decal("signal", -5.55, 3.45, z, 1.85, 6.25);
        this.decal("signal", 5.55, 3.45, z + 2.6, 1.85, 6.25);
      }
    }
  }

  private pass(start: number, ember: boolean) {
    for (const side of [-1, 1]) {
      const z = start + (side === 1 ? 12 : 2);
      for (const step of [0, 12, 24, 36]) {
        const depth = z + step;
        if (depth < -2 || depth > 68) continue;
        if (ember) {
          const height = step % 24 ? 11 : 7;
          this.decal("basalt", side * 9, height / 2, depth, 8, height);
          this.block("#e95421", side * 5.5, .38, depth, 1, .1, 12);
        } else {
          if (step % 24) this.decal("windmill", side * 9.2, 6, depth, 8.5, 12);
          this.block("#61422b", side * 5.1, .86, depth, .24, 1.72, .24);
          this.block("#fff0b2", side * 5.1, 1.35, depth, .27, .44, .27);
        }
      }
    }
  }

  private woods(start: number) {
    for (let i = 0; i < 8; ++i) {
      const z = start + i * 6 + 3;
      if (z < -4 || z > 65) continue;
      const h = [11, 8, 12, 7, 9, 13, 8, 10][i];
      this.decal("pine", -7, h / 2, z, h * .46, h);
      this.decal("pine", 7.4, 10 - h / 2, z + 3, (20 - h) * .46, 20 - h);
      for (const side of [-1, 1]) {
        this.decal("pine", side * 11, 7, z + 1, 7.4, 14);
        this.block("#392a1c", side * 5, 1, z, .26, 2, .28);
        this.block("#e9a54f", side * 5, 1.82, z, .28, .22, .3);
        this.block("#664128", side * 5, 1.27, z, .19, .21, 6);
      }
    }
    for (const offset of [14, 38]) {
      const z = start + offset;
      if (z > 0 && z < 70) this.decal("trestle", 0, 4.5, z, 13.5, 9);
    }
  }

  private mill(start: number) {
    for (const offset of [9, 33]) {
      const z = start + offset;
      if (z < -12 || z > 75) continue;
      this.station(1, z, 6.6, "foundry");
      this.station(-1, z + 4, 5.5, "foundry");
      for (const side of [-1, 1]) {
        this.block("#38201c", side * 7.6, 6.4, z + 10, 1.55, 12.8, 1.7);
        this.block("#f27422", side * 7.6, 10.8, z + 10, 1.6, .84, 1.75);
        this.block("#2c201b", side * 5.8, 3.6, z + 7, .43, 7.2, .64);
      }
      this.block("#2c201b", 0, 7, z + 7, 12.5, .94, 1.5);
      this.block("#e47226", 0, 6.64, z + 6.22, 12.5, .13, .12);
      this.block("#ffb241", 0, 6.41, z + 7, 2, .28, .6);
    }
  }

  private station(side: number, z: number, height: number, front = "depot") {
    if (z < -7 || z > 75) return;
    const x = side * 9.5;
    this.block("#49291e", x, height / 2, z, 5.6, height, 12);
    this.decal(front, side * 6.69, height / 2, z, 12, height, -side * Math.PI / 2);
    this.decal(front, x, height / 2, z - 6.01, 5.6, height);
    this.block("#2e211d", x, height, z, 6.1, .3, 12.55);
    this.block("#a85832", x, height + .18, z, 6.2, .09, 12.65);
    this.block("#37241d", side * 6.02, height * .69, z, 1.9, .14, 12);
    for (const post of [-5.7, 0, 5.7]) this.block("#482820", side * 5.36, height * .35, z + post, .17, height * .69, .17);
  }

  render() {
    for (const batch of this.batches.values()) {
      if (!batch.count) continue;
      batch.instanceMatrix.clearUpdateRanges();
      batch.instanceMatrix.addUpdateRange(0, batch.count * 16);
      batch.instanceMatrix.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    for (const texture of this.textures.values()) texture.dispose();
    for (const mesh of this.batches.values()) {
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    }
    this.box.dispose();
    this.panel.dispose();
    this.renderer.dispose();
  }
}
