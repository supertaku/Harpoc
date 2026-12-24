// Writes samples.json, which the TypeScript and Kotlin checks must judge the same way.
// Made-up logins only. Run: node tests/vault-samples/make.mjs
import { writeFileSync } from 'node:fs';

const clone = (value) => JSON.parse(JSON.stringify(value));
const app = { packageName: 'com.example.mail', label: 'Mail', signers: 'ab12' };
const v2 = {
  version: 2, revision: 7,
  friends: [
    { id: 0, name: 'Mail', identity: 'sam@example.com', badge: '📧', space: 0, sprite: 3, marker: 2,
      look: { id: 'x', bodyAssetId: 'b', topAssetId: 't', pantsAssetId: 'p', footwearAssetId: 'f', hairAssetIds: ['h'], paletteSelections: { hair: 'red' } } },
    { id: 1, name: 'Riddle', identity: 'riddle@example.com', badge: '🔐', space: 1, sprite: 10_004, originRoom: 0, originSprite: 2 },
    { id: 2, name: 'Locker', identity: 'Private note', badge: '✉', space: 0, sprite: 1, note: true },
    { id: 3, name: 'New friend 4', identity: '', badge: '', space: 0, sprite: 5, empty: true },
    { id: 4, name: 'Old shop', identity: 'sam', badge: '🛒', space: 0, sprite: 5, deletedAt: 1_766_000_000_000 },
  ],
  rooms: [{ name: 'Home', theme: 14 }, { name: 'Museum', theme: 16 }],
  records: [
    [0, { value: 'Pretend "quoted" \\ 測試🔐', note: false, misses: 0, until: 0 }],
    [1, { value: 'Pretend-2', note: false, question: 'Fruit?', answer: 'Mango', misses: 2, until: 1_766_000_000_000 }],
    [2, { value: 'Pretend note\nsecond line', note: true, misses: 0, until: 0 }],
    [4, { value: 'Pretend-4', note: false, misses: 0, until: 0 }],
  ],
  links: [
    [0, { portrait: 'aGk=', apps: [app, { ...app, packageName: 'com.example.other' }], sites: ['example.com', 'xn--mnchen-3ya.de'] }],
    [4, { portrait: '', apps: [], sites: [] }],
  ],
  nextId: 9,
};
const v1 = clone(v2);
v1.version = 1;
delete v1.revision; delete v1.links; delete v1.friends[4].deletedAt;
v1.bindings = [[0, { ...app, portrait: 'aGk=' }]];
const upgraded = { ...clone(v1), version: 2, revision: 0, links: [[0, { portrait: 'aGk=', apps: [app], sites: [] }]] };
delete upgraded.bindings;

const change = (base, name, edit) => { const doc = clone(base); edit(doc); return { name, doc }; };
const good = [
  { name: 'everything', doc: v2 },
  change(v2, 'whole number written with a decimal point', (d) => { d.friends[0].marker = 0; }),
  change(v2, 'no links at all', (d) => { d.links = []; }),
  change(v2, 'largest character number', (d) => { d.friends[3].id = 2_147_483_646; d.nextId = 2_147_483_647; }),
];
const bad = [
  change(v2, 'version from the future', (d) => { d.version = 3; }),
  change(v2, 'version as text', (d) => { d.version = '2'; }),
  change(v2, 'missing revision', (d) => { delete d.revision; }),
  change(v2, 'negative revision', (d) => { d.revision = -1; }),
  change(v2, 'revision as text', (d) => { d.revision = '7'; }),
  change(v2, 'unknown part', (d) => { d.extra = true; }),
  change(v2, 'old bindings in version 2', (d) => { d.bindings = []; }),
  change(v2, 'missing next number', (d) => { delete d.nextId; }),
  change(v2, 'next number already used', (d) => { d.nextId = 4; }),
  change(v2, 'no places', (d) => { d.rooms = []; }),
  change(v2, 'unknown place design', (d) => { d.rooms[0].theme = 17; }),
  change(v2, 'place name of spaces', (d) => { d.rooms[0].name = ' \u00a0\ufeff'; }),
  change(v2, 'extra place detail', (d) => { d.rooms[0].color = 'red'; }),
  change(v2, 'repeated character', (d) => { d.friends[1].id = 0; }),
  change(v2, 'character number as text', (d) => { d.friends[0].id = '0'; }),
  change(v2, 'character number with a fraction', (d) => { d.friends[0].id = 0.5; }),
  change(v2, 'character name missing', (d) => { delete d.friends[0].name; }),
  change(v2, 'character name of odd spaces', (d) => { d.friends[0].name = '\u3000\u2003'; }),
  change(v2, 'username as number', (d) => { d.friends[0].identity = 5; }),
  change(v2, 'no icon', (d) => { d.friends[0].badge = ''; }),
  change(v2, 'place that does not exist', (d) => { d.friends[0].space = 2; }),
  change(v2, 'unknown sticker', (d) => { d.friends[0].marker = 5; }),
  change(v2, 'photo is null', (d) => { d.friends[0].head = null; }),
  change(v2, 'unknown character detail', (d) => { d.friends[0].secret = 'x'; }),
  change(v2, 'bad outfit', (d) => { d.friends[0].look.hairAssetIds = [1]; }),
  change(v2, 'blank character with a username', (d) => { d.friends[3].identity = 'x'; }),
  change(v2, 'blank character that was deleted', (d) => { d.friends[3].deletedAt = 1; }),
  change(v2, 'deleted date of zero', (d) => { d.friends[4].deletedAt = 0; }),
  change(v2, 'deleted date as text', (d) => { d.friends[4].deletedAt = '1'; }),
  change(v2, 'login without a password', (d) => { d.records.splice(0, 1); d.links = []; }),
  change(v2, 'empty password', (d) => { d.records[0][1].value = ''; }),
  change(v2, 'password for nobody', (d) => { d.records.push([8, d.records[0][1]]); }),
  change(v2, 'password for a blank character', (d) => { d.records.push([3, d.records[0][1]]); }),
  change(v2, 'two passwords for one login', (d) => { d.records.push(d.records[0]); }),
  change(v2, 'note kind does not match', (d) => { d.records[2][1].note = false; }),
  change(v2, 'question without an answer', (d) => { delete d.records[1][1].answer; }),
  change(v2, 'too many misses', (d) => { d.records[1][1].misses = 3; }),
  change(v2, 'wait time as text', (d) => { d.records[1][1].until = '0'; }),
  change(v2, 'link on a note', (d) => { d.links.push([2, d.links[1][1]]); }),
  change(v2, 'link on a login with a question', (d) => { d.links.push([1, d.links[1][1]]); }),
  change(v2, 'link on nobody', (d) => { d.links.push([8, d.links[1][1]]); }),
  change(v2, 'two links for one login', (d) => { d.links.push(d.links[0]); }),
  change(v2, 'same app twice', (d) => { d.links[0][1].apps.push(app); }),
  change(v2, 'app without a certificate', (d) => { d.links[0][1].apps[0].signers = ''; }),
  change(v2, 'unknown app detail', (d) => { d.links[0][1].apps[0].portrait = ''; }),
  change(v2, 'link without a picture', (d) => { delete d.links[0][1].portrait; }),
  ...['https://example.com', 'Example.com', 'example', 'example.com/', '-a.com', 'a..com', '10.0.0.1', 'münchen.de', ' a.com', 'a.com\n']
    .map((site) => change(v2, 'site ' + JSON.stringify(site), (d) => { d.links[0][1].sites = [site]; })),
  change(v2, 'same site twice', (d) => { d.links[0][1].sites = ['a.com', 'a.com']; }),
  change(v2, 'site as number', (d) => { d.links[0][1].sites = [5]; }),
  change(v1, 'version 1 with a deleted date', (d) => { d.friends[0].deletedAt = 1; }),
  change(v1, 'version 1 link on a question', (d) => { d.bindings = [[1, d.bindings[0][1]]]; }),
  change(v1, 'version 1 without bindings', (d) => { delete d.bindings; }),
];
const repair = (name, edit, fix) => ({ ...change(v2, name, edit), result: change(v2, '', fix).doc });
const repairable = [
  repair('missing outfit number', (d) => { delete d.friends[0].sprite; }, (d) => { d.friends[0].sprite = 10_000; }),
  repair('outfit number too large', (d) => { d.friends[4].sprite = 4_294_967_295; }, (d) => { d.friends[4].sprite = 10_004; }),
  repair('bad earlier outfit', (d) => { d.friends[1].originSprite = -1; }, (d) => { d.friends[1].originSprite = 10_004; }),
];
const upgrade = [
  { name: 'version 1', doc: v1, result: upgraded },
  { ...change(v1, 'version 1 without a next number', (d) => { delete d.nextId; }), result: { ...clone(upgraded), nextId: 5 } },
  { ...change(v1, 'version 1 with nobody', (d) => { d.friends = []; d.records = []; d.bindings = []; delete d.nextId; }),
    result: { ...clone(upgraded), friends: [], records: [], links: [], nextId: 0 } },
];
writeFileSync(new URL('./samples.json', import.meta.url), JSON.stringify({ good, bad, repairable, upgrade }, null, 1) + '\n');
console.log(`${good.length} good, ${bad.length} bad, ${repairable.length} repairable, ${upgrade.length} upgrade samples`);
