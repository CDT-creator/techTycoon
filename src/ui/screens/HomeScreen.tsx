import { Garage } from '../home/garage/Garage';
import { NewPhone } from '../home/start/NewPhone';
import { useHome } from '../home/starting';

export function HomeScreen() {
  const choosing = useHome((s) => s.choosing);
  return choosing ? <NewPhone /> : <Garage />;
}
