// What the tower asks for: old songs (all long in the public domain) that need only its seven bells. Those are tuned
// G A C D E G A, so whatever you ring by accident sounds right too. One line of a song = one full rope.
// [syllable, bell (0 the lowest, at the left), eighths it lasts]
const line = (s) => s.trim().split(/\s+/).map(w => { const [t, b, n] = w.split(':'); return { s: t.replace(/_/g, ' '), c: +b, n: +(n || 2) }; });
export const BELLS = [55, 57, 60, 62, 64, 67, 69];                 // (midi)
export const BASS = [48, 48, 48, 50, 48, 43, 45];                  // what goes well under each
// (a syllable that ends in - runs on into the next)
export const SONGS = [
  { name: 'Mary Had a Little Lamb', lines: [
    line('Ma-:4 ry:3 had:2 a:3 lit-:4 tle:4 lamb,:4:4'),
    line('its:3 fleece:3 was:3:4 white:4 as:5 snow,:5:4'),
    line('And:4:1 ev-:4 ery-:3 where:2 that:3 Ma-:4 ry:4 went,:4:4'),
    line('the:4 lamb:3 was:3 sure:4 to:3 go.:2:6')] },
  { name: 'Old MacDonald', lines: [
    line('Old:2 Mac-:2 Don-:2 ald:0 had:1 a:1 farm,:0:4'),
    line('E:4 I:4 E:3 I:3 O.:2:6'),
    line('And:0 on:2 that:2 farm:2 he:0 had:1 some:1 chicks,:0:4'),
    line('E:4 I:4 E:3 I:3 O.:2:6')] },
  { name: 'Auld Lang Syne', lines: [
    line('Should:0 auld:2:3 ac-:2:1 quain-:2 tance:4 be:3:3 for-:2:1 got:3:2'),
    line('and:4 nev-:2:3 er:2:1 brought:4 to:5 mind?:6:6'),
    line('For:6 auld:5:3 lang:4:1 syne,:4 my:2 dear,:3:6'),
    line('for:4 auld:2:3 la-:1:1 a-:1 ang:0 syne.:2:6')] },
  { name: 'Amazing Grace', lines: [
    line('A-:0 maz-:2:4 ing:4 grace,:4:4 how:3 sweet:2:4'),
    line('the:1 sound:0:4 that:0 saved:2:4 a:4 wretch:4:4'),
    line('like:3 me!:5:8 I:4 once:5:4 was:4 lost,:2:4'),
    line('but:0 now:1:4 am:2 found,:0:6'),
    line('was:0 blind,:2:4 but:4 now:4:4 I:3 see.:2:6')] },
  { name: 'Swing Low, Sweet Chariot', lines: [
    line('Swing:4:4 low,:2:6 sweet:4 char-:2 i-:2 ot,:1:4'),
    line('com-:2 ing:2 for:2 to:2 car-:4 ry:5 me:5 home.:5:6')] },
];
