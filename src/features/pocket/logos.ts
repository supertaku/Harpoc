type Logo = { mark: string; image?: number; words: RegExp };
const logo = (mark: string, words: RegExp, image?: number): Logo => ({ mark, words, image });

// The official app icons, so people know a login at first glance. Sources are in assets/pocket/badges/README.md.
// `words` finds one from what a login is called, in small letters. The first match wins.
export const bankLogos = [
  logo('BDO', /\bbdo/, require('../../../assets/pocket/badges/bdo.jpg')),
  logo('BPI', /\bbpi/, require('../../../assets/pocket/badges/bpi.png')),
  logo('GCash', /\bg-? ?cash/, require('../../../assets/pocket/badges/gcash.png')),
  logo('Maya', /\b(pay)?maya\b/, require('../../../assets/pocket/badges/maya.png')),
  logo('Metrobank', /metro ?bank/, require('../../../assets/pocket/badges/metrobank.jpg')),
  logo('Landbank', /\bland ?bank/, require('../../../assets/pocket/badges/landbank.png')),
  logo('UnionDigital', /union ?digital/, require('../../../assets/pocket/badges/uniondigital.png')),
  logo('UnionBank', /union ?bank/, require('../../../assets/pocket/badges/unionbank.png')),
  logo('Security Bank', /security ?bank/, require('../../../assets/pocket/badges/securitybank.png')),
  logo('PNB', /\bpnb\b|philippine national bank/, require('../../../assets/pocket/badges/pnb.png')),
  logo('RCBC', /\brcbc/, require('../../../assets/pocket/badges/rcbc.png')),
  logo('China Bank', /china ?bank|\bcbc\b/, require('../../../assets/pocket/badges/chinabank.png')),
  logo('EastWest', /east ?west/, require('../../../assets/pocket/badges/eastwest.png')),
  logo('PSBank', /\bps ?bank/, require('../../../assets/pocket/badges/psbank.jpg')),
  logo('GoTyme', /go ?tyme/, require('../../../assets/pocket/badges/gotyme.png')),
  logo('MariBank', /mari ?bank|\bsea ?bank/, require('../../../assets/pocket/badges/maribank.png')),
  logo('Tonik', /\btonik/, require('../../../assets/pocket/badges/tonik.png')),
  logo('CIMB', /\bcimb/, require('../../../assets/pocket/badges/cimb.png')),
  logo('AUB', /\baub\b|asia united/, require('../../../assets/pocket/badges/aub.png')),
  logo('Maybank', /\bmay ?bank/, require('../../../assets/pocket/badges/maybank.png')),
  logo('HSBC', /\bhsbc/, require('../../../assets/pocket/badges/hsbc.png')),
  logo('UNO Digital', /\buno ?(digital|bank)/, require('../../../assets/pocket/badges/uno.png')),
  logo('OwnBank', /\bown ?bank/, require('../../../assets/pocket/badges/ownbank.png')),
  logo('Komo', /\bkomo\b/, require('../../../assets/pocket/badges/komo.png')),
  logo('PBCOM', /\bpbcom/, require('../../../assets/pocket/badges/pbcom.jpg')),
  logo('Bank of Commerce', /bank ?of ?commerce|\bbankcom/, require('../../../assets/pocket/badges/bankofcommerce.png')),
  logo('Veterans Bank', /veterans ?bank/, require('../../../assets/pocket/badges/veterans.png')),
  logo('Sterling Bank', /sterling ?bank/, require('../../../assets/pocket/badges/sterling.jpg')),
  logo('PalawanPay', /palawan ?(pay|express)/, require('../../../assets/pocket/badges/palawanpay.png')),
  logo('Coins.ph', /\bcoins(\.| )?ph\b|^coins$/, require('../../../assets/pocket/badges/coins.png')),
  logo('PayPal', /pay ?pal/, require('../../../assets/pocket/badges/paypal.png')),
];
export const appLogos = [
  logo('Gmail', /\bgmail/),
  logo('Viber', /\bviber/, require('../../../assets/pocket/badges/viber.jpg')),
  logo('Messenger', /messenger/, require('../../../assets/pocket/badges/messenger.png')),
  logo('Facebook', /facebook|\bfb\b/, require('../../../assets/pocket/badges/facebook.png')),
  logo('Instagram', /instagram|\binsta\b|\big\b/, require('../../../assets/pocket/badges/instagram.png')),
  logo('TikTok', /tik ?tok/, require('../../../assets/pocket/badges/tiktok.png')),
  logo('YouTube', /you ?tube|\byt\b/, require('../../../assets/pocket/badges/youtube.png')),
  logo('Snapchat', /snap ?chat|^snap$/, require('../../../assets/pocket/badges/snapchat.png')),
  logo('X', /twitter|\bx\.com\b|^x$/, require('../../../assets/pocket/badges/x.jpg')),
  logo('WhatsApp', /whats ?app/, require('../../../assets/pocket/badges/whatsapp.png')),
  logo('Telegram', /telegram/, require('../../../assets/pocket/badges/telegram.png')),
  logo('Discord', /discord/, require('../../../assets/pocket/badges/discord.png')),
  logo('Reddit', /\breddit/, require('../../../assets/pocket/badges/reddit.png')),
  logo('Pinterest', /pinterest/, require('../../../assets/pocket/badges/pinterest.png')),
  logo('LinkedIn', /linked ?in\b/, require('../../../assets/pocket/badges/linkedin.png')),
  logo('WorkSched', /work ?sched\b/),
  logo('Penbrothers', /pen ?brothers/, require('../../../assets/pocket/badges/penbrothers.webp')),
  logo('Darwinbox', /darwin ?box/, require('../../../assets/pocket/badges/darwinbox.png')),
  logo('Spotify', /spotify/),
  logo('Netflix', /netflix/, require('../../../assets/pocket/badges/netflix.png')),
  logo('Shopee', /\bshopee/, require('../../../assets/pocket/badges/shopee.png')),
  logo('Lazada', /\blazada/, require('../../../assets/pocket/badges/lazada.png')),
  logo('Grab', /\bgrab\b/, require('../../../assets/pocket/badges/grab.png')),
];
const all = [...bankLogos, ...appLogos];
const known = new Map(all.map((item) => [item.mark, item]));

export const isLogo = (mark: string) => known.has(mark);
/** Nothing for the few that are drawn in code. */
export const logoImage = (mark: string) => known.get(mark)?.image;
/** The logo of what a login is called, if it is a well-known app or bank. */
export const logoFor = (name: string) => all.find(({ words }) => words.test(name.toLowerCase()))?.mark;
