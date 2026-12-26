import {
  Box3,
  CanvasTexture,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
} from 'three';

let blur: CanvasTexture | null = null;

/** A soft square blot, shared by every shadow. */
function blot(): CanvasTexture {
  if (blur) return blur;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(size, size);
  const fall = (v: number) => {
    const t = Math.min(1, Math.max(0, (1 - Math.abs(v)) / 0.7));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i += 4)
      image.data[i + 3] = 255 * fall((x + 0.5) / (size / 2) - 1) * fall((y + 0.5) / (size / 2) - 1);
  c.putImageData(image, 0, 0);
  blur = new CanvasTexture(canvas);
  blur.userData.shared = true;
  return blur;
}

/** Many small shadows in one draw. Place each with `setMatrixAt`. */
export function blots(count: number, dark: number): InstancedMesh {
  const mesh = new InstancedMesh(new PlaneGeometry(1, 1), shade(dark), count);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

const shade = (opacity: number) =>
  new MeshBasicMaterial({
    color: 0x1a0f0a,
    map: blot(),
    transparent: true,
    depthWrite: false,
    opacity,
  });

const seen = new Box3();
const inverse = new Matrix4();

/** A shadow on the table under something. The studio draws no real shadows, which keeps it fast. */
export class Shadow {
  readonly mesh = new Mesh(new PlaneGeometry(1, 1), shade(0));

  constructor() {
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = -1;
  }

  /** The size is that of the thing itself; the soft edge goes round it. */
  place(x: number, y: number, z: number, w: number, h: number, dark: number, soft: number) {
    const seen = dark > 0.01;
    this.mesh.visible = seen;
    this.mesh.position.set(x, y, z);
    // An unseen shadow still counts towards the size of the subject, so it is made tiny.
    this.mesh.scale.set(seen ? w + soft * 2 : 0.01, seen ? h + soft * 2 : 0.01, 1);
    this.mesh.material.opacity = dark;
  }

  /** Follows something above a table at height `floor`: softer and fainter the higher it is. */
  under(o: Object3D, floor: number, strength: number) {
    seen.setFromObject(o);
    seen.applyMatrix4(inverse.copy(this.mesh.parent!.matrixWorld).invert());
    const up = Math.max(0, seen.min.y - floor);
    const soft = 0.55 + up * 0.32;
    this.place(
      (seen.min.x + seen.max.x) / 2,
      floor,
      (seen.min.z + seen.max.z) / 2,
      seen.max.x - seen.min.x,
      seen.max.z - seen.min.z,
      (strength * 0.62) / (1 + up * 0.22),
      soft,
    );
  }

  /** Fixes the shadow to a flat part, facing back from it. */
  lay(on: Object3D, w: number, h: number, dark: number, soft: number) {
    this.place(0, 0, 0, w, h, dark, soft);
    this.mesh.rotation.set(0, Math.PI, 0);
    on.add(this.mesh);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const ROWS = 16;

/** The dark inside a closed box. Light comes in from the near edge as the lid leaves. */
export class Gloom {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private lit = -1;

  constructor(w: number, h: number) {
    const g = new PlaneGeometry(w, h, 1, ROWS);
    g.setAttribute('color', new Float32BufferAttribute(new Float32Array((ROWS + 1) * 2 * 4), 4));
    this.mesh = new Mesh(
      g,
      new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    );
    this.set(0);
  }

  /** 0 dark, 1 fully lit. */
  set(lit: number) {
    if (lit === this.lit) return;
    this.lit = lit;
    const colours = this.mesh.geometry.getAttribute('color');
    for (let row = 0; row <= ROWS; row++) {
      // Rows run from the far edge to the near one.
      const near = row / ROWS;
      const t = Math.min(1, Math.max(0, lit * 2 - 1 + near));
      const dark = 0.82 * (1 - t * t * (3 - 2 * t));
      for (const i of [row * 2, row * 2 + 1]) colours.setXYZW(i, 0.03, 0.02, 0.02, dark);
    }
    colours.needsUpdate = true;
    this.mesh.visible = lit < 0.999;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
