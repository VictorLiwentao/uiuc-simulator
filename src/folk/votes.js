// What everybody on campus says when asked to endorse a squirrel (mayor.js). One line each, by the id of who gives the quest;
// tools/folk-check.mjs makes sure nobody is left out. Data only.
export const NEED = 3;
export const VOTES = {
  wren: 'The squirrel? He walked me to the wrong building once. With total confidence. He has my vote.',
  theo: 'One candidate, one outcome. Finally, an elegant election. Yes.',
  marty: 'He stole my disc and then he gave it BACK. The elms have never once given it back. I\'m in.',
  zip: 'He\'s FAST. We race every morning. I\'m zero and forty. Vote squirrel!',
  juniper: 'As a scientist I am neutral. As a person I have made him a tiny flag.',
  margo: 'He has presence. He has a HAT. Tell him yes, a thousand times, and to project from the belly.',
  oona: 'He held still for a portrait for four whole minutes. No senior ever has. Yes.',
  devika: 'I read his platform. It\'s nuts. No, it\'s a list of nuts. It compiles. Endorsed.',
  felix: 'He bit my drone. It was a fair bite. I want a mayor who stands for something.',
  sal: 'He tips in acorns. But he TIPS. That\'s a yes with extra cheese.',
  bea: 'He drafts behind my wheel for a mile and never says thank you. That\'s a leader.',
  hana: 'He buried something in the moss, and then he smoothed the moss. A tidy mayor. Yes.',
  statue: 'I would nod, but you see the problem. Put me down as a firm yes.',
  gus: 'He puts leaves INTO piles. On purpose! With his little hands! He gets my vote and my rake.',
  quill: 'My hat speaks well of him. I have learned to listen to it. So, reluctantly: yes.',
  tilly: 'YES! Does he need a band? I\'m a band. I\'m most of a band.',
  ollie: 'Zzz... squirrel... yes... zzz. That counts. I checked. Zzz.',
  bram: 'Fun fact: he is the tallest mayor this campus has ever had. Do not look that up. Yes!',
  ghost: 'I have seen every mayor this campus ever had. He is the first who has seen ME. Yes.',
  kernel: 'He and my client have a history. It was settled out of court, for an undisclosed ear. We endorse.',
  duck: 'A land mammal. Hm. But a captain knows a captain. Aye.',
};
// who may still be asked: helped, not asked yet, not himself. helped: (id) => bool, votes: ids
export const canAsk = (id, helped, votes) => id !== 'mayor' && !!VOTES[id] && helped(id) && !votes.includes(id);
