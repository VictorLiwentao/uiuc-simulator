// Cloudflare Web Analytics: visits by country, device and browser, and load speed, on the site owner's Cloudflare
// dashboard. No cookies and nothing personal. Only the real site loads it: never a local or test copy (REPORT, api.js),
// never an automated browser (the tours and checks). It starts with the page (once the page itself has loaded), not
// when the game is ready, so a visitor who leaves during a long phone load still counts; it is one small file, so the
// game's own downloads don't notice. TOKEN: the site's beacon token from Cloudflare (Web Analytics > the site > Manage
// site); it is public by design (it sits in the page for every visitor). Empty means off.
import { REPORT } from './api.js';

const TOKEN = '5d54f6d3bcdb4876909f57e0f80adea0';

export function startWebAnalytics() {
  try {
    if (!TOKEN || !REPORT || navigator.webdriver || !/(^|\.)illinoissimulator\.com$/.test(location.hostname)) return;
    const add = () => {
      const s = document.createElement('script');
      s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      s.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN, spa: false }));
      document.head.appendChild(s);
    };
    if (document.readyState === 'complete') add(); else addEventListener('load', add, { once: true });
  } catch { /* no analytics: the game does not care */ }
}
