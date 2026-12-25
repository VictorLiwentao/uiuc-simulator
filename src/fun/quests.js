// Side quests from students around campus, Zelda style: walk up to someone with a bouncing "!", press E, talk,
// take the job, do it, come back for a "?" (or finish on the spot), collect acorns. One quest at a time.
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { NPC, look } from './npc.js';
import { ACORN, fmtDist } from './ui.js';
import { isTouch } from '../config.js';
import { say as K } from '../input.js';
import { bus } from '../bus.js';
import { onBuilt, prefetch } from '../gadgets/built.js';
import { FOLK_CAST, folkDefs } from '../folk/index.js';
import { STUDENTS, facts, pickLine } from '../folk/lines.js';
import { fogify, U } from '../env.js';

const kb = (k) => isTouch ? '' : `<kbd>${k}</kbd>`;

// ------------------------------------------------------------------------------------------- the cast
// x, z: where they stand; yaw: which way they face when idle (0 = north, toward -z)
const CAST = {
  wren:    { name: 'Wren', act: 'look', role: 'First-year', place: 'the Alma Mater', x: -112.3, z: -295.7, yaw: -1.0, voice: 3, look: look(0, 5, 0, 0, 0, 1, true, { av: 'f01', body: 0, face: 7 }) },
  theo:    { name: 'Theo', role: 'Math grad student', place: 'Altgeld Hall', x: -79.5, z: -249, yaw: -2.4, voice: 4, look: look(2, 0, 2, 1, 2, 0, false, { av: 'm03', body: 1, face: 1, extra: 1 }), prop: 'book' },
  marty:   { name: 'Marty', role: 'Disc Golf Society', place: 'the Main Quad', x: 11, z: -150, yaw: 3.0, voice: 2, look: look(1, 2, 3, 2, 1, 3, false, { av: 'm16', body: 1, face: 3, lower: 1, shoes: 3 }), prop: 'disc' },
  zip:     { name: 'Zip', act: 'music', role: 'Hoverboard racer', place: 'the Alma Mater', x: -55, z: -306, yaw: -0.4, voice: 5, look: look(4, 0, 1, 1, 0, 3, false, { av: 'm10', body: 1, face: 6, extra: 2, shoes: 1 }) },
  juniper: { name: 'Juniper', act: 'phone', role: 'Biology senior', place: 'the Main Quad', x: -16, z: -28, yaw: 1.2, voice: 1, look: look(3, 6, 3, 4, 1, 2, false, { av: 'f17', body: 0, face: 4, lower: 4, bag: 2 }) },
  margo:   { name: 'Margo', act: 'talk', role: 'Theatre major', place: 'Foellinger Auditorium', x: 27, z: 123, yaw: 0.3, voice: 3, look: look(1, 5, 4, 1, 2, 1, false, { av: 'f05', body: 0, face: 2, hairStyle: 10, lower: 3, extra: 4 }) },
  oona:    { name: 'Oona', role: 'Photography student', place: 'the Main Library', x: -60, z: 236, yaw: 0.6, voice: 6, look: look(5, 0, 5, 1, 0, 2, false, { av: 'f07', body: 0, face: 5, hairStyle: 5, style: 4, lower: 0, bag: 2 }), prop: 'camera' },
  devika:  { name: 'Devika', act: 'phone', role: 'ECE sophomore', place: 'the Engineering Quad', x: -8, z: -532, yaw: 2.6, voice: 4, look: look(3, 0, 6, 0, 0, 1, true, { av: 'f27', body: 0, face: 0, hairStyle: 4, extra: 3 }) },
  felix:   { name: 'Felix', act: 'wait', role: 'Aerospace engineering', place: 'Talbot Lab', x: -58, z: -455, yaw: -1.6, voice: 2, look: look(0, 3, 1, 2, 1, 0, false, { av: 'm08', body: 1, face: 3, hairStyle: 11, style: 3 }) },
  sal:     { name: 'Sal', role: 'Pizza courier', place: 'Green Street', x: -262, z: -333.5, yaw: 1.6, voice: 5, look: look(2, 1, 4, 1, 1, 3, false, { av: 'm17', body: 1, face: 7, lower: 1, shoes: 1 }), prop: 'pizza' },
  bea:     { name: 'Coach Bea', act: 'clap', role: 'Cycling club', place: 'the ARC', x: -636, z: 800, yaw: 3.0, voice: 6, look: look(4, 6, 0, 1, 0, 3, false, { av: 'f22', body: 0, face: 1, lower: 4 }) },
  hana:    { name: 'Hana', act: 'wait', role: 'Japan House volunteer', place: 'Japan House', x: 808, z: 1636, yaw: -0.5, voice: 1, look: look(1, 0, 2, 4, 2, 2, false, { av: 'f11', body: 0, face: 5, style: 4, lower: 3 }) },
};

// ------------------------------------------------------------------------------------------- the quests
function DEFS(Q) {
  const fun = Q.fun, g = fun.g;
  const at = (name) => { const s = g.spawns.find(name); return s ? [s.x, s.z] : null; };
  // a target worked out before the landmarks around it were built is worked out again once they are (spawns.gen)
  const atFresh = (st, name, fb) => { if (!st.to || st.toGen !== g.spawns.gen) { st.to = at(name) || st.to || fb; st.toGen = g.spawns.gen; } return st.to; };
  return [
    { id: 'icard', giver: 'wren', title: 'The Lost i-card', where: 'Illini Union', reward: 120, next: 'theo',
      brief: 'Find Wren\'s orange i-card in front of the Illini Union',
      intro: ['Oh thank goodness, a friendly face. Hi! I\'m Wren. First week. Already lost something important.',
        'My <em>i-card</em>. I had it at the Illini Union, then I sat on the steps to stress about calculus, and now it\'s gone.',
        'No i-card means no dining hall. No dining hall means I live on vending machine pretzels. Please. Help.'],
      accept: 'You\'re a hero. It\'s bright orange, you can\'t miss it. Probably. Try the steps on the Quad side of the Union.',
      remind: ['Quad side of the Illini Union. Orange card. Photo of me looking like a startled owl. You\'ve got this.'],
      done: ['MY i-card! Look at that photo. Startled owl. I love it.',
        'Here, take some <em>acorns</em>. That\'s what I call campus points. Spend them in the <em>Shop</em> in the menu.',
        'Oh! My friend <em>Theo</em> is by the Altgeld chime tower, right over there. He\'s been muttering about bells all week.'],
      after: ['Dining hall waffles, here I come.', 'Have you seen Pinto Bean? People say she only shows up for squirrel people.'],
      begin(st) { st.item = Q.spawnItem('icard', -4, 1.0, -167.5, () => Q.ready(st, 'You got', 'Wren\'s i-card', 'Bring it back to Wren at the Alma Mater.')); },
      objective: () => ({ label: 'Find Wren\'s i-card by the Illini Union', x: -4, z: -167.5 }),
    },
    { id: 'chimes', giver: 'theo', title: 'Ring It Out', where: 'Altgeld Hall', reward: 150, next: 'marty',
      brief: 'Pass any song in the Altgeld chimes Songbook (grade C or better)',
      intro: ['Ah. You have the look of someone who can count to four in time. Rare, around here.',
        'I\'m Theo. Today\'s chimer has the flu, and I have a proof due in an hour.',
        'Up in the tower there\'s a <em>Songbook</em>. Pick any tune and play it clean. Grade C or better and nobody will know it wasn\'t a professional.'],
      accept: `Splendid. Climb up through the tower door right behind me and open the <em>Songbook</em>. The keys follow the bells, low to high: ${K('<kbd>1</kbd> to <kbd>0</kbd>, then <kbd>Q</kbd> <kbd>W</kbd> <kbd>R</kbd> <kbd>T</kbd> <kbd>Y</kbd>', 'tap the lanes')}.`,
      remind: ['The tower door is right behind me. Songbook. Any song. Grade C. Go make the Quad proud.'],
      done: ['Was that you? The whole Quad stopped. A squirrel took its hat off. It didn\'t have a hat, but you could tell.',
        'If you want a real challenge, the Songbook goes all the way up to <em>Yankee Doodle</em> at a gallop.',
        'Down on the Quad there\'s <em>Marty</em>, who insists disc golf is a varsity sport. Humor him.'],
      after: ['Proof update: it is now a proof by intimidation.', 'The chimes play the Westminster Quarters at 12:50. Same four bells your fingers already know.'],
      already: () => Object.values(fun.s.songs).some(s => s.pass),
      events: { 'chime-pass': (st) => Q.ready(st, 'Objective complete', 'The chimes rang out', 'Tell Theo how it went.') },
      objective: () => ({ label: 'Play a song on the Altgeld chimes', x: -84.1, z: -241.7 }),
    },
    { id: 'golf1', giver: 'marty', title: 'Fore! Quad Edition', where: 'Main Quad', reward: 150, next: 'zip',
      brief: 'Finish Hole 1 of Quad disc golf at par or better',
      intro: ['Fore! Sorry. Habit. I\'m Marty, president, treasurer and only member of the Quad Disc Golf Society.',
        'Nine baskets down the Main Quad. The elms are the hazards. The elms always win.',
        `Play <em>Hole 1</em> and make par. ${K('Hold <kbd>F</kbd> to wind up, let go to throw. Hold <kbd>A</kbd> or <kbd>D</kbd> while you wind up to bend the flight.', 'Hold <em>Throw</em> to wind up, let go to throw. Push the stick sideways while you wind up to bend the flight.')}`],
      accept: 'The tee is the stone pad right here. Aim with the camera. Please don\'t hit Foellinger, it\'s older than both of us combined.',
      remind: ['Hole 1 tee is right here. Wind up, let go, pray to the elms.'],
      done: ['Par! Or better! The Society\'s membership just doubled. Here\'s your acorn dividend.',
        'The full nine is always open. Beat par 27 and I\'ll name a basket after you. Probably.',
        'If you like speed more than elms, <em>Zip</em> runs hoverboard races. Look for the cyan pads by the Alma Mater.'],
      after: ['The elm on hole 7 has eaten four of my discs this year.', 'Ace a hole and I will cry. Professionally.'],
      already: () => { const h = fun.s.golf.holes[1]; return h != null && h <= 3; },
      events: { 'golf-hole': (st, d) => { if (d.hole === 1 && d.strokes <= d.par) Q.ready(st, 'Objective complete', 'Par on Hole 1', 'Tell Marty. He will want to hear every detail.'); } },
      objective: () => ({ label: 'Play Hole 1 of Quad disc golf (par 3)', x: 0, z: -152 }),
    },
    { id: 'race1', giver: 'zip', title: 'Ring Rookie', where: 'Alma Mater', reward: 200, next: 'juniper',
      brief: 'Finish the Quad Loop hoverboard race with any medal',
      intro: ['Yo! You\'ve got a hoverboard? Everybody\'s got a hoverboard. Question is: can you thread a ring at sixty?',
        'I set up glowing ring courses all over campus. Fly through every ring in order. Fastest wins.',
        'Start with the <em>Quad Loop</em>. Finish it with any medal and I will respect you. Publicly.'],
      accept: `Step on the cyan pad next to me and press ${K('<kbd>E</kbd>', 'E')}. Hold ${K('<kbd>Shift</kbd>', 'the stick at the rim')} right as it says GO for a rocket start. Trust me.`,
      remind: ['Cyan pad, press E, through every ring. Bronze counts. Bronze is just gold that\'s still learning.'],
      done: ['THAT\'S what I\'m talking about. You flew like a caffeinated pigeon. High praise.',
        'There are more courses: the <em>Altgeld Corkscrew</em>, the <em>Engineering Sprint</em> and the big one, the <em>Stadium Run</em>. Gold medals get you shiny stuff in the shop.',
        '<em>Juniper</em> on the Quad needs someone gentle. That\'s not me. Go.'],
      after: ['Beat my gold on the Stadium Run and I\'ll retire. For a week.', 'Ghosts show your best run. Race yourself. Lose to yourself. It\'s healthy.'],
      already: () => !!(fun.s.races.quad && fun.s.races.quad.medal),
      events: { 'race-finish': (st, d) => { if (d.id === 'quad' && d.medal) Q.ready(st, 'Objective complete', 'Quad Loop medal', 'Go and brag to Zip.'); } },
      objective: () => ({ label: 'Race the Quad Loop (cyan pad by the Alma Mater)', x: -62, z: -300 }),
    },
    { id: 'census', giver: 'juniper', title: 'Squirrel Census', where: 'Main Quad', reward: 150, next: 'margo',
      brief: 'Offer pecans to three different squirrels',
      intro: ['Shh! You\'ll spook the subjects. I\'m Juniper. I\'m running a census of squirrel trust on campus.',
        'Hypothesis: squirrels befriend anyone with a pecan. I need data from someone who isn\'t me. They know me. They\'re tired of me.',
        `Feed <em>three different squirrels</em>. Walk up slowly, press ${K('<kbd>E</kbd>', 'E')}, offer a pecan. Don't sprint at them, that's just rude.`],
      accept: 'Excellent. For science. And for the squirrels, who mostly care about the pecans.',
      remind: ['Three different squirrels. Slowly. Like a nature documentary.'],
      done: ['Three for three! The data is beautiful. The squirrels are slightly rounder. Science!',
        'Rumour says a white-spotted squirrel called <em>Pinto Bean</em> appears only to people the squirrels trust. Keep feeding them...',
        'Oh, and <em>Margo</em> at Foellinger is having some kind of meltdown. A theatrical one.'],
      after: ['Field note: the gray ones are bolder, the fox squirrels are dramatic.', 'If you ever feed Pinto Bean ten times, tell me what happens. For science.'],
      begin(st) { st.fed = new Set(); },
      events: { 'feed': (st, d) => { if (st.have) return; st.fed.add(d.sq.pinto ? 'pinto' : 'sq' + d.sq.id); if (st.fed.size >= 3) Q.ready(st, 'Objective complete', 'Three squirrels befriended', 'Report back to Juniper.'); else fun.ui.callout(`Squirrel ${st.fed.size} of 3`, '#ffd28a'); } },
      objective: (st) => ({ label: `Feed three squirrels (${st.fed ? st.fed.size : 0}/3)`, x: 0, z: -40, progress: `${st.fed ? st.fed.size : 0} of 3 squirrels`, frac: (st.fed ? st.fed.size : 0) / 3 }),
    },
    { id: 'flyers', giver: 'margo', title: 'Flyers in the Wind', where: 'Foellinger Auditorium', reward: 200, next: 'oona', timed: true,
      brief: 'Catch all six show flyers before they blow away (60 seconds)',
      intro: ['Oh no, oh no, oh no. Hi. Margo. Theatre. The wind just took every flyer for tonight\'s show.',
        'They\'re fluttering all over the south end of the Quad. If nobody sees a flyer, nobody comes, and I perform for the squirrels again.',
        'Catch all <em>six flyers</em> before they blow away for good. You\'ll have about a minute.'],
      accept: 'GO GO GO! Follow the fluttering paper!',
      remind: ['Flyers! Fluttering! Everywhere!'],
      done: ['All six! You\'re my stage manager now. That\'s not a real job offer. It\'s a feeling.',
        '<em>Oona</em> down by the Main Library is hunting for "the light". She could use a fresh pair of eyes.'],
      after: ['Tonight\'s show is a one-woman musical about the Morrow Plots. It\'s called "Corn". Come.', 'Break a leg! Not literally. Insurance is expensive.'],
      fail: 'Gone with the wind. Classic second act. Talk to me and we\'ll try once more.',
      begin(st) {
        st.t = 60; st.got = 0; st.flyers = [];
        const spots = [[-12, 60], [14, 74], [-4, 96], [22, 102], [-18, 108], [8, 44]];
        spots.forEach(([x, z], i) => st.flyers.push(Q.spawnItem('flyer', x, 1.4, z, () => { st.got++; fun.sfx.pickup(); fun.ui.callout(`Flyer ${st.got} of 6`, '#ffd28a'); if (st.got >= 6) Q.complete(); }, { flutter: i })));
      },
      tick(st, dt) { st.t -= dt; if (st.t <= 0) Q.fail(); },
      objective: (st) => ({ label: `Catch the flyers (${st.got}/6)`, x: 4, z: 80, progress: `${st.got} of 6 · ${Math.max(0, st.t).toFixed(0)} s left`, frac: st.t / 60 }),
    },
    { id: 'photos', giver: 'oona', title: 'Golden Hour Portfolio', where: 'Main Library', reward: 250, next: 'devika',
      brief: 'Photograph Altgeld\'s chime tower, Foellinger\'s dome and the Illini Union',
      intro: ['Hold still. No, not you. The light. The light is perfect right now.',
        'I\'m Oona. My portfolio is due and I need three campus icons, shot by someone with fresh eyes.',
        `Get me <em>Altgeld's chime tower</em>, <em>Foellinger's dome</em> and <em>the Illini Union</em>. Frame each one nice and big, then press ${K('<kbd>E</kbd>', 'E')} to shoot.`],
      accept: 'Not too close, not too far. Put it in the middle of the frame. You\'ll know when it\'s right.',
      remind: ['Tower, dome, Union. Middle of the frame. Feel the light.'],
      done: ['These are... actually good? The tower one has a squirrel photobombing. Iconic.',
        'Here\'s your fee, in acorns, the official currency of starving artists. Your photos are in the <em>Quests</em> tab of the menu.',
        'An engineer called <em>Devika</em> on the Bardeen Quad lost a calculator. North campus, past the Union.'],
      after: ['Golden hour is just an hour. Everything else is "regular hour". Tragic.', 'I photographed the Alma Mater at dawn once. She looked tired too.'],
      begin(st) { st.shots = {}; },
      targets: [
        { id: 'tower', name: 'Altgeld\'s chime tower', x: -90.7, y: 27, z: -240.9, min: 22, max: 170 },
        { id: 'dome', name: 'Foellinger\'s dome', x: -2, y: 22, z: 150, min: 25, max: 190 },
        { id: 'union', name: 'the Illini Union', x: -2, y: 18, z: -226, min: 30, max: 200 },
      ],
      prompt(st, P) {
        const cam = g.camera; let best = null;
        for (const t of this.targets) {
          if (st.shots[t.id]) continue;
          const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < t.min || d > t.max) continue;
          Q.v.set(t.x, t.y + (g.terrain ? g.terrain.warp(t.x, t.z) : 0), t.z).project(cam);
          if (Q.v.z > 1 || Math.abs(Q.v.x) > 0.5 || Math.abs(Q.v.y) > 0.6) continue;
          const score = Math.abs(Q.v.x) + Math.abs(Q.v.y);
          if (!best || score < best.s) best = { s: score, t };
        }
        if (!best) return null;
        return { d: 0.5, label: `Photograph ${best.t.name}`, onInteract: () => Q.photo(st, best.t) };
      },
      objective(st) {
        const left = this.targets.filter(t => !st.shots[t.id]); const P = g.player.pos;
        const t = left.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0] || this.targets[0];
        return { label: `Photograph ${t.name} (${3 - left.length}/3)`, x: t.x, z: t.z, progress: `${3 - left.length} of 3 photos`, frac: (3 - left.length) / 3 };
      },
    },
    { id: 'calc', giver: 'devika', title: 'Calculator Crisis', where: 'Bardeen Quad', reward: 200, next: 'felix',
      brief: 'Search the Engineering Quad lawn for Devika\'s calculator',
      intro: ['Have you seen a calculator? Gray, scratched, holds my entire semester of formulas. And a game called Snake Plus.',
        'I was studying on the Engineering Quad lawn and it fell out of my bag. Somewhere. Around here. Everywhere is around here.',
        'I\'ve marked a <em>search circle</em>. Get close and it\'ll sparkle. I\'ll yell warmer or colder. Mostly colder.'],
      accept: 'Search circle\'s up. Warmer, colder, you know the drill.',
      remind: ['It\'s in the circle somewhere. Probably. Snake Plus is counting on you.'],
      done: ['Snake Plus high score: intact. Formulas: intact. Dignity: recovering. Thank you!',
        'My lab partner <em>Felix</em> lost something way harder to reach. He\'s by Talbot Lab, staring at the sky.'],
      after: ['I named the calculator. It\'s called Calcutron. Don\'t tell anyone.', 'Grainger is open all night. I know this from experience.'],
      begin(st) {
        st.cx = 18; st.cz = -496; st.r = 24; st.hx = 33.5; st.hz = -479; st.lastD = null; st.callT = 2;
        st.ring = Q.searchRing(st.cx, st.cz, st.r);
        st.item = Q.spawnItem('calc', st.hx, 0.06, st.hz, () => { Q.ready(st, 'You got', 'Devika\'s calculator', 'Snake Plus survives. Bring it back to Devika.'); Q.disposeMesh(st.ring); st.ring = null; }, { hidden: 11, r: 1.4 });
      },
      tick(st, dt) {
        if (st.have) return;
        const P = g.player.pos, d = Math.hypot(P.x - st.hx, P.z - st.hz);
        st.callT -= dt;
        if (st.callT <= 0 && Math.hypot(P.x - st.cx, P.z - st.cz) < st.r + 6) {
          st.callT = 1.6;
          if (st.lastD != null && Math.abs(d - st.lastD) > 1.5) fun.ui.callout(d < 7 ? 'Red hot!' : d < st.lastD ? 'Warmer!' : 'Colder...', d < 7 ? '#ff7a3c' : d < st.lastD ? '#ffd28a' : '#9fd8ff');
          st.lastD = d;
        }
      },
      objective: (st) => ({ label: 'Search the circle on the Engineering Quad', x: st.cx, z: st.cz }),
      cleanup(st) { if (st.ring) Q.disposeMesh(st.ring); },
    },
    { id: 'drone', giver: 'felix', title: 'Drone on the Roof', where: 'Talbot Laboratory', reward: 250, next: 'sal',
      brief: 'Fly up to the Talbot Lab roof and bring Felix\'s drone back',
      intro: ['Okay so. Hypothetically. If someone\'s thesis drone did a "controlled landing" on a roof...',
        '...that someone would need a friend with a hoverboard. Hi. I\'m Felix. The drone is on the roof of <em>Talbot Lab</em>, right behind me.',
        'Fly up there and grab it. Just fly through it, it\'ll latch onto your board. Then bring it back down to me.'],
      accept: `${K('<kbd>V</kbd> for the board, hold <kbd>Space</kbd> to climb.', 'Tap Board, then hold Up to climb.')} Please don't tell my advisor.`,
      remind: ['Talbot roof. Blinking red light. Very embarrassing for everyone.'],
      done: ['My baby! Only one propeller is bent, which is a personal best.',
        'Here. Acorns. My advisor pays me in acorns too, honestly.',
        'There\'s a pizza guy on <em>Green Street</em> who looks like he needs someone fast. You\'re fast.'],
      after: ['Version two will have a parachute. And a sense of shame.', 'Talbot\'s roof has a great view. Of my mistakes.'],
      begin(st) { st.item = Q.spawnItem('drone', -101, Q.roofY(-101, -500) + 0.35, -500, () => { Q.ready(st, 'You got', 'Felix\'s drone', 'It latched on! Bring it back down to Felix.'); Q.carry('drone'); }, { r3: 3.2, roof: 0.35 }); },
      objective: () => ({ label: 'Get the drone off Talbot Lab\'s roof', x: -101, z: -500 }),
      cleanup() { Q.carry(null); },
    },
    { id: 'pizza', giver: 'sal', title: 'Hot Slice Express', where: 'Green Street', reward: 250, next: 'bea', timed: true,
      brief: 'Deliver a hot pizza to the Siebel Center for Computer Science before it goes cold (75 seconds)',
      intro: ['Hey hey hey! Large pie, extra everything, going to the <em>Siebel Center for Computer Science</em> and it\'s getting colder as we speak.',
        'My bike chain just snapped. You look fast. Are you fast? You look fast.',
        `Get this pizza to the Siebel Center for Computer Science before it goes cold. That's way up on north campus. Bike it ${kb('B')}, board it ${kb('V')}, I don't care. Just go!`],
      accept: 'The heat bar is on the box! Hot pizza waits for no one!',
      remind: ['Siebel Center for Computer Science! North! Hot! Go!'],
      done: ['Delivered hot! The programmers inside cheered through the window. One of them cried a little.', 'Sal says thanks. Sal also says you owe him nothing. Sal is very generous with your time.'],
      after: ['Best delivery time on Green Street, maybe ever. I\'m putting your photo on the wall.', 'Pineapple? On my pizza? Only on Tuesdays.'],
      fail: 'Cold pizza. Still great, honestly, but tips are not. Talk to me to try again.',
      begin(st) { st.t = 75; atFresh(st, 'Siebel Center for Computer Science', [180, -700]); Q.carry('pizza'); fun.ui.callout('GO!', '#ffd28a'); },
      tick(st, dt) {
        st.t -= dt; const P = g.player.pos; atFresh(st, 'Siebel Center for Computer Science', [180, -700]);
        if (Math.hypot(P.x - st.to[0], P.z - st.to[1]) < 9 && P.y < 4) Q.complete(true);
        else if (st.t <= 0) Q.fail();
      },
      objective: (st) => ({ label: 'Deliver the pizza to the Siebel Center for Computer Science', x: st.to[0], z: st.to[1], progress: `Heat: ${Math.max(0, st.t).toFixed(0)} s · ${fmtDist(Math.hypot(g.player.pos.x - st.to[0], g.player.pos.z - st.to[1]))}`, frac: st.t / 75 }),
      cleanup() { Q.carry(null); },
    },
    { id: 'bike', giver: 'bea', title: 'Wheels of Fire', where: 'ARC', reward: 250, next: 'hana', timed: true,
      brief: 'Ride from the ARC to the State Farm Center in under 45 seconds, on the bike the whole way',
      intro: ['You! With the legs! Ever ridden a bike like you meant it?',
        'I\'m Coach Bea. I time riders from here to the <em>State Farm Center</em>. Under 45 seconds gets you on the team. The team is imaginary. The glory is real.',
        `Get on your bike ${kb('B')}, talk to me, and go when I say. Stay on the bike the whole way.`],
      accept: 'Clip in. Eyes up. And... ',
      remind: ['Bike. Me. Go. Under forty-five.'],
      done: ['Under forty-five! You\'ve got the engine of a city bus and the grace of a slightly smaller bus. Welcome to the team.',
        'Way out southeast there\'s <em>Hana</em> at Japan House. Bring your calm. Leave the bus.'],
      after: ['Team practice is every day at never. Be there.', 'Shift for the sprint. Lean into corners. Respect the buses.'],
      fail: 'Too slow, or you got off the bike! Talk to me to try again.',
      canStart: () => g.player.riding ? true : `Bike first! ${K('Press B', 'Tap Bike')} and talk to me again.`,
      begin(st) { st.t = 0; st.cd = 3.2; st.to = [-751, 1132]; st.go = false; },
      tick(st, dt) {
        const P = g.player;
        if (!st.go) {
          const was = Math.ceil(st.cd); st.cd -= dt; P.stun = 0.15; P.speed = 0;
          const now = Math.ceil(st.cd); if (now !== was && now > 0) { fun.ui.countdown(String(now)); fun.sfx.beep(); }
          if (st.cd <= 0) { st.go = true; fun.ui.countdown('GO!', true); fun.sfx.beep(true); }
          return;
        }
        st.t += dt;
        if (!P.riding) { Q.fail('You got off the bike! Talk to Coach Bea to try again.'); return; }
        if (Math.hypot(P.pos.x - st.to[0], P.pos.z - st.to[1]) < 10) {
          const best = fun.s.stats.bikeBest; if (!best || st.t < best) fun.s.stats.bikeBest = +st.t.toFixed(2);
          if (st.t <= 45) Q.complete(true, `${st.t.toFixed(2)} seconds!`); else Q.fail(`${st.t.toFixed(2)} s. So close! Under 45 makes the team. Talk to Coach Bea again.`);
        } else if (st.t > 90) Q.fail();
      },
      objective: (st) => ({ label: 'Ride to the State Farm Center', x: st.to[0], z: st.to[1], progress: st.go ? `${st.t.toFixed(1)} s · target 45 s` : 'Get ready...', frac: st.go ? Math.max(0, 1 - st.t / 45) : 1 }),
    },
    { id: 'leaves', giver: 'hana', title: 'Golden Ginkgo', where: 'Japan House', reward: 200, next: 'wren',
      brief: 'Find three golden ginkgo leaves in the Japan House gardens',
      intro: ['Welcome to Japan House. Breathe in. Breathe out. Good. Now, I need a little help. Slowly.',
        'Three <em>golden ginkgo leaves</em> drifted somewhere into the gardens. They\'re for tonight\'s tea ceremony. Only the golden ones will do.',
        'Take your time. The garden rewards the patient.'],
      accept: 'Walk softly. Look closely. They glow a little, the way good things do.',
      remind: ['Three golden leaves. The garden is patient. So am I. Mostly.'],
      done: ['Beautiful. Each one perfect. You have the eyes of a gardener.',
        'Before you go, feed the koi. They pretend they aren\'t hungry. They are always hungry.'],
      after: ['The cherry trees here are a gift that keeps arriving every spring.', 'Sit. Watch the pond. That\'s the whole activity. It\'s a good one.'],
      begin(st) { st.got = 0; st.items = [[742, 1630], [858, 1612], [752, 1588]].map(([x, z]) => Q.spawnItem('leaf', x, 0.9, z, () => { st.got++; fun.sfx.pickup(); fun.ui.callout(`Ginkgo leaf ${st.got} of 3`, '#ffd28a'); if (st.got >= 3) Q.ready(st, 'You got', 'Three golden ginkgo leaves', 'Bring them back to Hana.'); })); },
      objective(st) {
        const P = g.player.pos, left = st.items.filter(i => !i.got).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
        const t = left[0] || st.items[0];
        return { label: `Find golden ginkgo leaves (${st.got}/3)`, x: t.x, z: t.z, progress: `${st.got} of 3 leaves`, frac: st.got / 3 };
      },
    },
    { id: 'legend', giver: 'wren', title: 'Campus Legend', where: 'Alma Mater', reward: 1000, hidden: true,
      brief: 'Help every student on campus, then visit Wren',
      intro: [], accept: '', remind: [],
      done: ['Wait. You helped EVERYONE? Theo says you\'re "statistically improbable". Marty named a basket after you. Zip gave you a nickname, but it\'s too loud to say indoors.',
        'You\'re officially a <em>Campus Legend</em>. Here: the <em>Golden Crown</em>. It\'s in the shop now, free for legends. Wear it to class.',
        'I still lose my i-card weekly, by the way. Some things never change.'],
      after: ['Legend! Can I get a selfie? Not now. My phone is in my other i-card.'],
    },
  ];
}

// ------------------------------------------------------------------------------------------- item meshes
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const std = (c, o = {}) => fogify(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }));
function buildItem(kind) {
  const g = new THREE.Group();
  if (kind === 'icard') {
    const tex = canvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#f4ead8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5f05'; c.fillRect(0, 0, w, 46); c.fillStyle = '#13294b'; c.fillRect(0, h - 18, w, 18);
      c.fillStyle = '#13294b'; c.font = '900 34px sans-serif'; c.fillText('I', 18, 36); c.font = '700 20px sans-serif'; c.fillStyle = '#fff'; c.fillText('i-card', 48, 32);
      c.fillStyle = '#b9b2a2'; c.fillRect(18, 60, 64, 76); c.fillStyle = '#6b4a35'; c.beginPath(); c.arc(50, 90, 18, 0, 7); c.fill(); c.fillStyle = '#13294b'; c.fillRect(32, 112, 36, 24);
      c.fillStyle = '#13294b'; c.font = '700 18px sans-serif'; c.fillText('WREN', 100, 82); c.font = '14px sans-serif'; c.fillText('Student', 100, 104);
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.015), [std('#ff5f05'), std('#ff5f05'), std('#ff5f05'), std('#ff5f05'), std('#ffffff', { map: tex, emissive: '#331a08' }), std('#ffffff', { map: tex, emissive: '#331a08' })]);
    g.add(m);
  } else if (kind === 'calc') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.36), std('#3a3f47', { roughness: 0.5 }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.09), new THREE.MeshBasicMaterial({ color: '#9fc89a', toneMapped: false })); scr.rotation.x = -Math.PI / 2; scr.position.set(0, 0.017, -0.1);
    g.add(body, scr); g.rotation.y = 0.7; g.scale.setScalar(1.4);
  } else if (kind === 'drone') {
    const white = std('#e9e6df', { roughness: 0.4 }), dark = std('#2a2d33'), orange = std('#ff5f05');
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), white));
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.05), dark);
      arm.position.set(Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3); arm.rotation.y = -a; g.add(arm);
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 16), new THREE.MeshBasicMaterial({ color: '#c9d4e0', transparent: true, opacity: 0.45 }));
      rot.position.set(Math.cos(a) * 0.52, 0.07, Math.sin(a) * 0.52); g.add(rot);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), orange); hub.position.copy(rot.position); hub.position.y = 0.04; g.add(hub);
    }
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3020', toneMapped: false })); led.position.set(0, 0.08, 0.17); g.add(led); g.userData.led = led;
    g.scale.setScalar(1.5);
  } else if (kind === 'flyer') {
    const tex = canvasTex(192, 256, (c, w, h) => {
      c.fillStyle = '#f7f1e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#13294b'; c.fillRect(0, 0, w, 70);
      c.fillStyle = '#ffcf5a'; c.font = '900 30px Georgia, serif'; c.textAlign = 'center'; c.fillText('CORN!', w / 2, 46);
      c.fillStyle = '#ff5f05'; c.font = '700 17px sans-serif'; c.fillText('a musical', w / 2, 100);
      c.fillStyle = '#13294b'; c.font = '15px sans-serif'; c.fillText('Tonight · 8 pm', w / 2, 140); c.fillText('Foellinger Aud.', w / 2, 162);
      c.fillStyle = '#d8a03a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(40 + i * 28, 210, 8, 20, 0, 0, 7); c.fill(); }
    });
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false })));
  } else if (kind === 'leaf') {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.02, 0.12);
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.85 - 0.7 * i / 12); s.lineTo(Math.cos(a) * 0.22 + (i === 6 ? 0 : 0), 0.12 + Math.sin(a) * 0.16 * (i === 6 ? 0.75 : 1)); }
    s.lineTo(0.02, 0.12); s.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc832').multiplyScalar(1.4), side: THREE.DoubleSide, toneMapped: false }));
    m.scale.setScalar(1.6); g.add(m);
  } else if (kind === 'pizza') {
    const tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.fill(); c.fillStyle = '#fff4d6'; c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.fillText('HOT', 64, 74); });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), [std('#d9c9a6'), std('#d9c9a6'), std('#fff', { map: tex }), std('#d9c9a6'), std('#d9c9a6'), std('#d9c9a6')]);
    g.add(box);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------------------------------- the runner
export class Quests {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    this.v = new THREE.Vector3();
    this.defs = DEFS(this); this.defs.splice(this.defs.findIndex(d => d.hidden), 0, ...folkDefs(this));   // (the campus characters, src/folk)
    this.byId = Object.fromEntries(this.defs.map(d => [d.id, d]));
    this.npcs = {};
    for (const [id, c] of Object.entries({ ...CAST, ...FOLK_CAST })) this.npcs[id] = c.make ? c.make(fun, { id, ...c }) : new NPC(fun, { id, ...c, prop: c.dress || (c.prop ? (ch) => addProp(ch, c.prop) : null), idle: c.prop === 'pizza' ? holdBox : null });
    for (const id in STUDENTS) { const d = this.defs.find(d => d.giver === id); if (d) d.after = [...d.after, ...STUDENTS[id]]; }   // (what they say later depends on you and on the day: folk/lines.js)
    this.active = null; this.parked = null; this.heard = {}; this.items = []; this.carried = null;
    this.hint = fun.s.questHint || (this.state('icard') ? null : 'wren');
    for (const ev of ['chime-pass', 'golf-hole', 'race-finish', 'feed']) fun.on(ev, (d) => { const a = this.active; if (a && a.def.events && a.def.events[ev]) a.def.events[ev](a.st, d); });
    this.photos = []; // this session's polaroids
    this.refreshMarks();
    onBuilt(g, () => this.reroof());   // (landmarks built after the load: streaming.js)
  }
  state(id) { return this.fun.s.quests[id]; }
  isDone(id) { return this.state(id) === 'done'; }
  doneCount() { return this.defs.filter(d => !d.hidden && this.isDone(d.id)).length; }
  total() { return this.defs.filter(d => !d.hidden).length; }
  questFor(npcId) {
    const own = this.defs.filter(d => d.giver === npcId);
    if (npcId === 'wren' && this.isDone('icard') && !this.isDone('legend') && this.doneCount() >= this.total()) return this.byId.legend;
    return own.find(d => !d.hidden && !this.isDone(d.id)) || null;
  }
  refreshMarks() {
    for (const [id, n] of Object.entries(this.npcs)) {
      const q = this.questFor(id), a = this.active;
      let m = null;
      if (a && a.def.giver === id) m = a.st.have ? '?' : null; else if (this.parked && this.parked.def.giver === id) m = null;
      else if (q) m = q.id === 'legend' ? '★' : '!';
      n.setMark(m);
    }
  }
  timed() { return this.active && this.active.def.timed; }
  goal() {
    const a = this.active;
    if (a) {
      if (a.st.have) { const n = this.npcs[a.def.giver]; return { label: `Return to ${n.name}`, x: n.x, z: n.z }; }
      return a.def.objective ? a.def.objective(a.st) : null;
    }
    if (this.hint && !this.fun.races.run) { const n = this.npcs[this.hint]; if (n && this.questFor(this.hint)) return { label: `Meet ${n.name} at ${n.def.place}`, x: n.x, z: n.z }; }
    return null;
  }
  setHint(id) { this.hint = id; this.fun.s.questHint = id; this.fun.save(); if (id) this.fun.track(); }

  // ---------------------------------------------------------------- talking
  prompt(P) {
    let best = null; const X = this.g.rig.ext;
    if (!(X && X.override)) for (const n of Object.values(this.npcs)) {   // (nobody is spoken to in the middle of a scene: folk/moment.js)
      const d = Math.hypot(P.x - n.x, P.z - n.z);
      if (d >= 2.6) continue;
      // people come before squirrels, unless you're clearly facing the squirrel instead
      const face = Math.sin(P_facing(this.g)) * (n.x - P.x) - Math.cos(P_facing(this.g)) * (n.z - P.z) > d * 0.4;
      const pd = d - (face ? 2.5 : 1.0);
      if (!best || pd < best.d) best = { d: pd, label: `Talk to ${n.name}`, onInteract: () => this.talk(n) };
    }
    const a = this.active;
    if (a && a.def.prompt) { const c = a.def.prompt(a.st, P); if (c && (!best || c.d < best.d)) best = c; }
    return best;
  }
  // what someone you have helped says next time
  hello(n) {
    const L = this.defs.filter(d => d.giver === n.id && this.isDone(d.id)).flatMap(d => d.after || []), G = this.g.gadgets, S = this.fun.standing();
    return pickLine(L.length ? L : ['Hey again!'], facts(this.fun.s, { rain: U.uWet.value, snow: U.uSnow.value, night: U.uNight.value, sem: S.n || 1, suit: !!(G && G.suit && G.suit.on) }), this.heard[n.id] || (this.heard[n.id] = new Set()));
  }
  talk(n) {
    const fun = this.fun, a = this.active, q = this.questFor(n.id);
    const sp = { name: n.name, role: n.role, voice: n.voice, npc: n };
    n.waveT = 0;
    // their own quest is running
    if (a && a.def.giver === n.id) {
      if (a.st.have) { this.complete(); return; }
      fun.dlg.open(sp, [{ text: pick(typeof a.def.remind === 'function' ? a.def.remind(a.st) : a.def.remind), choices: [{ label: 'On it' }, { label: 'Give up for now', fn: () => this.abandon() }] }]);
      return;
    }
    if (this.parked && this.parked.def.giver === n.id) { fun.dlg.open(sp, [pick(this.parked.def.remind)]); return; }
    // a request that is about other people hears of everyone you talk to: meet(st, n) -> true when it had something to say
    if (a && a.def.meet && a.def.meet(a.st, n, sp)) return;
    if (q && q.id === 'legend') { this.active = { def: q, st: {} }; this.complete(); return; }
    if (!q) { fun.dlg.open(sp, [this.hello(n)]); return; }
    if (this.hint === n.id) this.setHint(null);
    const offer = () => {
      const lines = q.intro.map(t => (typeof t === 'string' ? { text: t } : { ...t }));
      lines[lines.length - 1].choices = [{ label: q.id === 'bike' ? 'Ready!' : 'Count me in', fn: () => this.accept(q, n) }, { label: 'Maybe later', fn: () => fun.dlg.open(sp, [q.later || 'No worries. I\'ll be right here.']) }];
      fun.dlg.open(sp, lines);
    };
    // (a request that runs along while you help others, def.side, waits behind the new one: park)
    if (a && !a.def.side) fun.dlg.open(sp, [{ text: `You look busy with "${a.def.title}". Want to drop that and help me instead?`, choices: [{ label: 'Switch quests', fn: () => { this.abandon(true); offer(); } }, { label: 'Not now' }] }]);
    else if (this.fun.races.run || this.fun.golf.round || this.g.activities.pp) fun.dlg.open(sp, ['Finish what you\'re doing first! I\'ll wait.']);
    else offer();
  }
  accept(q, n) {
    const fun = this.fun, sp = { name: n.name, role: n.role, voice: n.voice, npc: n };
    if (q.already && q.already()) { this.active = { def: q, st: {} }; this.complete(); return; }
    if (q.canStart) { const ok = q.canStart(); if (ok !== true) { fun.dlg.open(sp, [ok]); return; } }
    if (this.active) this.park();
    const st = {}; this.active = { def: q, st, t0: fun.t };
    bus.emit('quest', { id: q.id, phase: 'accept' });
    if (q.begin) q.begin(st); // (timers only tick in play, so nothing runs down while they finish talking)
    // the landmarks where it's done are built while you head there (a timed run never meets a plain stand-in)
    try { const o = q.objective && q.objective(st); if (o) prefetch(this.g, o.x, o.z, 120); } catch { /* no spot */ }
    fun.dlg.open(sp, [q.accept], () => {
      fun.ui.showSplash('Quest started', q.title, q.brief);
      fun.sfx.itemGet();
      this.refreshMarks(); fun.track();
    });
  }
  park() { this.parked = this.active; this.active = null; }
  // the one that waited goes on
  unpark(n) { if (!this.parked || this.active) return; const a = this.active = this.parked; this.parked = null; this.refreshMarks(); this.g.hud.setStatus(''); if (n && a.def.helped) a.def.helped(a.st, n); }
  // done, wherever you are: they tell you themselves if they can be seen from here, else a word on the spot
  finish(extra = '') { const a = this.active; if (!a) return; const n = this.npcs[a.def.giver], P = this.g.player.pos; this.complete(!(n.char && n.obj.visible && Math.hypot(n.x - P.x, n.z - P.z) < 60), extra); }
  abandon(silent) {
    const a = this.active; if (!a) return;
    if (a.def.cleanup) a.def.cleanup(a.st);
    this.clearItems(); this.active = null; this.g.hud.setStatus('');
    if (!silent) this.g.hud.toast(a.def.title, 'Quest dropped. Talk to ' + this.npcs[a.def.giver].name + ' any time to start again.');
    this.refreshMarks(); this.unpark();
  }
  complete(onSpot = false, extra = '') {
    const fun = this.fun, a = this.active; if (!a) return;
    const q = a.def, n = this.npcs[q.giver], sp = { name: n.name, role: n.role, voice: n.voice, npc: n };
    if (q.cleanup) q.cleanup(a.st);
    this.clearItems(); this.active = null; this.g.hud.setStatus('');
    fun.s.quests[q.id] = 'done'; fun.save();
    this.refreshMarks();
    const reward = () => {
      fun.ui.showSplash('Quest complete', q.title, extra || `${q.reward} acorns`, ACORN);
      fun.sfx.fanfare('gold');
      const P = this.g.player.pos; fun.fx.confetti(P.x, P.y + 1.5, P.z, 90);
      setTimeout(() => fun.award(q.reward, q.title), 700);
      if (q.id === 'legend') { fun.shop.unlock('crown'); }
      fun.emit('quest', q.id); bus.emit('quest', { id: q.id, phase: 'complete' });
      this.unpark(n); if (this.active) return;
      // point at the next student
      const next = q.next && this.questFor(q.next) ? q.next : this.nearestOpen();
      this.setHint(next || null);
    };
    // timed quests finish where you are (the giver isn't there); the others are told face to face
    if (onSpot) { reward(); const L = typeof q.done === 'function' ? q.done(a.st) : q.done, t = typeof L[0] === 'string' ? L[0] : L[0].text; setTimeout(() => this.g.hud.toast(n.name, stripTags(t), 6000), 1800); }
    else fun.dlg.open(sp, typeof q.done === 'function' ? q.done(a.st) : q.done, reward);
  }
  fail(msg) {
    const fun = this.fun, a = this.active; if (!a) return;
    if (a.def.cleanup) a.def.cleanup(a.st);
    this.clearItems(); this.active = null; this.g.hud.setStatus('');
    fun.sfx.fail(); fun.ui.callout('Quest failed', '#ff9a7a');
    this.g.hud.toast(a.def.title, msg || a.def.fail || 'Talk to them again to retry.', 6000);
    this.refreshMarks(); this.unpark();
  }
  nearestOpen() {
    const P = this.g.player.pos; let best = null, bd = 1e9;
    for (const [id, n] of Object.entries(this.npcs)) { if (!this.questFor(id)) continue; const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; best = id; } }
    return best;
  }

  // ---------------------------------------------------------------- objectives in the world
  spawnItem(kind, x, y, z, onGet, o = {}) {
    const mesh = buildItem(kind); mesh.position.set(x, y, z); this.g.scene.add(mesh);
    const it = { kind, mesh, x, y, z, y0: y, onGet, got: false, r: o.r || (kind === 'flyer' ? 1.7 : 1.5), r3: o.r3, hidden: o.hidden, flutter: o.flutter, roof: o.roof, t: Math.random() * 6 };
    this.items.push(it); return it;
  }
  clearItems() { for (const it of this.items) this.disposeMesh(it.mesh); this.items = []; }
  disposeMesh(m) { if (!m) return; this.g.scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  searchRing(x, z, r) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    m.position.set(x, GROUND.mark, z); m.renderOrder = 2; this.g.scene.add(m); return m;
  }
  roofY(x, z) { return this.g.collision.floorAt(x, z, 200)[0] || 16; }   // (the campus, wherever you are)
  // a landmark was just built: items on a roof (o.roof: how far above it) sit on the roof as it's drawn now
  reroof() {
    for (const it of this.items) {
      if (it.got || it.roof == null) continue;
      it.y = it.y0 = this.roofY(it.x, it.z) + it.roof; it.mesh.position.y = it.y0;
    }
  }
  // the objective is done: show it, then the giver's marker turns into "?" and the compass points back to them
  ready(st, kicker, title, text) { if (st.have) return; st.have = true; this.fun.ui.showSplash(kicker, title, text); this.fun.sfx.itemGet(); this.refreshMarks(); this.fun.track(); }
  // carry a quest item: the pizza in your hands, the drone under the board
  carry(kind) {
    const P = this.g.player;
    if (this.carried) { P.obj.remove(this.carried); this.carried = null; }
    if (!kind) return;
    const m = buildItem(kind);
    if (kind === 'pizza') m.position.set(0, 1.12, 0.36); else { m.scale.setScalar(0.55); m.position.set(0, 1.3, -0.42); } // the drone rides on your back
    P.obj.add(m); this.carried = m;
  }
  photo(st, t) {
    const fun = this.fun, g = this.g, P = g.player;
    // a clean frame: hide yourself, render once, grab a 4:3 crop
    const vis = P.obj.visible; P.obj.visible = false;
    if (g.post && g.post.render) g.post.render(0); else g.renderer.render(g.scene, g.camera); // the full picture: sky, grading
    const src = g.renderer.domElement, cv = document.createElement('canvas'); cv.width = 240; cv.height = 180;
    const sw = src.width, sh = src.height, cw = Math.min(sw, sh * 4 / 3), ch = cw * 3 / 4;
    cv.getContext('2d').drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, 240, 180);
    P.obj.visible = vis;
    const url = cv.toDataURL('image/jpeg', 0.72);
    st.shots[t.id] = true;
    this.photos.push({ url, name: t.name });
    try { const al = JSON.parse(localStorage.getItem('uiuc.fun.album') || '[]'); al.push({ url, name: t.name }); localStorage.setItem('uiuc.fun.album', JSON.stringify(al.slice(-6))); } catch { /* storage full */ }
    fun.sfx.shutter();
    const f = g.hud.flash; f.style.transition = 'none'; f.style.opacity = 0.85; requestAnimationFrame(() => { f.style.transition = 'opacity 0.6s'; f.style.opacity = 0; });
    fun.ui.polaroid(url, t.name.replace(/^the /, '').replace(/^./, c => c.toUpperCase()));
    const n = Object.keys(st.shots).length;
    if (n >= 3) setTimeout(() => this.ready(st, 'Objective complete', 'Three perfect shots', 'Show them to Oona by the Main Library.'), 1400);
    else fun.ui.callout(`Photo ${n} of 3`, '#ffd28a');
  }

  update(dt) {
    const g = this.g, fun = this.fun, P = g.player.pos;
    const a = this.active;
    for (const n of Object.values(this.npcs)) n.update(dt, P, !this.questFor(n.id));
    if (a && g.state === 'play' && a.def.tick) a.def.tick(a.st, dt);
    // quest items: float, spin, sparkle; pick up on contact
    for (const it of this.items) {
      if (it.got) continue;
      it.t += dt; const m = it.mesh;
      if (it.kind === 'flyer') {
        const k = it.flutter;
        m.position.set(it.x + Math.sin(it.t * 0.5 + k) * 6, it.y0 + Math.sin(it.t * 1.3 + k) * 0.7, it.z + Math.cos(it.t * 0.37 + k * 2) * 5);
        m.rotation.set(Math.sin(it.t * 2.1 + k) * 0.8, it.t * 0.9 + k, Math.sin(it.t * 1.7) * 0.6);
      } else if (it.kind === 'calc') {
        m.position.y = it.y0;
      } else if (it.kind === 'drone') {
        m.position.y = it.y0 + Math.sin(it.t * 2) * 0.05; m.rotation.y = Math.sin(it.t * 0.5) * 0.2;
        if (m.userData.led) m.userData.led.visible = (it.t % 0.8) < 0.4;
      } else { m.position.y = it.y0 + Math.sin(it.t * 2.2) * 0.12; m.rotation.y = it.t * 1.8; }
      const ix = m.position.x, iz = m.position.z;
      const d = Math.hypot(P.x - ix, P.z - iz);
      const showSpark = it.hidden ? d < it.hidden : d < 60;
      if (showSpark && Math.random() < dt * (it.hidden ? 9 : 5)) fun.fx.emit('spark', ix + (Math.random() - 0.5) * 0.6, m.position.y + 0.2 + Math.random() * 0.4, iz + (Math.random() - 0.5) * 0.6, { speed: 0.6, up: 1.2, size: it.hidden ? 0.5 : 0.35 });
      const hit = it.r3 ? Math.hypot(d, P.y + 0.6 - m.position.y) < it.r3 : (d < it.r && P.y < m.position.y + 2.2);
      if (hit && g.state === 'play') {
        it.got = true; this.disposeMesh(m);
        fun.fx.burst('star', ix, m.position.y + 0.3, iz, 18, { speed: 3 });
        it.onGet && it.onGet();
      }
    }
    if (this.carried && this.carried.userData.led) this.carried.userData.led.visible = (fun.t % 0.8) < 0.4;
  }
}

const P_facing = (g) => g.player.facing;
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function stripTags(s) { return s.replace(/<[^>]+>/g, ''); }

// little props in the right hand (or both, for the pizza)
function addProp(ch, kind) {
  const hand = ch.arms.find(a => a.s > 0).el;
  let m;
  if (kind === 'disc') { m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.025, 20), std('#ff5f05', { roughness: 0.4 })); m.position.set(0.04, -0.3, 0.04); m.rotation.z = 1.2; }
  else if (kind === 'book') { m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.18), std('#7a1f2b')); m.position.set(0, -0.3, 0.04); }
  else if (kind === 'camera') { m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.07), std('#1c1c1f', { roughness: 0.4 })); m.position.set(0, -0.3, 0.06); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12), std('#2a2a2a')); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0, 0.05); m.add(lens); }
  else if (kind === 'pizza') { m = buildItem('pizza'); m.position.set(0, 1.18, 0.34); ch.root.add(m); return; }
  if (m) { m.castShadow = true; hand.add(m); }
}
// Sal holds the pizza box out in front with both hands
function holdBox(ch) { for (const a of ch.arms) { a.sh.rotation.set(-1.05, 0, a.s * 0.18); a.el.rotation.set(-0.55, 0, 0); } }
