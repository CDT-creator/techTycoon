import { create } from 'zustand';
import { clearToast } from '../kit';

/** Whether the panel of dev mode is open. The settings and the floating key both open it. */
export const useDevPanel = create<{ open: boolean }>()(() => ({ open: false }));
export function openDevPanel() {
  // A message would only take away room.
  clearToast();
  useDevPanel.setState({ open: true });
}
export const closeDevPanel = () => useDevPanel.setState({ open: false });
