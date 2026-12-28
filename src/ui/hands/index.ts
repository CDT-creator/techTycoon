/**
 * Hold it: the player takes a phone of their own into the hand, breaks prototypes on the rig, and writes
 * claims on the box. Paper 16 and the first part of paper 17.
 *
 * Everything here is a screen of its own, because each needs the 3D stage and the room for itself. Nobody has to
 * render more than a button:
 *
 * | For          | Put this                                 | It opens                                               |
 * | ------------ | ---------------------------------------- | ------------------------------------------------------ |
 * | the test lab | `<TryItCard job={job} />`                | the bench with the four tests of this round, the phone in the hand and the rig |
 * | the garage   | `<HoldButton id={design.id} />`          | any phone of one's own in the hand, only to play with   |
 * | box and plan | `<ClaimsCard design={design} />`         | the three lines on the box, beside what the rig has shown |
 * | the garage   | screen `{ name: 'doubt', id }`           | somebody says that a claim is not true: three answers    |
 *
 * `waitingFor(business)` holds the clock with `showing: { kind: 'claim', design }` when a claim is doubted. Go to
 * `{ name: 'doubt', id: showing.design }`; the page calls `seen` by itself once it is answered. `doubtLine(business,
 * design)` has one sentence for the list. All rules are in `src/business/trials` and exported by `src/business`.
 */
export { ClaimsCard } from './claims/ClaimsCard';
export { doubtLine } from './claims/words';
export { HoldButton } from './HoldButton';
export { TryItCard } from './TryItCard';
