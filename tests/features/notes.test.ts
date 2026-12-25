import { describe, expect, it } from '@jest/globals';
import { noUsername } from '../../src/features/demo/same';
import { example, readNotes } from '../../src/features/import/notes';

const owner = (address: string) => /^(?:https:\/\/)?(?:www\.)?([a-z0-9-]+\.[a-z.]+)/i.exec(address)?.[1]?.toLowerCase() ?? null;
const read = (text: string) => readNotes(text, owner);
const short = (text: string) => read(text).found.map(({ name, identity, password }) => [name, identity, password]);

describe('logins pasted from notes', () => {
  it('reads three lines each, with or without empty lines between', () => {
    const three = [['Facebook', '091292782732', 'abajabaja'], ['Gmail', 'ana@example.com', 'made-up-2']];
    const lines = three.map((login) => login.join('\n'));
    for (const text of [lines.join('\n\n'), lines.join('\n'), lines.join('\r\n \r\n\r\n'), '\n\n' + lines.join('\n\n\n') + '\n', three.flat().join('\n\n')])
      expect(short(text)).toEqual(three);
    expect(short('Facebook\n091292782732\nabajabaja')).toEqual([three[0]]);
  });
  it('reads its own example', () => {
    expect(short(example.map((login) => login.join('\n')).join('\n\n'))).toEqual(example);
  });
  it('keeps a password exactly as written, apart from marks at its ends', () => {
    expect(short('Shop\nana\n  p a:ss,"w\'ö漢🐱=\u200b ')).toEqual([['Shop', 'ana', 'p a:ss,"w\'ö漢🐱=']]);
    // One label alone could be part of a real password, unless it's clearly written in front of it. Then the list says so.
    expect(short('Shop\nana\npass:1234')).toEqual([['Shop', 'ana', 'pass:1234']]);
    expect(read('Shop\nana\nPassword: Blue-Mango-7').found[0]).toMatchObject({ password: 'Blue-Mango-7', label: 'Password:' });
    expect(read('Shop\nana\nBlue-Mango-7').found[0]).not.toHaveProperty('label');
  });
  it('takes labels and bullets away when someone wrote them', () => {
    expect(short('• Shop\nUsername: ana\nPassword: made: up')).toEqual([['Shop', 'ana', 'made: up']]);
    expect(short('2. Shop\nana\npw')).toEqual([['Shop', 'ana', 'pw']]);
    expect(short('7. Heaven\nana\n1. pw')).toEqual([['Heaven', 'ana', '1. pw']]);
    for (const user of ['Email address', 'E-mail', 'Phone number', 'Email / username', 'User ID', 'Mobile no.'])
      expect(short(`Site: Shop\n${user}: ana\nPassword: pw`)).toEqual([['Shop', 'ana', 'pw']]);
    expect(short('- Shop\n- ana@example.com\n- Blue-Mango-7')).toEqual([['Shop', 'ana@example.com', 'Blue-Mango-7']]);
    expect(short('* Door\n* -\n* 4821')).toEqual([['Door', noUsername, '4821']]);
    expect(short('Shop\nana\n- pw')).toEqual([['Shop', 'ana', '- pw']]);
  });
  it('understands a missing username and a website as the name', () => {
    expect(short('Door\n-\n4821')).toEqual([['Door', noUsername, '4821']]);
    expect(read('https://www.shopee.ph/login?x=1\nana\npw').found[0]).toMatchObject({ name: 'Shopee', sites: ['shopee.ph'] });
    expect(read('Dr. Reyes\nana\npw').found[0]).toMatchObject({ name: 'Dr. Reyes', sites: [] });
  });
  it('never guesses, and never loses a login without saying so', () => {
    const { found, skipped } = read('Shop\nana\npw\n\nMail\nsecret-password\n\nBank\nana\npw\nPIN 1234\nMore\n\nLong\nana\n' + 'x'.repeat(5000));
    expect(found.map(({ name }) => name)).toEqual(['Shop']);
    expect(skipped).toEqual([{ name: 'Mail', why: 'threeLines' }, { name: 'Some lines', why: 'unclear' }, { name: 'Long', why: 'tooLong' }]);
    expect(JSON.stringify(skipped)).not.toContain('secret-password');
    // A line on its own, or the start of what follows it, could be a password.
    for (const text of ['Netflix\nana\n\nMade-up-9', 'Netflix\nana\n\nMade-up-9\nShop'])
      expect(JSON.stringify(read(text).skipped)).not.toContain('Made-up-9');
    expect(read('  \n\n ')).toEqual({ found: [], skipped: [], codes: 0 });
  });
});
