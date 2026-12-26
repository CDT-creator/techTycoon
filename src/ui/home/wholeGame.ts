import { type GameState, type SaveData, useGame } from '../../state/store';
import { toast } from '../kit';

/** The parts of the game that are saved. */
export function currentSave(): SaveData {
  const { version, company, designs, diary, settings } = useGame.getState();
  return { version, company, designs, diary, settings, lastSeen: Date.now() };
}

const fresh = { past: [], future: [] } satisfies Partial<GameState>;

/** Puts a whole game in place of the one being played. It saves itself a moment later. */
export function loadGame(save: SaveData) {
  const before = snapshot();
  const { company, designs, diary, settings, lastSeen } = save;
  useGame.setState({
    ...fresh,
    company,
    designs,
    diary,
    settings,
    previousVisit: lastSeen,
    stack: [{ name: company ? 'home' : 'welcome' }],
  });
  offerUndo(`${company?.name} is loaded.`, before);
}

/** Back to the first screen. Settings belong to the player, not the company, so they stay. */
export function startOver() {
  const before = snapshot();
  useGame.setState({
    ...fresh,
    company: null,
    designs: [],
    diary: [],
    previousVisit: 0,
    stack: [{ name: 'welcome' }],
  });
  offerUndo(`${before.company?.name} has closed its doors.`, before);
}

type Snapshot = Pick<GameState, 'company' | 'designs' | 'diary' | 'settings' | 'previousVisit'>;

function snapshot(): Snapshot {
  const { company, designs, diary, settings, previousVisit } = useGame.getState();
  return { company, designs, diary, settings, previousVisit };
}
function offerUndo(text: string, before: Snapshot) {
  const run = () => useGame.setState({ ...before, ...fresh, stack: [{ name: 'home' }] });
  toast({ text, action: { label: 'Undo', run } });
}
