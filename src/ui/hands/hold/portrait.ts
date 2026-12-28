import { OrthographicCamera } from 'three';
import type { Company, PhoneDesign } from '../../../design/types';
import { inDarkroom } from '../../../three/darkroom';
import { loadFont } from '../../../three/logo';
import { PhoneModel } from '../../../three/phone/model';
import { asUsual } from '../../../three/phone/screen';

/** Room round the phone for keys that stand out, in millimetres. */
export const AROUND = 3;

/**
 * The phone seen straight on, lying on its side with its top to the left, its screen dark. Nothing is
 * nearer than anything else in it, so a drawing in millimetres lies on it to the pixel.
 */
export async function portraitOf(
  design: PhoneDesign,
  company: Company | null,
  /** Pixels for each millimetre. */
  sharp: number,
): Promise<HTMLCanvasElement> {
  await loadFont();
  const { width, height } = design.body;
  const [w, h] = [height + 2 * AROUND, width + 2 * AROUND];
  return inDarkroom(({ renderer, scene, lighting }) => {
    const model = asUsual(() => {
      const made = new PhoneModel(design, company);
      made.screenOn = false;
      return made;
    });
    // Centimetres, as in every scene.
    const camera = new OrthographicCamera(-w / 20, w / 20, h / 20, -h / 20, 1, 100);
    camera.position.set(0, 0, 40);
    try {
      model.group.rotation.z = Math.PI / 2;
      scene.add(model.group);
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(w * sharp), Math.round(h * sharp), false);
      lighting.follow(0, model.group.userData.dark);
      renderer.render(scene, camera);
      const canvas = document.createElement('canvas');
      canvas.width = renderer.domElement.width;
      canvas.height = renderer.domElement.height;
      canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
      return canvas;
    } finally {
      scene.remove(model.group);
      model.dispose();
    }
  });
}
