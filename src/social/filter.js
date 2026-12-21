// Chat filter for typed messages and player names. Runs on the sender (so honest players get told why a message
// didn't go) and again on every receiver (so a modified client can't push past it).
//
//   check(text) -> { ok, text, why, masked }
//     why: 'empty' | 'contact' (links, emails, handles, phone numbers, street addresses) | 'personal' (asking for age,
//          address, photos...) | 'hate' (slurs, threats, telling people to hurt themselves). Profanity is masked (****).
//   okName(name) -> false for names that would be masked or blocked.
//
// Matching is done on a normalised copy: accents and look-alike letters folded, leetspeak undone (sh1t, @ss, $),
// stretched letters allowed (fuuuck), and spaced-out letters joined (f u c k). Whole-word entries keep ordinary words
// safe (class, Scunthorpe, therapist, cocktail, Niger). The word lists are ROT13 so this file isn't a wall of slurs.

const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const words = (s) => rot(s).split(' ');
// anywhere inside a word / the whole word (plus common endings) / phrases, as ROT13
const BLOCK_ANY = words('avtt sntt genaal genaavr jrgonpx enturnq gbjryurnq crqbcuvy cnrqbcuvy ergneq puvatpubat furznyr cbepuzbaxrl wvtnobb');
const BLOCK_WORD = words('snt qlxr puvax tbbx fcvp xvxr pbba cnxv ornare xlf encr encrq encvat encvfg crqb avtn arteb');
const BLOCK_PHRASE = rot('xvyy lbhefrys|xvyy hefrys|xvyy he frys|xvyy lbhe frys|xvyy lb frys|xvyy lbfrys|arpx lbhefrys|hanyvir lbhefrys|unat lbhefrys|tb qvr|fvrt urvy|urvy uvgyre|juvgr cbjre|tnf gur wrjf|fyvg lbhe jevfgf').split('|');
const MASK_ANY = words('shpx shx sipx sphx cuhpx cuhx fuvg ovgpu ovngpu phag juber fyhg chffl cravf intvan cbea qvyqb oybjwbo unaqwbo wvmm nffubyr nefrubyr onfgneq jnax gjng obyybpx pbpxfhpx qvpxurnq fxnax gvggvr obbovrf uragnv znfgheong betnfz zbgures');
const MASK_WORD = words('nff nffrf nefr qvpx qvpxf pbpx pbpxf gvg gvgf obbo obbof phz frk ahqr ahqrf ubeal zvys afsj cvff cevpx ubr ubrf gubg sx sxa sxvat sxva fug ogpu qpx ow anmv');
// words that start like a blocked stem but are fine
const ALLOW = words('favtt fphagu fuvgnx fuvvgnx fjnax cravfg ergneqn');

// each letter may be stretched (fuuuck); a doubled letter in the stem stays required (nigg vs Niger)
const pat = (stem) => stem.replace(/(.)\1*/g, (run, c) => (run.length > 1 ? `${c}{${run.length},}` : `${c}+`));
const END = '(?:s|es|ed|er|ers|ing|in|y|z)?';
const R = {
  blockAny: BLOCK_ANY.map((s) => new RegExp(pat(s))),
  blockWord: BLOCK_WORD.map((s) => new RegExp(`^${pat(s)}${END}$`)),
  maskAny: MASK_ANY.map((s) => new RegExp(pat(s))),
  maskWord: MASK_WORD.map((s) => new RegExp(`^${pat(s)}${END}$`)),
};

// look-alikes and leetspeak -> letters
const FOLD = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g', '€': 'e', '¡': 'i',
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ѕ': 's', 'ԁ': 'd', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', 'н': 'h', 'ı': 'i' };

// --------------------------------------------------------------------------------------------- tidy
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufeff\uffa0]/g;
const MARKS = '\\u0300-\\u036f\\u0483-\\u0489\\u1ab0-\\u1aff\\u1dc0-\\u1dff\\u20d0-\\u20ff\\ufe20-\\ufe2f';
const ZALGO = new RegExp(`([${MARKS}])[${MARKS}]+`, 'g');
export const MAX = 80;
export function tidy(raw) {
  let s = String(raw ?? '').normalize('NFC').replace(INVISIBLE, '').replace(ZALGO, '$1').replace(/\s+/g, ' ').trim();
  s = s.replace(/(.)\1{4,}/gu, '$1$1$1$1');                                  // !!!!!!!!! -> !!!!
  const up = (s.match(/\p{Lu}/gu) || []).length, lo = (s.match(/\p{Ll}/gu) || []).length;
  if (up >= 6 && up > (up + lo) * 0.7) s = s.toLowerCase().replace(/^\p{Ll}/u, (c) => c.toUpperCase()); // no shouting
  return [...s].slice(0, MAX).join('');
}

// --------------------------------------------------------------------------------------------- contact and personal info
const TLD = '(?:com|net|org|gg|io|co|me|ly|tv|xyz|app|link|ru|us|edu|info|biz|uk|ca|de|fm|to|sh|dev|site|online|club|live|art|lol|cc|ws)';
const CONTACT = [
  /(?:https?:\/\/|www\s*\.)/i,                                                    // links
  new RegExp(`[a-z0-9-]\\.${TLD}\\b|[a-z0-9-]\\s*(?:\\(dot\\)|\\[dot\\]|\\s+dot\\s+)\\s*${TLD}\\b`, 'i'), // example.com, example dot com
  /[a-z0-9._%+-]+\s*(?:@|\(at\)|\[at\])\s*[a-z0-9-]+\.[a-z]{2,}/i,                 // emails
  /\b(?:gmail|yahoo|hotmail|outlook|icloud|protonmail)\b/i,
  /(?:^|[^a-z0-9])@[a-z0-9_.]{2,}/i,                                              // @handles
  /(?:\+?\d[\s().\-]{0,3}){7,}/,                                                  // phone numbers (7+ digits)
  /\b\d{3,5}\s+(?:[a-z]+\s+){0,2}(?:st|street|ave|avenue|rd|road|dr|drive|blvd|boulevard|ln|lane|ct|court|apt|apartment|pl|hwy)\b/i, // street addresses (1401 W Green St)
];
// a platform named together with a handle-like word (bob_42), an ask (add me, dm) or "my snap"
const PLAT = '(?:snap(?:chat)?|sc|insta(?:gram)?|ig|discord|tiktok|kik|telegram|whatsapp|wechat|venmo|cash\\s?app|twitter|onlyfans|reddit|roblox|steam|psn|xbox|gamertag|facebook|fb)';
const PLATFORM = new RegExp(`\\b${PLAT}\\b`, 'i');
const HANDLEISH = [/\b[a-z][a-z0-9_.]*[0-9_][a-z0-9_]*/i, /\b(?:add|follow|dm|message|msg|text|hmu|hit me up)\b/i, new RegExp(`\\b(?:my|mine|ur|your)\\s+${PLAT}\\b`, 'i')];
const PERSONAL = [
  /\bsend\s+(?:me\s+)?(?:a\s+|your\s+|ur\s+|some\s+)?(?:pics?|pictures?|photos?|selfies?|nudes?)\b/i,
  /\b(?:are|r)\s+(?:you|u)\s+(?:home\s+)?alone\b/i,
  /\bwhere\s+(?:do|d)\s+(?:you|u)\s+live\b/i,
  /\b(?:your|ur|what'?s\s+your|whats\s+ur)\s+(?:home\s+)?address\b/i,
  /\bhow\s+old\s+(?:are|r)\s+(?:you|u)\b/i, /\basl\b/i,
  /\b(?:your|ur)\s+(?:real\s+name|phone|number|password)\b/i,
];

// --------------------------------------------------------------------------------------------- words
// normalised letters, each remembering where it came from in the original text
function normalise(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let n = s[i].normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
    for (const ch of n) { const f = FOLD[ch] || ch; out.push({ c: /[a-z]/.test(f) ? f : ' ', i }); }
  }
  return out;
}
function tokens(s) {
  const n = normalise(s), toks = [];
  let cur = null;
  for (const { c, i } of n) {
    if (c === ' ') { if (cur) { toks.push(cur); cur = null; } continue; }
    if (!cur) cur = { w: '', a: i, b: i };
    cur.w += c; cur.b = i;
  }
  if (cur) toks.push(cur);
  // spaced-out letters (f u c k, f.u.c.k) count as one word too
  const joined = [];
  for (let k = 0; k < toks.length;) {
    if (toks[k].w.length !== 1) { k++; continue; }
    let j = k; while (j < toks.length && toks[j].w.length === 1) j++;
    if (j - k >= 3) joined.push({ w: toks.slice(k, j).map((t) => t.w).join(''), a: toks[k].a, b: toks[j - 1].b });
    k = j;
  }
  return { toks: toks.concat(joined), flat: toks.map((t) => t.w).join(' ') };
}
const allowed = (w) => ALLOW.some((a) => w.startsWith(a));

// --------------------------------------------------------------------------------------------- the check
export function check(raw) {
  const text = tidy(raw);
  if (!text) return { ok: false, why: 'empty', text: '' };
  if (CONTACT.some((r) => r.test(text)) || (PLATFORM.test(text) && (HANDLEISH[0].test(text.replace(PLATFORM, ' ')) || HANDLEISH[1].test(text) || HANDLEISH[2].test(text)))) return { ok: false, why: 'contact', text };
  if (PERSONAL.some((r) => r.test(text))) return { ok: false, why: 'personal', text };
  const { toks, flat } = tokens(text);
  const flatSq = ' ' + flat.replace(/(.)\1+/g, '$1') + ' ';
  if (BLOCK_PHRASE.some((p) => flatSq.includes(' ' + p.replace(/(.)\1+/g, '$1') + ' ') || (' ' + flat + ' ').includes(' ' + p + ' '))) return { ok: false, why: 'hate', text };
  const spans = [];
  for (const t of toks) {
    if (allowed(t.w)) continue;
    if (R.blockAny.some((r) => r.test(t.w)) || R.blockWord.some((r) => r.test(t.w))) return { ok: false, why: 'hate', text };
    if (R.maskAny.some((r) => r.test(t.w)) || R.maskWord.some((r) => r.test(t.w))) spans.push([t.a, t.b]);
  }
  if (!spans.length) return { ok: true, text, masked: false };
  // mask from the end so earlier indices stay valid
  spans.sort((x, y) => y[0] - x[0]);
  let out = text, last = Infinity;
  for (const [a, b] of spans) { if (b >= last) continue; out = out.slice(0, a) + '*'.repeat(Math.min(6, Math.max(3, b - a + 1))) + out.slice(b + 1); last = a; }
  return { ok: true, text: out, masked: true };
}
export function okName(n) { const r = check(n); return r.ok && !r.masked; }
// a player name as typed: no control characters or angle brackets, trimmed, at most NAME_MAX characters (then okName).
// The game (multiplayer.js) and the stats server's weekly race boards (workers/stats/src/boards.js) both use these.
export const NAME_MAX = 18;
export function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, NAME_MAX); }
// what the sender sees when a message is held back
export const WHY = {
  contact: "Not sent: links, handles, emails, phone numbers and addresses aren't allowed in chat.",
  personal: "Not sent: please don't ask for personal info.",
  hate: "Not sent: that isn't allowed here.",
};
