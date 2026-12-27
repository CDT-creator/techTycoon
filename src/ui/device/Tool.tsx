import type { LucideIcon } from 'lucide-react';
import { Icon } from '../kit';
import './tool.css';

interface ToolProps {
  icon: LucideIcon;
  /** Always in sight under the icon. */
  label: string;
  /** What it is about, for screen readers, where several stand side by side: "Pip". */
  what?: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick(): void;
}

/** A button beside the product, as in the lab: a picture with its word under it. */
export const Tool = ({ icon, label, what, pressed, disabled, onClick }: ToolProps) => (
  <button
    type="button"
    className="tool"
    aria-pressed={pressed}
    disabled={disabled}
    onClick={onClick}
  >
    <Icon of={icon} />
    {label}
    {what && <span className="visually-hidden"> {what}</span>}
  </button>
);
