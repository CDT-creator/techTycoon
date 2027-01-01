import { describe, expect, it } from 'vitest';
import { deviceName, gpuName, rate, speedLine } from './speed';

const android =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';

describe('speed check', () => {
  it('reports the usual frame and the slow ones', () => {
    const frames = [...Array<number>(90).fill(16.7), ...Array<number>(10).fill(50)];
    expect(rate(frames)).toEqual({ fps: 60, slowest: 20 });
    expect(rate([])).toEqual({ fps: 0, slowest: 0 });
  });

  it('names common phones and browsers', () => {
    expect(deviceName(android)).toBe('Android 15, Chrome 143');
    expect(deviceName(iphone)).toBe('iOS 18.2, Safari 18');
    expect(deviceName(`${android} SamsungBrowser/27.0`)).toBe('Android 15, Samsung Internet 27');
    expect(deviceName('something else')).toBe('Unknown, another browser');
  });

  it('shortens the name of the graphics chip', () => {
    expect(gpuName('ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)')).toBe('Adreno (TM) 740');
    expect(gpuName('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')).toBe(
      'Apple M2',
    );
    expect(gpuName('Apple GPU')).toBe('Apple GPU');
  });

  it('fits everything on one line', () => {
    const line = speedLine(
      {
        fps: 58,
        slowest: 41,
        sharpness: 2,
        screenSharpness: 2.625,
        quality: 'auto',
        width: 412,
        height: 915,
        triangles: 84210,
        calls: 61,
        gpu: 'Adreno 740',
        device: 'Android 15, Chrome 143',
      },
      '0.1.0',
    );
    expect(line).toBe(
      'Tech Dynasty 0.1.0 | 58 fps, slowest 41 | sharpness 2 of 2.63 | quality auto | 412x915 | 84k triangles in 61 draws | Adreno 740 | Android 15, Chrome 143',
    );
  });
});
