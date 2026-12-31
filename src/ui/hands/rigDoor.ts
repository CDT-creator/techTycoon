import { type Project, trialsLeft } from '../../business';

/**
 * Whether the rig has shut for this round of the lab: all tests of one's own are done. Once the phone has left the
 * lab it is open again, because then it only shows what may stand on the box.
 */
export const rigShut = (project: Project) => project.waits === 'lab' && trialsLeft(project) === 0;
