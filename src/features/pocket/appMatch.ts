import type { AutofillApp } from '../demo/autofill';

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Apps on this phone that sound like the name of a login, best first. Only ever a suggestion:
 * any app can call itself anything, so a person has to tap it.
 */
export function matchApps(name: string, apps: AutofillApp[], most = 3) {
  const wanted = plain(name);
  if (wanted.length < 2) return [];
  const rank = (label: string) => {
    const app = plain(label);
    if (!app) return 0;
    if (app === wanted) return 4;
    if (wanted.length > 2 && app.startsWith(wanted)) return 3;
    // "My Facebook account" means Facebook.
    if (app.length > 2 && ` ${wanted} `.includes(` ${app} `)) return 2;
    return wanted.length > 2 && ` ${app}`.includes(` ${wanted}`) ? 1 : 0;
  };
  return apps.map((app) => ({ app, score: rank(app.label) })).filter(({ score }) => score)
    .sort((a, b) => b.score - a.score || a.app.label.length - b.app.label.length).slice(0, most).map(({ app }) => app);
}
