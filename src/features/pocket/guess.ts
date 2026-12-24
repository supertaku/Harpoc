import { marks } from './badgeLibrary';
import { templates, type Space } from './model';

// Friendly first guesses from what a login is called. The person can always change them.
const kinds: [RegExp, string, number[]][] = [
  [/facebook|messenger|instagram|tiktok|twitter|discord|telegram|viber|whatsapp|reddit|pinterest|snapchat/, '💬', [9]],
  [/\b(sss|philhealth|pag-?ibig|bir|gov|psa|dfa|lto)\b/, '🏛️', [16]],
  [/bank|pay|cash|wallet|maya|bdo|bpi|unionbank|tonik|cimb|gotyme|loan|insur/, '🏦', [1]],
  [/game|playstation|nintendo|epicgames|steam|xbox|roblox|minecraft/, '🎮', [4, 15]],
  [/spotify|music|radio/, '🎵', [15]],
  [/netflix|movie|cinema|video|youtube|stream|tv\b/, '🎬', []],
  [/shop|store|lazada|shopee|amazon|market|\bmall|zalora|ebay|shein|temu/, '🛍️', [6]],
  [/\bwork|office|linkedin|jobstreet|zoom|slack|teams|job/, '💼', [13]],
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

export function guessBadge(name: string) {
  const known = marks.find((mark) => /\w/.test(mark) && name.toLowerCase().includes(mark.toLowerCase()));
  return known ?? kindOf(name)?.[1] ?? plainKey;
}

// A place worth building for this login: one that suits it, and that the town has neither
// by kind nor by name.
export function placeToBuild(name: string, rooms: Space[]) {
  const theme = kindOf(name)?.[2][0];
  if (theme === undefined || guessPlace(name, rooms) !== undefined) return undefined;
  const title = templates[theme]!.name.toLowerCase();
  return rooms.some((room) => room.name.toLowerCase() === title) ? undefined : theme;
}

export function guessPlace(name: string, rooms: Space[]) {
  const themes = kindOf(name)?.[2] ?? [];
  const found = rooms.findIndex(({ theme }) => themes.includes(theme));
  return found < 0 ? undefined : found;
}
