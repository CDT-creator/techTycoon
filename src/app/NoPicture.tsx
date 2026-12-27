import { X } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '../ui/kit';
import { useStudio } from './studio';

/** Says why there is no product to see, in the place where it would stand. */
export function NoPicture() {
  const { error, away } = useStudio();
  const [read, setRead] = useState(false);
  if (away)
    return (
      <p className="no-3d" role="status">
        The picture is coming back.
      </p>
    );
  if (!error || read) return null;
  return (
    <div className="no-3d" role="alert">
      <p>
        The 3D view could not start on this device. The rest of the game works. Closing other tabs
        or updating the browser may help.
      </p>
      <IconButton label="Close this message" icon={X} onClick={() => setRead(true)} />
    </div>
  );
}
