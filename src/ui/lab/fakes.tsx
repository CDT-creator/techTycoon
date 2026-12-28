import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, vi } from 'vitest';

/** Takes every call and every setting, and is 1 as a number. The pictures do not matter here. */
const brush: object = new Proxy(() => brush, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : brush),
  set: () => true,
});
/** Stands in for what a page without a screen has not got. */
class Nothing {
  observe() {}
  disconnect() {}
}

let root: Root;
export const show = (node: ReactNode) => act(() => root.render(node));
export const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

/** For tests that put parts of the lab on a page nobody sees: call it once in the file. */
export function onAPage() {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    for (const name of ['ResizeObserver', 'IntersectionObserver', 'Path2D'])
      vi.stubGlobal(name, Nothing);
    Element.prototype.scrollTo = () => {};
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
    root = createRoot(document.body.appendChild(document.createElement('div')));
  });
  afterEach(() => {
    act(() => root.unmount());
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
}
