import { FONT } from '../logo';

export interface TextStyle {
  size: number;
  weight?: number;
  align?: CanvasTextAlign;
  colour?: string;
  spacing?: number;
}

/** A canvas measured in centimetres, so artwork is laid out at real size. */
export class Sheet {
  readonly canvas = document.createElement('canvas');
  readonly c: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  /** Pixels per centimetre. */
  scale = 1;

  /** Say so if the pixels will be read back, which needs another kind of canvas to be quick. */
  constructor(readBack = false) {
    this.c = this.canvas.getContext('2d', { willReadFrequently: readBack })!;
  }

  /** Returns true if the canvas changed size. */
  resize(w: number, h: number, longest = 1024): boolean {
    this.w = w;
    this.h = h;
    this.scale = longest / Math.max(w, h);
    const [x, y] = [Math.round(w * this.scale), Math.round(h * this.scale)];
    const changed = this.canvas.width !== x || this.canvas.height !== y;
    if (changed) {
      this.canvas.width = x;
      this.canvas.height = y;
    }
    this.c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    return changed;
  }

  fill(colour: string) {
    this.c.fillStyle = colour;
    this.c.fillRect(0, 0, this.w, this.h);
  }

  /** Lays a repeating tile of the given width over everything. */
  tile(tile: HTMLCanvasElement, width: number) {
    const { c, scale } = this;
    c.save();
    const pattern = c.createPattern(tile, 'repeat')!;
    c.scale(width / tile.width, width / tile.width);
    c.fillStyle = pattern;
    c.fillRect(0, 0, (this.w * tile.width) / width, (this.h * tile.width) / width);
    c.restore();
    c.setTransform(scale, 0, 0, scale, 0, 0);
  }

  /** Width of a line of text in centimetres. */
  measure(text: string, style: TextStyle): number {
    this.font(style);
    return this.c.measureText(text).width / this.scale;
  }

  /** `y` is the baseline. */
  text(text: string, x: number, y: number, style: TextStyle) {
    this.set(x, y, style, (c) => {
      if (style.colour) c.fillStyle = style.colour;
      c.fillText(text, 0, 0);
    });
  }

  /** Covers what is behind a line of text, up to `width` round the letters. */
  outline(text: string, x: number, y: number, style: TextStyle, width: number, colour: string) {
    this.set(x, y, style, (c) => {
      c.strokeStyle = colour;
      c.lineJoin = 'round';
      c.lineWidth = width * 2 * this.scale;
      c.strokeText(text, 0, 0);
    });
  }

  /** Letters are set at their final pixel size: tiny font sizes are spaced badly. */
  private set(x: number, y: number, style: TextStyle, draw: (c: CanvasRenderingContext2D) => void) {
    const { c, scale } = this;
    c.save();
    c.translate(x, y);
    c.scale(1 / scale, 1 / scale);
    this.font(style);
    c.textAlign = style.align ?? 'left';
    draw(c);
    c.restore();
  }

  /** The largest size up to `style.size` at which the text fits `width`. */
  fitted(text: string, width: number, style: TextStyle): TextStyle {
    const wide = this.measure(text, style);
    return wide <= width ? style : { ...style, size: (style.size * width) / wide };
  }

  wrap(text: string, width: number, style: TextStyle): string[] {
    const lines: string[] = [];
    for (const part of text.split('\n')) {
      let line = '';
      for (const word of part.split(/\s+/)) {
        const longer = line ? `${line} ${word}` : word;
        if (line && this.measure(longer, style) > width) {
          lines.push(line);
          line = word;
        } else line = longer;
      }
      lines.push(line);
    }
    return lines;
  }

  private font({ size, weight = 600, spacing = -0.02 }: TextStyle) {
    const px = size * this.scale;
    this.c.font = `${weight} ${px}px ${FONT}`;
    this.c.letterSpacing = `${spacing * px}px`;
  }
}
