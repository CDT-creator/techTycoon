import { useGame } from '../../state/store';
import { Garage } from '../home/garage/Garage';
import { OpeningDay } from '../home/open/OpeningDay';
import { NewPhone } from '../home/start/NewPhone';
import { useHome } from '../home/starting';

export function HomeScreen() {
  const open = useGame((s) => !!s.business);
  const choosing = useHome((s) => s.choosing);
  if (!open) return <OpeningDay />;
  return choosing ? <NewPhone /> : <Garage />;
}
