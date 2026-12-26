const DAY = 86_400_000;

/** "Today at 14:02", "Yesterday at 09:15", "Tuesday at 18:40" or "3 March 2026". */
export function whenWas(at: number, now: number): string {
  const date = new Date(at);
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (at >= midnight.getTime()) return `Today at ${time}`;
  const days = Math.ceil((midnight.getTime() - at) / DAY);
  if (days === 1) return `Yesterday at ${time}`;
  if (days < 7) return `${date.toLocaleDateString('en-GB', { weekday: 'long' })} at ${time}`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
