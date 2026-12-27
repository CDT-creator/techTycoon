import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { useStudio } from '../../app/studio';
import { type RoomId, rooms } from './rooms';

const useRoomStore = create<{ id: RoomId | null }>()(() => ({ id: null }));

/** Take the player to a place in the building: its picture, its colours and its light. */
export function useRoom(id: RoomId) {
  const { studio } = useStudio();
  useEffect(() => {
    const { panel, glow, light } = rooms[id];
    const root = document.documentElement.style;
    root.setProperty('--room', panel);
    root.setProperty('--glow', glow);
    root.setProperty('--set', panel);
    root.setProperty('--on-set', '#f7f3ec');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', panel);
    useRoomStore.setState({ id });
    studio?.setMood({ light, wall: 0.25, lamp: glow });
  }, [studio, id]);
  // Moving to another room is one change, so the set is only cleared on the way out.
  useEffect(
    () => () => {
      useRoomStore.setState({ id: null });
      studio?.setMood();
    },
    [studio],
  );
}

/** The picture of the room, far out of focus behind the product. Two at once while they cross-fade. */
export function Backroom() {
  const id = useRoomStore((s) => s.id);
  const [shown, setShown] = useState<{ id: RoomId; key: number }[]>([]);
  const count = useRef(0);
  useEffect(() => {
    count.current += 1;
    const key = count.current;
    setShown((list) => (id ? [...list.slice(-1), { id, key }] : []));
    const timer = setTimeout(() => setShown((list) => list.filter((r) => r.key === key)), 900);
    return () => clearTimeout(timer);
  }, [id]);
  return (
    <div className="backroom" aria-hidden>
      {shown.map((r) => (
        <div key={r.key} style={{ background: rooms[r.id].panel }}>
          {rooms[r.id].src && <img src={rooms[r.id].src} alt="" />}
        </div>
      ))}
    </div>
  );
}
