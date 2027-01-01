import { registerPlugin } from '@capacitor/core';
import { pressBack } from './back';

/** How the player may hold the phone: sideways either way round, upright, or as they like. */
export type Way = 'sideways' | 'upright' | 'free';

export type Touch = 'notch' | 'key';

/** The other side of it is `android/app/src/main/java/com/cdtstudios/techdynasty/DevicePlugin.java`. */
interface Device {
  hold(how: { way: Way }): Promise<void>;
  /**
   * Milliseconds, by turns still and buzzing, and how strong each is, 0 to 255. Or a touch that the maker of the
   * phone has tuned, where there is one. The figures are for phones without.
   */
  feel(what: { touch?: Touch; times: number[]; strengths: number[] }): Promise<void>;
  /** The game stands, so the picture that hid it while it was loading may go. */
  ready(): Promise<void>;
  /** Out of sight, as with the home button. */
  leave(): Promise<void>;
  addListener(event: 'back', heard: () => void): Promise<unknown>;
}
const device = registerPlugin<Device>('Device');

// Back closes what is open. Where nothing is, the game steps aside and stays as it is.
void device.addListener('back', () => {
  if (!pressBack()) void device.leave();
});

export const hold = (way: Way) => void device.hold({ way });
export const feel = (times: number[], strengths: number[], touch?: Touch) =>
  void device.feel({ touch, times, strengths });
export const ready = () => void device.ready();
