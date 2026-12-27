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
const upgraded = { ...clone(v1), version: 3, revision: 0, links: [[0, { portrait: 'aGk=', apps: [app], sites: [] }]] };
delete upgraded.bindings;

// Version 3 added extra details, a change date and earlier passwords to logins.
const v3 = clone(v2);
v3.version = 3;
Object.assign(v3.records[0][1], { memo: 'PIN 0000\nPretend answer: 芒果', changedAt: 1_766_000_000_000,
  oldPasswords: [{ value: 'Pretend-old "2"', replacedAt: 1_766_000_000_000 }, { value: ' Pretend-old-1 ', replacedAt: 1_700_000_000_000 }] });

const change = (base, name, edit) => { const doc = clone(base); edit(doc); return { name, doc }; };
const good = [
  { name: 'everything', doc: v3 },
  change(v3, 'whole number written with a decimal point', (d) => { d.friends[0].marker = 0; }),
  change(v3, 'longest extra details', (d) => { d.records[0][1].memo = 'é'.repeat(10_000); }),
  change(v3, 'a login with no extras', (d) => { for (const key of ['memo', 'changedAt', 'oldPasswords']) delete d.records[0][1][key]; }),
  change(v3, 'no links at all', (d) => { d.links = []; }),
  change(v3, 'logins told apart', (d) => { d.apart = [[0, 1, 4], [4, 0]]; }),
  change(v3, 'whose Harpoc it is', (d) => { d.owner = { since: 1_766_000_000_000, name: '測試 Reyes 🦉' }; }),
  change(v3, 'somebody without a name', (d) => { d.owner = { since: 1 }; }),
  change(v3, 'longest name', (d) => { d.owner = { since: 1, name: 'é'.repeat(40) }; }),
  change(v3, 'everyone at their own spot', (d) => { d.friends.forEach((friend, i) => { friend.seat = i * 13; }); }),
  change(v3, 'largest character number', (d) => { d.friends[3].id = 2_147_483_646; d.nextId = 2_147_483_647; }),
];
const bad = [
  change(v3, 'version from the future', (d) => { d.version = 4; }),
  change(v3, 'empty extra details', (d) => { d.records[0][1].memo = ' '; }),
  change(v3, 'extra details too long', (d) => { d.records[0][1].memo = 'x'.repeat(10_001); }),
  change(v3, 'extra details on a note', (d) => { d.records[2][1].memo = 'x'; }),
  change(v3, 'change date of zero', (d) => { d.records[0][1].changedAt = 0; }),
  change(v3, 'change date as text', (d) => { d.records[0][1].changedAt = '1'; }),
  change(v3, 'no earlier passwords in the list', (d) => { d.records[0][1].oldPasswords = []; }),
  change(v3, 'too many earlier passwords', (d) => { d.records[0][1].oldPasswords = Array(6).fill({ value: 'x', replacedAt: 1 }); }),
  change(v3, 'empty earlier password', (d) => { d.records[0][1].oldPasswords[0].value = ''; }),
  change(v3, 'earlier password without a date', (d) => { delete d.records[0][1].oldPasswords[0].replacedAt; }),
  change(v3, 'unknown earlier password detail', (d) => { d.records[0][1].oldPasswords[0].by = 'x'; }),
  change(v3, 'version as text', (d) => { d.version = '3'; }),
  change(v3, 'missing revision', (d) => { delete d.revision; }),
  change(v3, 'negative revision', (d) => { d.revision = -1; }),
  change(v3, 'revision as text', (d) => { d.revision = '7'; }),
  change(v3, 'unknown part', (d) => { d.extra = true; }),
  change(v3, 'old bindings in version 3', (d) => { d.bindings = []; }),
  change(v3, 'missing next number', (d) => { delete d.nextId; }),
  change(v3, 'next number already used', (d) => { d.nextId = 4; }),
  change(v3, 'no places', (d) => { d.rooms = []; }),
  change(v3, 'unknown place design', (d) => { d.rooms[0].theme = 17; }),
  change(v3, 'place name of spaces', (d) => { d.rooms[0].name = ' \u00a0\ufeff'; }),
  change(v3, 'extra place detail', (d) => { d.rooms[0].color = 'red'; }),
  change(v3, 'repeated character', (d) => { d.friends[1].id = 0; }),
  change(v3, 'character number as text', (d) => { d.friends[0].id = '0'; }),
  change(v3, 'character number with a fraction', (d) => { d.friends[0].id = 0.5; }),
  change(v3, 'character name missing', (d) => { delete d.friends[0].name; }),
  change(v3, 'character name of odd spaces', (d) => { d.friends[0].name = '\u3000\u2003'; }),
  change(v3, 'username as number', (d) => { d.friends[0].identity = 5; }),
  change(v3, 'no icon', (d) => { d.friends[0].badge = ''; }),
  change(v3, 'place that does not exist', (d) => { d.friends[0].space = 2; }),
  change(v3, 'unknown sticker', (d) => { d.friends[0].marker = 5; }),
  change(v3, 'photo is null', (d) => { d.friends[0].head = null; }),
  change(v3, 'unknown character detail', (d) => { d.friends[0].secret = 'x'; }),
  change(v3, 'bad outfit', (d) => { d.friends[0].look.hairAssetIds = [1]; }),
  change(v3, 'blank character with a username', (d) => { d.friends[3].identity = 'x'; }),
  change(v3, 'blank character that was deleted', (d) => { d.friends[3].deletedAt = 1; }),
  change(v3, 'deleted date of zero', (d) => { d.friends[4].deletedAt = 0; }),
  change(v3, 'deleted date as text', (d) => { d.friends[4].deletedAt = '1'; }),
  change(v3, 'login without a password', (d) => { d.records.splice(0, 1); d.links = []; }),
  change(v3, 'empty password', (d) => { d.records[0][1].value = ''; }),
  change(v3, 'password for nobody', (d) => { d.records.push([8, d.records[0][1]]); }),
  change(v3, 'password for a blank character', (d) => { d.records.push([3, d.records[0][1]]); }),
  change(v3, 'two passwords for one login', (d) => { d.records.push(d.records[0]); }),
  change(v3, 'note kind does not match', (d) => { d.records[2][1].note = false; }),
  change(v3, 'question without an answer', (d) => { delete d.records[1][1].answer; }),
  change(v3, 'too many misses', (d) => { d.records[1][1].misses = 3; }),
  change(v3, 'wait time as text', (d) => { d.records[1][1].until = '0'; }),
  change(v3, 'link on a note', (d) => { d.links.push([2, d.links[1][1]]); }),
  change(v3, 'link on a login with a question', (d) => { d.links.push([1, d.links[1][1]]); }),
  change(v3, 'link on nobody', (d) => { d.links.push([8, d.links[1][1]]); }),
  change(v3, 'two links for one login', (d) => { d.links.push(d.links[0]); }),
  change(v3, 'same app twice', (d) => { d.links[0][1].apps.push(app); }),
  change(v3, 'app without a certificate', (d) => { d.links[0][1].apps[0].signers = ''; }),
  change(v3, 'unknown app detail', (d) => { d.links[0][1].apps[0].portrait = ''; }),
  change(v3, 'link without a picture', (d) => { delete d.links[0][1].portrait; }),
  ...['https://example.com', 'Example.com', 'example', 'example.com/', '-a.com', 'a..com', '10.0.0.1', 'münchen.de', ' a.com', 'a.com\n']
    .map((site) => change(v3, 'site ' + JSON.stringify(site), (d) => { d.links[0][1].sites = [site]; })),
  change(v3, 'same site twice', (d) => { d.links[0][1].sites = ['a.com', 'a.com']; }),
  change(v3, 'site as number', (d) => { d.links[0][1].sites = [5]; }),
  change(v1, 'version 1 with a deleted date', (d) => { d.friends[0].deletedAt = 1; }),
  change(v1, 'version 1 with a spot', (d) => { d.friends[0].seat = 1; }),
  change(v1, 'version 1 link on a question', (d) => { d.bindings = [[1, d.bindings[0][1]]]; }),
  change(v1, 'version 1 without bindings', (d) => { delete d.bindings; }),
];
const repair = (name, edit, fix) => ({ ...change(v3, name, edit), result: change(v3, '', fix).doc });
const repairable = [
  repair('missing outfit number', (d) => { delete d.friends[0].sprite; }, (d) => { d.friends[0].sprite = 10_000; }),
  repair('outfit number too large', (d) => { d.friends[4].sprite = 4_294_967_295; }, (d) => { d.friends[4].sprite = 10_004; }),
  repair('bad earlier outfit', (d) => { d.friends[1].originSprite = -1; }, (d) => { d.friends[1].originSprite = 10_004; }),
  ...Object.entries({ 'is negative': -1, 'is text': '3', 'is null': null, 'has a fraction': 1.5, 'is too far away': 1_200_000 })
    .map(([name, seat]) => repair('spot ' + name, (d) => { d.friends[0].seat = seat; }, () => {})),
  // A damaged list of different logins is left out. It must never lock anyone out.
  ...Object.entries({ 'is empty': [], 'is text': 'x', 'is null': null, 'has one login alone': [[0]], 'has a login twice': [[0, 0]], 'has a note': [[0, 2]],
    'has a blank character': [[0, 3]], 'has nobody': [[0, 8]], 'has numbers as text': [['0', '4']], 'has a bad group': [[0, 4], 4] })
    .map(([name, apart]) => repair('told apart ' + name, (d) => { d.apart = apart; }, () => {})),
  // Neither must a damaged card.
  ...Object.entries({ 'is text': 'x', 'is null': null, 'has no date': { name: 'Sam' }, 'has a date of zero': { since: 0 }, 'has a date as text': { since: '1' },
    'has an empty name': { since: 1, name: ' ' }, 'has a name of null': { since: 1, name: null }, 'has a name as number': { since: 1, name: 5 },
    'has a name too long': { since: 1, name: 'x'.repeat(41) }, 'has something unknown': { since: 1, email: 'x' } })
    .map(([name, owner]) => repair('owner ' + name, (d) => { d.owner = owner; }, () => {})),
];
const upgrade = [
  { name: 'version 2', doc: v2, result: { ...clone(v2), version: 3 } },
  { name: 'version 1', doc: v1, result: upgraded },
  { ...change(v1, 'version 1 without a next number', (d) => { delete d.nextId; }), result: { ...clone(upgraded), nextId: 5 } },
  { ...change(v1, 'version 1 with nobody', (d) => { d.friends = []; d.records = []; d.bindings = []; delete d.nextId; }),
    result: { ...clone(upgraded), friends: [], records: [], links: [], nextId: 0 } },
];
writeFileSync(new URL('./samples.json', import.meta.url), JSON.stringify({ good, bad, repairable, upgrade }, null, 1) + '\n');
console.log(`${good.length} good, ${bad.length} bad, ${repairable.length} repairable, ${upgrade.length} upgrade samples`);
