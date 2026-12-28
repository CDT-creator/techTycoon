import type { ReactNode } from 'react';
import './family.css';

interface PlainProps {
  name: string;
  children: ReactNode;
  picture: ReactNode;
}

/** What a phone has where its year sells only one kind: a picture and a line, and nothing to press. */
export function Plain({ name, children, picture }: PlainProps) {
  return (
    <div className="lab-plain">
      <span aria-hidden>{picture}</span>
      <p>
        <b>{name}</b> {children}
      </p>
    </div>
  );
}
