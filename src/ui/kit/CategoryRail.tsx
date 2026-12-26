import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { centreIn, groupKeys, useEdges } from './shared';

export interface Category<T extends string = string> {
  id: T;
  label: string;
  /** Drawn at 44 by 44. */
  picture: ReactNode;
  /** Puts a dot on the picture. The words are read out, such as "1 problem". */
  alert?: string;
}
export interface CategoryRailProps<T extends string> {
  label: string;
  items: Category<T>[];
  value: T;
  onChange(id: T): void;
  /** Id of the panel the rail controls. */
  controls?: string;
}

/** A sideways row of pictured categories with a marker that glides to the open one. */
export function CategoryRail<T extends string>({
  label,
  items,
  value,
  onChange,
  controls,
}: CategoryRailProps<T>) {
  const rail = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLElement>(null);
  const settled = useRef(false);
  useEdges(rail);

  const placeMarker = () => {
    const on = rail.current?.querySelector<HTMLElement>('[aria-selected=true]');
    const mark = marker.current;
    if (!on || !mark) return null;
    mark.style.width = `${on.offsetWidth}px`;
    mark.style.transform = `translateX(${on.offsetLeft}px)`;
    return on;
  };
  useLayoutEffect(() => {
    const on = placeMarker();
    if (on) centreIn(rail.current!, on, settled.current);
    settled.current = true;
  }, [value]);
  // Label widths change when the font arrives or the list does.
  useEffect(() => {
    const watch = new ResizeObserver(placeMarker);
    for (const tab of rail.current?.querySelectorAll('[role=tab]') ?? []) watch.observe(tab);
    return () => watch.disconnect();
  }, [items.length]);

  return (
    <div
      ref={rail}
      className="k-rail k-scroller"
      role="tablist"
      aria-label={label}
      onKeyDown={groupKeys}
    >
      <i ref={marker} className="k-rail-marker" />
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          data-item
          role="tab"
          aria-selected={item.id === value}
          aria-controls={controls}
          tabIndex={item.id === value ? 0 : -1}
          onClick={() => onChange(item.id)}
        >
          <span className="k-rail-pic">
            {item.picture}
            {item.alert && <i className="k-rail-dot" />}
          </span>
          <span className="k-rail-label">{item.label}</span>
          {item.alert && <span className="visually-hidden">{item.alert}</span>}
        </button>
      ))}
    </div>
  );
}
