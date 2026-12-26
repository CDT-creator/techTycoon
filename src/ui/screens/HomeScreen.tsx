import { Hub } from '../home/Hub';
import { NewPhone } from '../home/NewPhone';
import { useNewPhone } from '../home/starting';

export function HomeScreen() {
  const choosing = useNewPhone((s) => s.open);
  return choosing ? <NewPhone /> : <Hub />;
}
