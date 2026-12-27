import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './core.css';

/** A small label under the part the camera is on, so that it is clear what is being looked at. */
export function PartTag({ children }: { children: ReactNode }) {
  const [lab, setLab] = useState<Element | null>(null);
  useEffect(() => setLab(document.querySelector('.lab')), []);
  return lab && createPortal(<p className="core-tag figure">{children}</p>, lab);
}
