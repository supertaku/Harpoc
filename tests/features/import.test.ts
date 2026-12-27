import { describe, expect, it } from '@jest/globals';
import { arrange } from '../../src/features/import/arrange';
import { guessPlace } from '../../src/features/pocket/guess';
import { arrivals as station, isNew, shownAs } from '../../src/features/pocket/model';
import { matchColumns, readLogins, understood } from '../../src/features/import/logins';
import { noUsername } from '../../src/features/demo/same';
import { readTable } from '../../src/features/import/table';

const owner = (address: string) => {
  const host = /^(?:https:\/\/)?([^/:]+)/.exec(address)?.[1] ?? '';
  return /^[\w.-]+\.[a-z]+$/.test(host) ? host.split('.').slice(-2).join('.') : null;
};
const read = (text: string) => {
  const table = readTable(text)!;
  const columns = matchColumns(table.header);
  return { ...readLogins(table, columns, owner), columns };
};
const odd = '"a,b;c\'\\ |é漢🐱%00=<>&  ';

describe('password files from other apps', () => {
  // Made-up logins, in the layout each app uses.
  it.each([
    ['Google', 'name,url,username,password,note\naccounts.google.com,https://accounts.google.com/signin,ana@example.com,made-up-1,hello'],
    ['Bitwarden', 'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n,,login,Google,hello,,0,https://accounts.google.com,ana@example.com,made-up-1,'],
    ['Firefox', '"url","username","password","httpRealm","formActionOrigin","guid","timeCreated","timeLastUsed","timePasswordChanged"\n"https://accounts.google.com","ana@example.com","made-up-1",,"","{x}","1600000000000","1600000000000","1600000000001"'],
    ['Apple', 'Title,URL,Username,Password,Notes,OTPAuth\nGoogle,https://accounts.google.com/,ana@example.com,made-up-1,hello,'],
    ['Dashlane', 'username,username2,username3,title,password,note,url,category,otpUrl\nana@example.com,,,Google,made-up-1,hello,https://accounts.google.com,,'],
    ['NordPass', 'name,url,additional_urls,username,password,note,cardholdername,cardnumber,type\nGoogle,https://accounts.google.com,,ana@example.com,made-up-1,hello,,,password'],
  ])('reads one from %s', (_app, text) => {
    const { found, skipped, columns } = read(text);
    expect(understood(columns)).toBe(true);
    expect(skipped).toEqual([]);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ name: 'Google', identity: 'ana@example.com', password: 'made-up-1', sites: ['google.com'], packages: [] });
  });

  it('asks about columns it does not know', () => {
    expect(understood(matchColumns(['Where', 'Who', 'Code word']))).toBe(false);
  });

  it('keeps every odd symbol, comma and line break in a password', () => {
    const value = odd + '\n' + odd;
    const { found } = read(`name,url,username,password,note\r\nX,https://x.com,me,"${value.replaceAll('"', '""')}",\r\n`);
    expect(found[0]!.password).toBe(value);
  });

  it('understands other separators and a hidden mark at the start', () => {
    expect(read('\ufeffname;url;username;password\nShop;https://shop.com;me;a,b').found[0]!.password).toBe('a,b');
    expect(read('name\turl\tusername\tpassword\nShop\thttps://shop.com\tme\tpw').found[0]!.name).toBe('Shop');
  });

  it('turns down files that are cut off, empty or not a table', () => {
    expect(readTable('name,password\nX,"never closed')).toBeUndefined();
    expect(readTable('')).toBeUndefined();
    expect(readTable('just some words')).toBeUndefined();
  });

  it('never loses a row without saying so', () => {
    const { found, skipped, codes } = read('name,url,username,password,note,totp\nA,https://a.com,me,,,\nB,https://b.com,,pw,,otpauth://x\nC,,,,keep this,\nD,https://d.com,me,pw,' + 'x'.repeat(10001) + ',');
    expect(skipped).toEqual([{ name: 'A', why: 'noPassword' }, { name: 'D', why: 'tooLong' }]);
    expect(found.map(({ name, identity, note }) => [name, identity, !!note])).toEqual([['B', noUsername, false], ['C', 'Private note', true]]);
    expect(codes).toBe(1);
  });

  it('names logins from the website or app when there is no name', () => {
    const { found } = read('name,url,username,password\n,https://www.shopee.ph/login,me,pw\n,android://abc==@com.globe.gcash.android/,me,pw');
    expect(found[0]!.name).toBe('Shopee');
    expect(found[1]).toMatchObject({ name: 'GCash', packages: ['com.globe.gcash.android'], sites: [] });
  });
});

describe('finding everyone a place', () => {
  const login = (name: string) => ({ found: { name, identity: 'me', password: 'pw', memo: '', sites: [], packages: [] } });
  const home = [{ name: 'Home', theme: 14 }, { name: 'Downtown', theme: 1 }];
  it('keeps everyone together in New arrivals, whatever they are for, in one outfit', () => {
    const { arrivals, build, space } = arrange([login('Beachside Bank'), login('Sunny Café'), login('Thing')], home);
    expect(build.map(({ name }) => name)).toEqual(['New arrivals']);
    expect(space).toBe(2);
    expect(arrivals.map(({ look }) => look.space)).toEqual([2, 2, 2]);
    expect(arrivals.every(({ look }) => isNew(look, [...home, ...build.map(shownAs)]))).toBe(true);
    expect(arrivals.map(({ look }) => look.badge)).toEqual(['🏦', '☕', '🔑']);
  });
  it('uses the New arrivals that is there already', () => {
    const { arrivals, build, space } = arrange([login('Thing')], [home[0]!, station, home[1]!]);
    expect([build, space, arrivals[0]!.look.space]).toEqual([[], 1, 1]);
  });
  it('builds nothing when nobody new moves in', () => {
    expect(arrange([{ ...login('Thing'), replaces: 4 }], home)).toMatchObject({ build: [], space: undefined, arrivals: [{ replaces: 4 }] });
  });
  it('never picks New arrivals as the home of a login someone adds', () => {
    expect(guessPlace('City museum psa', [{ ...station, name: 'Museum' }])).toBe(0);
    expect(guessPlace('City museum psa', [station])).toBeUndefined();
  });
});
