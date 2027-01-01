/** The sums behind the speed check, and the line a player can send us. */
export interface SpeedResult {
  /** Typical frames per second, and what the slowest one in twenty would come to. */
  fps: number;
  slowest: number;
  /** Pixels drawn for each point of the screen, and how many the screen has. */
  sharpness: number;
  screenSharpness: number;
  quality: string;
  width: number;
  height: number;
  triangles: number;
  calls: number;
  /** The graphics chip, where the browser gives it away. */
  gpu: string;
  device: string;
}

/** Frame times in milliseconds to frames per second. */
export function rate(frames: number[]): { fps: number; slowest: number } {
  if (!frames.length) return { fps: 0, slowest: 0 };
  const sorted = frames.toSorted((a, b) => a - b);
  const at = (share: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]!;
  const perSecond = (ms: number) => Math.round(1000 / Math.max(ms, 1));
  return { fps: perSecond(at(0.5)), slowest: perSecond(at(0.95)) };
}

/** "Android 15, Chrome 143" from the long text browsers send. */
export function deviceName(agent: string): string {
  const find = (pattern: RegExp) => pattern.exec(agent)?.[1]?.replaceAll('_', '.');
  const system =
    (find(/Android ([\d.]+)/) && `Android ${find(/Android ([\d.]+)/)}`) ??
    (find(/(?:iPhone )?OS ([\d_]+) like Mac/) && `iOS ${find(/OS ([\d_]+) like Mac/)}`) ??
    (/Windows/.test(agent)
      ? 'Windows'
      : /Mac OS X/.test(agent)
        ? 'macOS'
        : /Linux/.test(agent)
          ? 'Linux'
          : 'Unknown');
  const browsers: [string, RegExp][] = [
    ['Edge', /Edg(?:A|iOS)?\/(\d+)/],
    ['Samsung Internet', /SamsungBrowser\/(\d+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
    ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
    ['Safari', /Version\/(\d+)/],
  ];
  const [name, pattern] = browsers.find(([, p]) => p.test(agent)) ?? ['another browser', /$/];
  return `${system}, ${[name, find(pattern)].filter(Boolean).join(' ')}`;
}

/** Drops the wrapping some browsers put round the name of the chip. */
export function gpuName(raw: string): string {
  const inner = /^ANGLE \([^,]*, (.*?)(?: \(0x[\da-f]+\))?(?:, [^,]*)?\)$/i.exec(raw)?.[1] ?? raw;
  return inner
    .replace(/^ANGLE Metal Renderer: /, '')
    .replace(/ Direct3D.*$/, '')
    .trim();
}

const tidy = (n: number) => Number(n.toFixed(2));

export function speedLine(r: SpeedResult, version: string): string {
  return [
    `Tech Dynasty ${version}`,
    `${r.fps} fps, slowest ${r.slowest}`,
    `sharpness ${tidy(r.sharpness)} of ${tidy(r.screenSharpness)}`,
    `quality ${r.quality}`,
    `${r.width}x${r.height}`,
    `${Math.round(r.triangles / 1000)}k triangles in ${r.calls} draws`,
    r.gpu || 'graphics chip hidden',
    r.device,
  ].join(' | ');
}

/** What the number means to somebody holding the phone. */
export function verdict(fps: number): string {
  if (fps >= 55) return 'Smooth. Leave everything as it is.';
  if (fps >= 38) return 'Good. You will rarely notice a slow frame.';
  if (fps >= 24) return 'A little slow. Medium quality should help.';
  return 'Slow. Low quality will feel better.';
}
