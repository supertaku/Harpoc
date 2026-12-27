import type { AutofillApp, PasswordFile } from '../demo/autofill';
import { DemoSession } from '../demo/session';
import { arrange } from '../import/arrange';
import { example } from '../import/notes';
import { wardrobe, type Friend } from '../pocket/model';
import type { Card } from './world';

export const me = 'ana@example.com';
const year = 365 * 86_400_000;
const cast: [name: string, badge: string, space: number, password: string][] = [
  ['Gmail', 'Gmail', 0, 'Sunny-Kite-42'],
  ['My bank', '🏦', 1, 'Maple-Boat-88!'],
  // The same easy password twice, for the password check-up.
  ['Netflix', 'Netflix', 0, 'movienight1'],
  ['Shopee', 'Shopee', 1, 'movienight1'],
  ['Photo album', '📷', 0, 'Picnic-Cloud-53'],
];
export const ids = { email: 0, bank: 1, movies: 2, shop: 3, album: 4, wifi: 5, diary: 6, gone: 7 } as const;

// What another password app hands over, with pretend logins.
const file = ['name,url,username,password',
  ...[['School mail', 'mail.school'], ['Facebook', 'facebook'], ['Coffee corner', 'coffee'], ['Garden club', 'garden'], ['GCash', 'gcash'], ['Spotify', 'spotify']]
    .map(([name, site], i) => `${name},https://${site}.example/,${me},Pretend-${i}-Only`),
  `Photo album,https://photos.example.com/,${me},Picnic-Cloud-53`].join('\n');

// Whoever waits in the lab when a lesson starts there.
const crowd = ['Gmail', 'Gmail', 'Gmail', 'Facebook', 'Facebook', 'Spotify', 'Instagram', 'Instagram', 'GCash', 'Shopee', 'Shopee', 'Netflix', 'TikTok', 'TikTok', 'Discord', 'LinkedIn'];

/**
 * Made-up logins for the lessons. It lives in memory only, has no link to the phone's safe storage,
 * and forgets everything when the lesson closes.
 */
export class PretendSession extends DemoSession {
  readonly first: number;
  private last?: number;
  private readonly wait: (card: Card) => Promise<void>;

  // `wait` lasts until the lesson has walked through the phone's own screens, starting with `card`.
  constructor(wait: (card: Card) => Promise<void> = async () => undefined) {
    super();
    this.wait = wait;
    this.createRoom({ name: 'Downtown', theme: 1 });
    this.createRoom({ name: 'Picnic park', theme: 3 });
    // Only the made-up people below, with fixed faces, so a lesson looks the same every time.
    this.deleteResidents(this.friends.map(({ id }) => id));
    const first = this.nextResidentId;
    const friend = (i: number, name: string, badge: string, space: number, more: Partial<Friend> = {}): Friend =>
      ({ id: first + i, name, identity: me, badge, space, sprite: wardrobe + 40 + i * 7, ...more });
    cast.forEach(([name, badge, space, password], i) => this.add(first + i, {
      password: i ? password : 'Rainy-Bus-10', ...(i === ids.bank ? { memo: 'Card PIN 0000 (pretend)' } : {}),
    }, friend(i, name, badge, space)));
    this.edit(first, { password: cast[0]![3] }, Date.now() - year / 4);
    this.addNote(first + ids.wifi, 'Network: Sunflower\nPassword: 12-pretend-34', undefined, undefined,
      friend(ids.wifi, 'Wi-Fi at home', '✉', 0, { note: true, identity: 'Private note' }));
    this.addNote(first + ids.diary, 'The spare key is under the blue pot.', 'My first pet’s name?', 'mango',
      friend(ids.diary, 'Spare key', '✉', 0, { note: true, identity: 'Private note' }));
    this.add(first + ids.gone, { password: 'Puzzle-Moon-3' }, friend(ids.gone, 'Old forum', '💬', 0));
    this.deleteResidents([first + ids.gone]);
    // Nobody takes over from the one who left.
    this.deleteResidents(this.friends.filter(({ empty }) => empty).map(({ id }) => id));
    this.addSite(first + ids.album, 'photos.example.com');
    this.first = first;
  }

  /** Fills the lab, and leaves some characters free in the other places. */
  arrive() {
    this.addEmptyResidents(0, 4);
    this.addEmptyResidents(1, 6);
    const { arrivals, build } = arrange(crowd.map((name, i) => ({
      found: { name, identity: i ? `ana${i + 1}@example.com` : me, password: `Pretend-${i}-Only`, memo: '', sites: [], packages: [] },
    })), this.rooms);
    this.bring(arrivals, build);
  }

  person(who: keyof typeof ids | number) {
    return typeof who === 'number' ? who : this.first + ids[who];
  }

  // Shows the same choices as on a phone that keeps logins.
  get persistent() {
    return true;
  }
  apps(): AutofillApp[] {
    return [{ packageName: 'com.example.library', label: 'Library card', signers: 'pretend' }];
  }
  siteOf(address: string) {
    return /^(?:https?:\/\/)?([\w.-]+)/.exec(address)?.[1] ?? null;
  }
  get backedUp() {
    return this.last ? { time: this.last, changes: 0, older: false } : undefined;
  }
  async saveBackup() {
    await this.wait('master');
    this.last = Date.now();
    return 'saved' as const;
  }
  async practise() {
    return 'right' as const;
  }
  async openPasswords(): Promise<PasswordFile> {
    await this.wait('pick');
    return { result: 'ready', text: file };
  }
  pasted() {
    return example.map((login) => login.join('\n')).join('\n\n');
  }
  forgetPasted() {
    // Nothing on the real phone was touched.
    return true;
  }
  deletePasswords() {
    return true;
  }
  async openBackup() {
    return { result: 'cancelled' as const };
  }
  useBackup() {
    return false;
  }
  async changeMaster() {
    await this.wait('master');
    return true;
  }
}
