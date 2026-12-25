// Everything June says. Two or three lines at a time, never more than three boxes in a row. (<em>: the words that matter)
import { say as K } from '../input.js';

// (one box, and the suit is on: everything else she has to say can wait until you have swung from something)
export const HELLO = () => ['You made it! I\'m <em>June</em>, your orientation leader. Everybody gets one of these. Hold still!'];
export const HELLO_SUITED = () => ['You made it! I\'m <em>June</em>, your orientation leader, and you are already wearing the suit. I love you.'];
export const ROOF = (name, seen) => [`Look at you! Okay, this is <em>UIUC 100</em>. Nobody has ever failed it. ${seen ? 'See the' : 'There\'s a'} <em>golden acorn</em>${name ? ` up on ${name}` : ' up on a roof'}${seen ? '?' : '.'} Go get it. The suit runs up walls. Nobody told the walls.`];
export const ROOF_CALL = (name) => [`You're FLYING! It's June, I got your number off a form. There's a <em>golden acorn</em>${name ? ` up on ${name}` : ' on a roof near you'}. The suit runs up walls. Go!`];
const UP = (up) => (up ? 'You\'re UP there! I can see you from here! I\'m waving! That was me!' : 'You were UP there! I saw you! I waved! That was me!');
// signs: the badges over the games come up as she says it (signs/index.js reveal), or null when they are switched off
const ALL = (up, signs) => (signs ? [{ text: up ? 'Now look out over campus. See the <em>signs</em>? There\'s a game under every single one.' : 'I put up <em>signs</em> all over campus. Big round ones, in the air. There\'s a game under every single one.', on: signs }] : []);
export const VIEW = (up, signs) => [UP(up), ...ALL(up, signs),
  `${signs ? 'My favorite is' : 'There\'s a wall'} at <em>Lincoln Hall</em>, by the Main Quad. You climb INTO ${signs ? 'the wall' : 'it'}. Go win that! Or win anything, I\'m not your mom.`];
export const VIEW_WON = (up, signs) => [UP(up), ...ALL(up, signs)];
export const LIGHT = () => ['You WON! I heard it from here! I told everyone I trained you!',
  'Hey, look south. See that <em>light</em> in the sky? Somebody left the telescope on at the <em>Observatory</em>. Go look in it. I\'ll meet you there.'];
export const LIGHT_WON = () => ['Hey, look south. See that <em>light</em> in the sky? Somebody left the telescope on at the <em>Observatory</em>. Go look in it. I\'ll meet you there.'];
export const BYE = () => ['You\'re back! You have a leaf in your hair. That was a whole <em>other world</em> in there, right? There are four.',
  'So. You need <em>120 hours</em> to graduate. That was <em>15</em>.',
  'Your compass knows the next class. Go! I have six more of you today.'];
export const BYE_CALL = () => ['It\'s June! You went in the telescope! Four worlds in there and you\'ve seen one.', 'So. You need <em>120 hours</em> to graduate. That was <em>15</em>. Your compass knows the next class. Go!'];
// if you walk up to her while something is still to do
export const REMIND = { suit: () => [K('It\'s all yours! Press <kbd>R</kbd> and it goes on over your clothes. Very flattering. Very orange.', 'It\'s all yours! Tap <em>Suit</em> and it goes on over your clothes. Very flattering. Very orange.')],
  roof: () => [K('The gold acorn! Hold <kbd>Shift</kbd> and run straight at the building. Don\'t slow down. That\'s the whole trick.', 'The gold acorn! Push the stick all the way and run straight at the building. Don\'t slow down. That\'s the whole trick.')],
  game: () => ['Win one game. Any game! The wall at Lincoln Hall is my favorite. I have never once finished it with my hat on.'],
  glass: () => ['The telescope! At the Observatory, south of the Quad. Follow the light. Bring back a piece of glass. Don\'t ask me how.'] };
// afterwards
export const OFFER = () => 'Hi! I\'m <em>June</em>, orientation leader. I can still sign you up for <em>UIUC 100</em>. Ten minutes, <em>15 credit hours</em>, one free suit.';
export const LATER = () => ['No pressure! I\'ll be right here. I live here now, basically.'];
export const AFTER = [['Look who it is! My favorite graduate of a ten minute class.'], ['I\'m on coffee six. I can hear colors.'], ['A freshman asked me where the North Quad was. I said north. I\'m very good at this.'],
  ['Did you go back in the telescope? I looked in it once and a goose looked back.'], ['If you\'re ever lost, find a tall roof. If you\'re still lost, find a taller one.']];
// on the card, as if she had texted it
export const TEXT = {
  hello: () => 'I see you! Orange shirt, waving. Come say hi!',
  suit: () => 'Put it on! It goes right over your clothes.',
  roof: (G) => (G.suitOn() && !G.swung() ? 'It fits! Now SWING! It grabs onto anything tall.' : 'Go get the golden acorn. Any roof counts, honestly.'),
  game: () => 'Win one game. The wall run at Lincoln Hall is my favorite.',
  glass: (G) => (G.near(G.scopeSpot(), 16) ? 'Look in it! Pick Quad World. Bring me a piece of glass.' : 'Follow the light to the telescope!'),
  fin: () => 'Nice work, freshman. Your next class is on the compass.',
};
export const CHEER = { hello: 'Hi!!', suit: 'Looking SHARP', roof: 'YOU\'RE SO HIGH UP', game: 'You won!!', glass: 'Is that GLASS?' };
