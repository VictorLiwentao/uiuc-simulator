// What people say once you have helped them. A line is a string, or { when, t }: said only while `when` is true of you or of
// the day. The special ones come first, each once; after that anything that fits, never the same line twice running.
// Rules and data only: no three.js, no DOM (tools/folk-check.mjs runs this in node).
export const WHEN = {
  gold: (x) => x.gold,          // you have a gold medal
  junior: (x) => x.sem >= 5,    // you got as far as your junior year
  grad: (x) => x.sem >= 9,
  king: (x) => x.king,          // you met the Squirrel King
  hat: (x) => x.hat,            // you are wearing something on your head
  rain: (x) => x.rain, snow: (x) => x.snow, night: (x) => x.night,
  mayor: (x) => x.mayor,        // the squirrel was re-elected
  suit: (x) => x.suit,          // you came in the Illini Suit
};
// what is true now, from the saves (s: fun.s) and the sky (sky: { rain, snow, night } 0..1, sem, suit)
export function facts(s, sky = {}) {
  const has = (o, f) => Object.values(o || {}).some(v => v && f(v));
  return {
    gold: has(s.races, r => r.medal === 'gold') || has(s.walls, w => w.medal === 'gold') || (s.tower || {}).medal === 'gold',
    king: has(s.worlds, w => w.got && w.got.king), hat: !!(s.eq && s.eq.hat && s.eq.hat !== 'nohat'), mayor: (s.quests || {}).mayor === 'done',
    sem: sky.sem || 1, rain: sky.rain > 0.3, snow: sky.snow > 0.3, night: sky.night > 0.55, suit: !!sky.suit,
  };
}
// list: the lines, x: facts(), heard: a Set of the texts said before (kept by the caller), r: a random number source
export function pickLine(list, x, heard, r = Math.random) {
  const text = (l) => (typeof l === 'string' ? l : l.t), fits = list.filter(l => typeof l === 'string' || (WHEN[l.when] && WHEN[l.when](x)));
  const pool = fits.filter(l => typeof l !== 'string' && !heard.has(l.t)), last = heard.last;
  let from = pool.length ? pool : fits.filter(l => text(l) !== last); if (!from.length) from = fits;
  const t = from.length ? text(from[Math.floor(r() * from.length)]) : 'Hey again!'; heard.add(t); heard.last = t; return t;
}

// the students (fun/quests.js), by who they are; joined to the two lines each has of their own there
export const STUDENTS = {
  wren: [
    { when: 'junior', t: 'You\'re a JUNIOR? I still walk into the wrong lecture and stay to the end, to be polite.' },
    { when: 'rain', t: 'I own an umbrella. It is with my i-card. I do not know where that is.' },
    { when: 'night', t: 'The Alma Mater looks different at night. Taller. Like she read my essay.' }],
  theo: [
    { when: 'gold', t: 'A gold medal? I have normalized it. You are now worth exactly one.' },
    { when: 'hat', t: 'Your hat is topologically equivalent to no hat. Wear it anyway.' },
    { when: 'night', t: 'I do my best proofs at night. In the morning they are somebody else\'s worst.' }],
  marty: [
    { when: 'gold', t: 'Gold, huh? In disc golf we don\'t get medals. We get bark in our hair.' },
    { when: 'rain', t: 'Rain adds six grams to a disc. I weighed it. I have a lot of time.' },
    { when: 'hat', t: 'Hold on to that hat. The elm on hole 7 is looking at it.' }],
  zip: [
    { when: 'gold', t: 'GOLD! I told everybody I trained you. Now I have to tell them louder.' },
    { when: 'snow', t: 'Snow day! Everyone slips except us. We never touch the ground. We are the future.' },
    { when: 'suit', t: 'Okay, the suit is cool. But does it HUM? Mine hums.' }],
  juniper: [
    { when: 'king', t: 'You met their KING? Did you take a sample? Did he take one of you?' },
    { when: 'night', t: 'They\'re all asleep. I checked. With a flashlight. They were not happy.' },
    { when: 'mayor', t: 'I observed the election. Turnout was eleven. Nine of them ate the ballot.' }],
  margo: [
    { when: 'rain', t: 'Rain! REAL rain! Do you know what the department charges me for rain?' },
    { when: 'hat', t: 'That hat. No, don\'t explain it. Never explain a costume.' },
    { when: 'junior', t: 'Junior year. Act two! This is where the music gets worrying.' }],
  oona: [
    { when: 'night', t: 'Night is just light being shy.' },
    { when: 'snow', t: 'Snow makes everything white and still. I took one picture. It is a white rectangle. It is my best work.' },
    { when: 'gold', t: 'A gold medal? Hold it up. Left. More left. Now put it away, the light hates it.' }],
  devika: [
    { when: 'junior', t: 'Junior year? Good. Now you may take the lab that ends at midnight.' },
    { when: 'night', t: 'It\'s not late. It\'s early, with extra steps.' },
    { when: 'gold', t: 'You won gold? Cute. Snake Plus has a leaderboard too. It\'s me. I\'m the leaderboard.' }],
  felix: [
    { when: 'king', t: 'So you went to another WORLD. My drone got as far as a roof. I\'m fine. This is my fine face.' },
    { when: 'rain', t: 'The drone is waterproof. I found out today that I am not.' },
    { when: 'suit', t: 'You swing off buildings in a suit, on purpose, and people ask ME about safety?' }],
  sal: [
    { when: 'rain', t: 'Rain is just the sky tipping. Somebody should.' },
    { when: 'night', t: 'After midnight people stop saying which toppings. They just say "yes".' },
    { when: 'hat', t: 'I give a discount for that hat. I invented it when I saw you coming.' }],
  bea: [
    { when: 'gold', t: 'Gold! Beautiful. How much does it weigh? Too much. Take it off before the hills.' },
    { when: 'snow', t: 'Snow is only a road with opinions. Saddle up.' },
    { when: 'junior', t: 'Junior year! Your legs will never be this good again. No pressure.' }],
  hana: [
    { when: 'snow', t: 'The garden is quiet. The snow did all the raking today.' },
    { when: 'night', t: 'At night the pond looks after the moon. In the morning it gives it back.' },
    { when: 'king', t: 'You visited a king? Did you bow? Good. Did he? ... Also good.' }],
};
