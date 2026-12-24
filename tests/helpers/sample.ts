import type { Friend, Space } from '../../src/features/pocket/model';

// Made-up logins for tests. The app itself always starts empty.
export const sampleSpaces: Space[] = [
  { name: 'Everyday', theme: 0 },
  { name: 'Banking', theme: 1 },
  { name: 'Apps & mail', theme: 2 },
  { name: 'Social', theme: 3 },
  { name: 'Play', theme: 4 },
  { name: 'Travel', theme: 5 },
  { name: 'Shopping', theme: 6 },
  { name: 'Outdoors', theme: 7 },
  { name: 'Study', theme: 8 },
  { name: 'Food', theme: 9 },
  { name: 'Hobbies', theme: 10 },
  { name: 'Health', theme: 11 },
  { name: 'Deepest secrets', theme: 12 },
];

const personal = 'piko@example.com';
const work = 'studio@example.com';
export const sample: Friend[] = [
  { name: 'BDO • Savings', badge: 'BDO', space: 1, identity: personal },
  { name: 'Gmail • Personal', marker: 0, badge: 'Gmail', space: 2, identity: personal },
  { name: 'GCash', badge: 'GCash', space: 1, identity: personal },
  { name: 'Spotify', badge: 'Spotify', space: 2, identity: personal },
  { name: 'BPI • Payroll', badge: 'BPI', space: 1, identity: work },
  { name: 'Gmail • Work', marker: 1, badge: 'Gmail', space: 2, identity: work },
  { name: 'Friends', badge: '💬', space: 3, identity: personal },
  { name: 'Arcade', badge: '👾', space: 4, identity: personal },
  { name: 'Flights', badge: '✈️', space: 5, identity: personal },
  { name: 'Groceries', badge: '🛒', space: 6, identity: personal },
  { name: 'Trail maps', badge: '🥾', space: 7, identity: personal },
  { name: 'Library', badge: '📚', space: 8, identity: work },
  { name: 'Delivery', badge: '🍕', space: 9, identity: personal },
  { name: 'Sketchbook', badge: '🎨', space: 10, identity: personal },
  { name: 'Clinic', badge: '🩺', space: 11, identity: personal },
].map((item, id) => ({ ...item, id, sprite: id % 6 }));
