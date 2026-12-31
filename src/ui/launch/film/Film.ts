import { Box3, Color, Group, type Mesh, type ShaderMaterial, Vector3 } from 'three';
import type { Best } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import { BoxModel } from '../../../three/box/model';
import { boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import type { Focus, PhoneModel } from '../../../three/phone/model';
import { bareScreen } from '../../../three/phone/screen';
import { isEdgeOn } from '../../../three/phone/views';
import type { Studio } from '../../../three/studio';
import { aim, type View } from '../../../three/view';
import { floorShadow } from '../../home/floorShadow';
import {
  type Beat,
  boxTake,
  closeTake,
  closeUp,
  dawnTake,
  FOCUS,
  lengthOf,
  nameTake,
  rakeAt,
  type Take,
  valueAt,
  viewAt,
  WAKES,
} from './takes';

/** From here the floor of the stage is seen as the picture of the hall shows it. */
const FROM_THE_HALL = 0.15;
/** A pale phone throws so much light back that its edges are lost. It gets less of it. */
const GLARE = 0.24;
/** Views of its back. A lamp close beside it shows that paint has a shape, and lets glass and lacquer shine. */
const OUTSIDE: readonly Focus[] = ['back', 'lenses'];
/** How strong that lamp is, by the square of the distance of the camera, and how much of the other light is left. */
const RAKED = 0.62;
const FILL = 0.6;
/** Centimetres between the phone and its box. */
const GAP = 1.1;

/** 0 for a phone of an ordinary colour, up to 1 for one that is white all over. */
function paleness({ back, frame: edge }: PhoneDesign): number {
  const light = [back.colour, edge.colour].map((c) => new Color(c).getHSL({ h: 0, s: 0, l: 0 }).l);
  return Math.min(1, Math.max(0, (Math.max(...light) - 0.6) / 0.3));
}

/**
 * The film of a launch. It borrows the studio: its camera, how bright it draws, and where its lamps stand.
 * `enter` takes them and `leave` gives them back.
 */
export class LaunchFilm {
  readonly group = new Group();
  private take: Take | null = null;
  private time = 0;
  private beat: Beat = 'hall';
  private box: BoxModel | null = null;
  private readonly shadow: Mesh;
  private readonly boxShadow: Mesh;
  private readonly boxPlace = new Group();
  /** How bright the studio draws when nobody touches it. */
  private exposure = 1;
  private readonly height: number;
  /** The light this very phone needs, beside an ordinary one. */
  private readonly lamps: number;

  constructor(
    private readonly studio: Studio,
    private readonly phone: PhoneModel,
    private readonly design: PhoneDesign,
    private readonly best: readonly Best[],
    private readonly calm: boolean,
  ) {
    const { height } = design.body;
    this.height = height / 10;
    this.lamps = 1 - GLARE * paleness(design);
    this.shadow = floorShadow(design.body);
    const { w, h, d, phone: inside } = boxSize(design);
    const millimetres = { width: w * 10, height: h * 10, thickness: d * 10 };
    this.boxShadow = floorShadow({ ...design.body, ...millimetres });
    this.boxPlace.position.set(-(inside.w / 2 + GAP + w / 2), (h - this.height) / 2, -d * 0.4);
    this.boxPlace.rotation.y = 0.34;
    this.group.add(phone.group, this.shadow, this.boxPlace);
    // It stands on a stage: no wall is near enough for a shadow.
    this.group.userData.wallShadow = 0;
    this.group.userData.dark = 0;
    phone.group.userData.redraw = () =>
      (this.group.userData.redraw as (() => void) | undefined)?.();
    this.group.visible = false;
  }

  enter() {
    const { studio } = this;
    this.exposure = studio.renderer.toneMappingExposure;
    // Nobody can turn the phone while the camera is on rails.
    studio.interactive = false;
    studio.scene.onBeforeRender = () => this.carryLamps();
  }
  leave() {
    const { studio, box } = this;
    studio.interactive = true;
    studio.renderer.toneMappingExposure = this.exposure;
    studio.scene.onBeforeRender = () => undefined;
    bareScreen(false, this.group);
    for (const shadow of [this.shadow, this.boxShadow]) {
      shadow.geometry.dispose();
      (shadow.material as ShaderMaterial).dispose();
    }
    box?.dispose();
    this.boxPlace.clear();
    this.box = null;
  }

  /** The box takes a while to fold and print, so it is made while the hall is still dark. */
  bringBox(company: Company | null) {
    this.box = new BoxModel(this.design, company);
    // Drawn once out of sight. What is new costs a moment the first time it is seen.
    this.box.tick(0);
    this.boxPlace.add(this.box.group, this.boxShadow);
    this.boxPlace.visible = this.beat === 'box' || this.beat === 'name';
  }

  play(beat: Beat) {
    this.beat = beat;
    const at = closeUp(beat);
    const shown = this.best[at]?.shown;
    const focus = shown ? FOCUS[shown] : 'whole';
    this.group.visible = beat !== 'hall';
    // Up close there is no floor in the picture, and an open phone does not stand on one.
    this.shadow.visible = at < 0;
    this.boxPlace.visible = beat === 'box' || beat === 'name';
    this.phone.show(focus);
    this.phone.group.rotation.set(0, beat === 'box' || beat === 'name' ? -0.16 : 0, 0);
    if (beat !== 'dawn' || this.calm) this.phone.screenOn = beat !== 'hall';
    this.take = this.takeFor(beat, focus);
    this.time = 0;
    if (this.calm && this.take) this.time = lengthOf(this.take);
    this.show();
    this.studio.invalidate();
  }

  tick(dt: number): boolean {
    const alive = this.phone.tick(dt);
    const boxed = (this.boxPlace.visible && this.box?.tick(dt)) || false;
    const { take } = this;
    if (!take || this.time >= lengthOf(take)) return alive || boxed;
    this.time += dt;
    if (this.beat === 'dawn' && this.time >= WAKES && !this.phone.screenOn)
      this.phone.screenOn = true;
    this.show();
    return true;
  }

  private takeFor(beat: Beat, focus: Focus): Take | null {
    const at = closeUp(beat);
    if (at >= 0) return closeTake(this.upClose(focus), at, OUTSIDE.includes(focus));
    if (beat === 'dawn') return dawnTake(this.standing());
    if (beat === 'box') return boxTake(this.both(0.1, 1.08));
    return beat === 'name' ? nameTake(this.both(0.1, 1.08), this.both(0.02, 1.16)) : null;
  }

  /**
   * The lab stands where the top of an open phone fills its narrow picture, and leaves a chip up there near
   * the edge. Here the part itself is the picture.
   */
  private upClose(focus: Focus): View {
    const view = this.phone.viewOf(focus);
    // The inside has only just been made, and does not know yet where it stands.
    this.phone.group.updateWorldMatrix(true, true);
    const part = this.phone.markedPlace();
    if (!part) return view;
    const { width, height } = this.design.body;
    const highest = (height / 2 - width * 0.66) / 10;
    return { ...view, y: view.y + Math.max(0, part.y - highest) };
  }
  /** The whole phone, its foot on the edge of the picture's free part. */
  private standing(): View {
    const { width, thickness } = this.design.body;
    const middle = new Vector3(0, 0, 0);
    return aim(middle, -0.42, FROM_THE_HALL, (width + thickness) / 10 + 1, this.height * 1.03);
  }
  /** Phone and box together. */
  private both(yaw: number, air: number): View {
    const { w, h, d, phone } = boxSize(this.design);
    const foot = -this.height / 2;
    const scene = new Box3(
      new Vector3(-(phone.w / 2 + GAP + w), foot, -d * 0.9),
      new Vector3(phone.w / 2, foot + Math.max(h, this.height), d * 0.3),
    );
    return frame(scene, yaw, FROM_THE_HALL, air);
  }

  private show() {
    const { take, time, studio } = this;
    if (!take) return;
    const view = viewAt(take, time);
    const level = valueAt(take.light, time) * this.lamps;
    studio.renderer.toneMappingExposure = this.exposure * Math.max(level, 0.0001);
    this.group.userData.dark = (this.phone.group.userData.dark ?? 0) * level;
    bareScreen(isEdgeOn(view), this.group);
    // The studio cannot be told to look elsewhere in the middle of a frame.
    queueMicrotask(() => studio.look(view, true));
  }

  /** The lamps follow the camera. For the film they are carried round the product as well. */
  private carryLamps() {
    if (!this.take) return;
    const { take, time, studio } = this;
    studio.scene.environmentRotation.y += valueAt(take.sweep, time);
    if (!take.rake) return;
    const view = viewAt(take, time);
    const from = new Vector3(...rakeAt(view, valueAt(take.rake, time)));
    studio.rake(from, RAKED * view.distance ** 2, FILL);
  }
}
