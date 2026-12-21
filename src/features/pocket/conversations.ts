// Lines are fixed and public. Never compose dialogue from account or badge text.
const lines = [
  ['😊 Hi there!', '👋 Hey you!'],
  ['😤 My toes!', '😳 So sorry!'],
  ['🥱 Nap time?', '😴 Already…'],
  ['😂 Nice hair!', '😎 Thanks!'],
  ['😮 A cat!', '🥹 So tiny!'],
  ['😋 Ice cream?', '🤩 Two scoops!'],
  ['😠 You’re late!', '😅 I ran!'],
  ['🥺 A hug?', '🤗 Always!'],
  ['🤔 A secret?', '🤐 Lips sealed!'],
  ['😆 Race you!', '😏 You’re on!'],
] as const;
export const exchange = (index: number) => lines[index % lines.length]!;
export type Meeting = { a: number; b: number; index: number; reply: boolean };
export function reaction(talk: Meeting | undefined, id: number) {
  if (!talk || (id !== talk.a && id !== talk.b)) return;
  const pair = exchange(talk.index);
  const replies = id === talk.b;
  const text = pair[replies ? 1 : 0];
  return replies === talk.reply ? text : text.split(' ')[0];
}

// The resident keeps their voice across wardrobe, room and badge changes.
const protests = [
  ['😤 Let go of me!', '😠 Put me down!'],
  ['🥺 Gently, please!', '😳 Too high!'],
  ['😱 My wallet!', '😵 I feel dizzy!'],
  ['😎 No remixes!', '🎧 My headphones!'],
  ['🧐 Unhand me!', '😑 How rude.'],
  ['😅 I’m on a call!', '😩 My inbox!'],
  ['😂 That tickles!', '🙃 Wrong way!'],
  ['😤 No cheating!', '👾 Rage quit!'],
  ['😬 Turbulence!', '😨 Where’s my bag?'],
  ['😧 My groceries!', '😖 Spare the eggs!'],
  ['😌 I can walk!', '🥾 Feet down!'],
  ['🤫 Shh! I’m reading!', '😩 Lost my page!'],
  ['😡 My pizza!', '😰 Keep it level!'],
  ['😯 Wet paint!', '🙈 My masterpiece!'],
  ['😴 Five more mins…', '🥱 Nap in progress!'],
] as const;
const funnyProtests = [
  'My legs! My LEGS!', 'This is kidnapping!', 'I am not luggage!', 'My hair looked perfect!',
  'I left the stove on!', 'Wrong Uber!', 'Tell my cat I love her!', 'I have rights!',
];
export function protest(id: number, turn: number) {
  const phrase = turn % 4;
  if (phrase === 0) return 'AAAAAAA!';
  if (phrase === 3) return funnyProtests[id % funnyProtests.length]!;
  return protests[id % protests.length]![phrase - 1]!;
}

// One short ambient line, then at least six seconds of nonverbal activity.
// Keep the speaker and wording stable even when the crowd changes order.
export type AmbientLine = { sprite: number; text: string; start: number };
export function ambientLine(
  previous: AmbientLine | undefined,
  candidate: { sprite: number; text: string } | undefined,
  tick: number,
  quiet: boolean,
): AmbientLine | undefined {
  if (quiet) return undefined;
  if (previous && tick - previous.start < 18) return previous;
  if (tick % 74 === 18 && candidate) return { ...candidate, start: tick };
  return undefined;
}
