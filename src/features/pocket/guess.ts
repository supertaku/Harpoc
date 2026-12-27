import { logoFor } from './logos';
import { arrivals, templates, type Space } from './model';

// Friendly first guesses from what a login is called. The person can always change them.
const kinds: [RegExp, string, number[]][] = [
  [/facebook|\bfb\b|messenger|instagram|\binsta\b|\big\b|tik ?tok|twitter|^x$|\bx\.com\b|discord|telegram|viber|whats ?app|reddit|pinterest|snap ?chat|^snap$/, '💬', [9]],
  [/\b(sss|philhealth|pag-?ibig|bir|gov|psa|dfa|lto)\b/, '🏛️', [16]],
  [/bank|pay|cash|wallet|maya|bdo|bpi|tonik|cimb|go ?tyme|\bpnb\b|rcbc|\bcbc\b|\baub\b|hsbc|pbcom|east ?west|union ?digital|\buno digital|\bkomo\b|palawan express|asia united|\bcoins\b|loan|insur/, '🏦', [1]],
  [/game|playstation|nintendo|epicgames|steam|xbox|roblox|minecraft/, '🎮', [4, 15]],
  [/spotify|music|radio/, '🎵', [15]],
  [/netflix|movie|cinema|video|you ?tube|\byt\b|stream|tv\b/, '🎬', []],
  [/shop|store|lazada|shopee|amazon|market|\bmall|zalora|ebay|shein|temu/, '🛍️', [6]],
  [/\bwork|office|linked ?in\b|work ?sched|pen ?brothers|darwin ?box|jobstreet|zoom|slack|teams|job|notion|trello|asana/, '💼', [13]],
  [/school|study|college|univ|class|learn|duolingo|coursera|udemy|canvas|quizlet/, '🎓', [8]],
  [/mail|outlook/, '✉️', []],
  [/caf[eé]|coffee|tea\b|food|pizza|burger|restaurant|kitchen|grab/, '☕', [9]],
  [/travel|flight|airline|hotel|trip|airbnb/, '✈️', [5]],
  [/health|clinic|doctor|gym|fit/, '💚', []],
  [/wi-?fi|internet|router|globe|smart|pldt/, '📶', []],
  [/photo|camera|picture/, '📷', []],
  [/\bbook|library|\bread|kindle|wattpad/, '📚', [8]],
  [/\bgit|code|develop|server|hosting|figma|canva|design/, '💻', [13]],
  [/news|times|magazine|medium|blog/, '📰', []],
  [/tax|electric|meralco|water|bills?\b|rent\b/, '🧾', []],
  [/icloud|dropbox|onedrive|drive\b|cloud|storage/, '☁️', []],
  [/apple/, '🍎', []],
  [/microsoft|windows|adobe/, '🖥️', []],
  [/google/, '🔎', []],
  [/chatgpt|openai|claude|gemini/, '🤖', []],
  [/car\b|taxi|ride|uber|angkas|fuel|toll/, '🚗', []],
  [/dating|tinder|bumble/, '💘', []],
];
const kindOf = (name: string) => kinds.find(([words]) => words.test(name.toLowerCase()));

export const plainKey = '🔑';

export const guessBadge = (name: string) => logoFor(name) ?? kindOf(name)?.[1] ?? plainKey;

/** The real logo for a login that still has the plain icon Harpoc once guessed for it. Never replaces somebody's own choice. */
export function newLogo({ name, badge }: { name: string; badge: string }) {
  return badge === plainKey || badge === kindOf(name)?.[1] ? logoFor(name) : undefined;
}

// A place worth building for this login: one that suits it, and that the town has neither
// by kind nor by name.
export function placeToBuild(name: string, rooms: Space[]) {
  const theme = kindOf(name)?.[2][0];
  if (theme === undefined || guessPlace(name, rooms) !== undefined) return undefined;
  const title = templates[theme]!.name.toLowerCase();
  return rooms.some((room) => room.name.toLowerCase() === title) ? undefined : theme;
}

const cozyHome = templates.findIndex(({ name }) => name === 'Cozy home');

export function guessPlace(name: string, rooms: Space[]) {
  const kind = kindOf(name);
  // Films, email, bills and the like have no place of their own. They live at home.
  const themes = kind ? (kind[2].length ? kind[2] : [cozyHome]) : [];
  // Newcomers only stop by there. It is nobody's own place.
  const found = rooms.findIndex(({ name, theme }) => themes.includes(theme) && name !== arrivals.name);
  return found < 0 ? undefined : found;
}
