import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// A strip with another number of drawings than the code expects shows empty or missing ones.
const root = path.join(__dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const native = 'modules/harpoc-feedback/android/src/main/';

function size(file: string) {
  const data = readFileSync(path.join(root, file));
  expect(data.toString('latin1', 12, 16)).toBe('VP8X');
  return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
}
const python = read('scripts/assets/pip_acts.py');
const drawn = Object.fromEntries([...python.slice(python.indexOf('ACTS = dict('), python.indexOf('LOOPS = ')).matchAll(/(\w+)=\(\w+, (\d+)\)/g)].map((m) => [m[1]!, Number(m[2])]));
const loops = [...python.match(/LOOPS = \(([^)]+)\)/)![1]!.matchAll(/'(\w+)'/g)].map((m) => m[1]!);

const app = [...read('src/features/pocket/PipActor.tsx').matchAll(/(\w+): \{ art: require\('\.\.\/\.\.\/\.\.\/([^']+)'\), frames: (\d+), loop: (\w+), pose: (\d+)/g)]
  .map((m) => ({ name: m[1]!, file: m[2]!, frames: Number(m[3]), loop: m[4] === 'true', pose: Number(m[5]) }));
const phone = [...read(native + 'java/expo/modules/harpocfeedback/PipView.kt').matchAll(/[A-Z]+\(R\.drawable\.harpoc_act_(\w+), (\d+), (\w+), (\d+)/g)]
  .map((m) => ({ name: m[1]!, file: `${native}res/drawable-nodpi/harpoc_act_${m[1]}.webp`, frames: Number(m[2]), loop: m[3] === 'true', pose: Number(m[4]) }));

describe('Pip’s film strips', () => {
  it('finds every act', () => {
    expect(app.length).toBe(readdirSync(path.join(root, 'assets/pocket/pip')).length);
    expect(phone.length).toBe(readdirSync(path.join(root, native, 'res/drawable-nodpi')).filter((name) => name.startsWith('harpoc_act_')).length);
  });
  it.each([...app.map((act) => ['app', act] as const), ...phone.map((act) => ['phone', act] as const)].map(([where, act]) => [`${act.name} (${where})`, act] as const))('%s matches its drawings', (_name, act) => {
    const { width, height } = size(act.file);
    expect(width % 5).toBe(0);
    expect(height).toBe((width / 5) * Math.ceil(act.frames / 5));
    expect(act.frames).toBe(drawn[act.name]);
    expect(act.loop).toBe(loops.includes(act.name));
    expect(act.pose).toBeLessThan(act.frames);
  });
});
