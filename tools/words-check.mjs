// Wording check: a phone has no keys, so no text a phone player can read may name one. Every string in src/ goes through
// touchWords (src/input.js) as a phone would, and this fails on each that still says "press R" or "(B)" afterwards.
// A text that is chosen by device has to say so on its own line (say, byHand, isTouch) and is left alone; so is a table
// of such pairs, from a comment with "words-check: say" to the line that closes it.
//   node tools/words-check.mjs [--all]     (--all: also the texts that were changed, as a phone shows them)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} }); globalThis.location = { search: '' }; globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: () => null, setItem() {} };
const ROOT = fileURLToPath(new URL('../src/', import.meta.url)), ALL = process.argv.includes('--all');
const { touchWords } = await import('../src/input.js');

// the strings of a module: [text, line]. A template's ${…} reads as a word; strings inside one are found as well
function strings(src) {
  const out = []; let i = 0, line = 1, prev = '';
  const quoted = (q) => { const at = line; let s = ''; i++; while (i < src.length && src[i] !== q) { if (src[i] === '\n') line++; if (src[i] === '\\') { s += src[i + 1] === 'n' ? '\n' : src[i + 1]; i += 2; } else s += src[i++]; } i++; out.push([s, at]); };
  const template = () => { const at = line; let s = ''; i++; while (i < src.length && src[i] !== '`') { if (src[i] === '\n') line++; if (src[i] === '\\') { s += src[i + 1]; i += 2; } else if (src[i] === '$' && src[i + 1] === '{') { i += 2; code('}'); s += 'x'; } else s += src[i++]; } i++; out.push([s, at]); };
  const code = (end) => {
    let depth = 0;
    while (i < src.length) {
      const c = src[i], d = src[i + 1];
      if (c === '\n') { line++; i++; continue; }
      if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
      if (c === "'" || c === '"') { quoted(c); prev = 'x'; continue; }
      if (c === '`') { template(); prev = 'x'; continue; }
      if (c === '/' && (/[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || !prev || /\b(return|typeof|case|in|of)\s*$/.test(src.slice(Math.max(0, i - 10), i)))) {   // a regular expression
        let set = false; i++; while (i < src.length && (set || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; i++; } i++; prev = 'x'; continue;
      }
      if (c === '{') depth++; else if (c === '}') { if (end && !depth) { i++; prev = 'x'; return; } depth--; }
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  };
  code(''); return out;
}
const VERBS = '(?:[Pp]ress|[Hh]it|[Tt]ap|[Mm]ash|[Hh]old|[Uu]se|[Pp]ush)(?:ing)?';
const NAMES = [
  new RegExp(`\\b${VERBS} (?:<kbd>)?(?:[A-Z]|Shift|Esc|Enter|Tab|Space|WASD|Ctrl)(?:</kbd>)?(?![\\w'.-]|\\s[A-Z][a-z])`),   // press R
  /(?:^|\s)\((?:Shift|Esc|Enter|Tab|Space|WASD|[A-Z])(?:(?: ?\/ ?| or )[A-Z])*(?: to [^)]*)?\)/,                                    // (B), (B / V to step off)
  /(?:^|[(.!?:;·…] ?|then )E(?=\)|:| (?:on|when|to|at|again|right|for|as|next|changes)\b)/,                                     // E to sit
  /<kbd>(?:[A-Z]|Shift|Esc|Enter|Tab|Space)<\/kbd>/,
];
// what isn't about a key, or never reaches a phone
const FINE = [/\bE = /, /\bgl_|vec[234]|uniform |float /, /^\s*(?:#|\.|@)[\w-]+[^{]*\{/, /class=\"pk-back\"/];
// American spelling, as on the campus itself: in texts people read (a phrase, or a word with a capital), not in names in the code
const BRITISH = /\b(?:colour\w*|favourite\w*|neighbour\w*|centred?|centres|(?-i:theatres?)|metres?|greys?|travell(?:ed|er|ers|ing)|cancell(?:ed|ing)|realis(?:e|es|ed|ing)|recognis\w+|organis(?:e|es|ed|er|ers|ing|ation)|apologise\w*|honour\w*|humour|flavour\w*|harbour|catalogue|programme|plough\w*|tyres?|kerbs?|whilst|licence|defence|offence|practis(?:e|es|ed|ing)|jeweller\w*|moustache|aeroplane|storeys?|cosy|mould\w*|maths|draughts?)\b/i;
const PHRASE = /[A-Za-z][a-z']+[,.!?]? [a-z']+/;
const files = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) files.push(p); } })(ROOT);
const uk = [], bad = [], changed = []; let n = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8'), lines = src.split('\n'), at = path.relative(ROOT, f); let table = false;
  const chosen = lines.map(t => { if (t.includes('words-check: say')) table = true; else if (/^[}\]]/.test(t)) table = false; return table || /\b(?:isTouch|byHand|say\(|K\(|keys \?|hand \?)/.test(t); });
  for (const [s, l] of strings(src)) {
    if (/[a-z]{2}/.test(s) && BRITISH.test(s) && (PHRASE.test(s) || /^[A-Z]/.test(s)) && !/pack failed|^import /.test(s) && !FINE.some(r => r.test(s))) uk.push(`src/${at}:${l}  "${BRITISH.exec(s)[0]}" in: ${s.slice(Math.max(0, BRITISH.exec(s).index - 50), BRITISH.exec(s).index + 60).replace(/\s+/g, ' ')}`);
    if (!/[a-z]{2}/.test(s) || FINE.some(r => r.test(s)) || chosen[l - 1]) continue;
    n++; const t = touchWords(s); if (t !== s) changed.push(`src/${at}:${l}  ${t.slice(0, 150)}`);
    const m = NAMES.map(r => r.exec(t)).find(Boolean); if (m) bad.push(`src/${at}:${l}  "${m[0].trim()}" in: ${t.slice(Math.max(0, m.index - 60), m.index + 90).replace(/\s+/g, ' ')}`);
  }
}
if (ALL) for (const c of changed) console.log('  ', c);
// And one about speed, as this check reads every file anyway: a blur of what lies behind (CSS) over the game's canvas has
// the browser redraw it every frame, which halved the frame rate whenever a panel was up. Denser backgrounds instead.
const blur = [...files, path.join(ROOT, '../index.html')].filter(f => /backdrop-?filter\s*[:=]/i.test(fs.readFileSync(f, 'utf8')));
if (blur.length) { console.error('BLUR: backdrop-filter halves the frame rate, use a denser background in', blur.map(f => path.basename(f)).join(', ')); process.exit(1); }
if (bad.length) { console.error(`WORDS CHECK FAILED: ${bad.length} texts name a key a phone hasn't got`); for (const b of bad) console.error(' -', b); process.exit(1); }
if (uk.length) { console.error(`WORDS CHECK FAILED: ${uk.length} texts are not in American spelling`); for (const b of uk) console.error(' -', b); process.exit(1); }
console.log(`words check passed: ${n} texts, ${changed.length} reworded for phones`);
