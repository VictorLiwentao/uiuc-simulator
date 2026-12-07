// Overheard conversations: now and then a student walking past says something, shown as a speech bubble over their
// head. Lines depend on where you are, the hour, the weather and the passing period; sometimes two students trade a
// few lines, and a passing cyclist may call "On your left!". A tiny pooled DOM overlay: per frame only transforms and
// opacity are written (and only when they change); reads (a new bubble's size, HUD panel rects) wait for a clean layout.
import * as THREE from 'three';
import { params } from './config.js';

const CSS = `
#chatter { position: fixed; inset: 0; pointer-events: none; z-index: 13; overflow: hidden; contain: strict; }
#chatter.off { display: none; }
.chat-b { position: absolute; left: 0; top: 0; transform-origin: 0 0; width: max-content; max-width: 260px;
  padding: 7px 12px 8px; background: #15233d; color: #f4ead8; border: 1px solid rgba(201,163,92,0.62); border-radius: 12px;
  font-family: var(--ui); font-size: calc(15.5px * var(--s, 1)); line-height: 1.34; letter-spacing: 0.01em; text-wrap: pretty;
  box-shadow: 0 6px 18px rgba(0,0,0,0.3); opacity: 0; visibility: hidden; will-change: transform, opacity; }
.chat-b .who { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin: 0 7px 1px 0; vertical-align: middle;
  box-shadow: 0 0 0 1px rgba(244,234,216,0.55); }
.chat-b .tail { position: absolute; left: 0; bottom: -6px; width: 11px; height: 11px; background: inherit;
  border: solid rgba(201,163,92,0.62); border-width: 0 1px 1px 0; }
.chat-b.bike { font-style: italic; }
@media (max-width: 700px) { .chat-b { font-size: 14px; max-width: min(240px, 70vw); padding: 6px 10px 7px; } }
`;

// ------------------------------------------------------------------------------------------------ lines
// Single lines by context. Exchanges (TALKS) alternate speakers: A, B, A.
const LINES = {
  general: [
    'Wait, the midterm is THIS Thursday?',
    "I've walked past this building for two years and never gone in.",
    'My roommate labels her yogurt now. It\'s getting serious.',
    'Okay, hear me out: nap first, then study.',
    'I took a wrong turn and ended up in somebody\'s lab.',
    'My group project partner finally answered. At 3 a.m.',
    '...and then the lecturer said "that\'s trivial" and moved on.',
    'I have four pages of notes and zero understanding.',
    'Did you register yet? My time ticket is Friday.',
    'Everything I own is orange and blue now.',
    'Free pizza at the club meeting. That\'s my whole reason.',
    'This sidewalk was not this long freshman year.',
    'I\'m officially declaring a nap emergency.',
    '...so now I\'m minoring in it, apparently.',
    'I changed my major again. Third time\'s the charm.',
    'Which way is north? It\'s all so flat.',
    'Corn in every direction. I love it here, honestly.',
    'Remind me to call my grandma back.',
    'Is the review session in the same room as lecture?',
    'My TA leaves nicer comments than my essays deserve.',
    'I\'m one more group chat away from losing it.',
    'We should start a club. For what? Doesn\'t matter.',
    'My calendar is color-coded and I\'m still late.',
    'The best study spot is wherever the outlets are.',
    '...and that\'s how I accidentally joined three RSOs.',
    'I made a spreadsheet to track my spreadsheets.',
    'Can you believe it\'s already week ten?',
    'The homework said "quick" and it was not quick.',
    'I\'m emailing my advisor. Wish me luck.',
    'My laptop\'s at four percent and I\'m still walking.',
    'I think I left my water bottle in lecture again.',
    'Grad school? Ask me after finals.',
    'It was open note and I still panicked.',
    'Finals week is coming. I can feel it in my bones.',
    'My backpack weighs a ton. It\'s mostly snacks.',
    'I haven\'t seen my roommate awake in a week.',
    'Let\'s study together. Like, actually study.',
    'I need a nap, a snack, and a 4.0. In that order.',
    'I keep meaning to visit the art museum.',
    'Two more weeks and then break. Two more weeks.',
    'I finally learned where all the bathrooms are.',
    'My planner says "relax" at 9 p.m. Ambitious.',
    'I wrote my name on the exam and felt accomplished.',
    'Do you think the dining hall will have the good pasta?',
    'Wait, was that today or tomorrow? It\'s due tomorrow. Right?',
    'I\'ve been saying "one more episode" since Tuesday.',
    'Okay, new plan: I become a morning person.',
    'Honestly? Best decision I made was coming here.',
  ],
  squirrel: [
    'That squirrel just made direct eye contact with me.',
    'A squirrel stole half my bagel. The good half.',
    'The squirrels here are bigger than my cat.',
    'Don\'t feed them. They remember faces.',
    'I swear that squirrel follows me to class.',
    'Was that a black squirrel? I thought they were a myth.',
    'Pretty sure the squirrels run this campus.',
    'That one has an acorn in each cheek. Respect.',
    'Someone said there\'s a squirrel with white patches around here.',
    'Have you ever seen Pinto Bean? I\'ve been looking for a year.',
    'Pinto Bean is real. I have one blurry photo to prove it.',
    'If I see Pinto Bean today, I\'m acing this exam.',
    'That squirrel ran up the tree with a whole slice of pizza.',
  ],
  pinto: [
    'Wait. Is that... Pinto Bean?!',
    'Pinto Bean! Get your phone out, quick!',
    'No way, the piebald squirrel is real!',
    'Pinto Bean sighting! My whole week is made.',
    'Shh, don\'t scare Pinto Bean.',
    'Three years here and I finally saw Pinto Bean.',
  ],
  phone: [
    'No, Mom, I\'m eating vegetables. Sometimes.',
    'Yeah, I\'m walking to class right now. I promise.',
    'Can I call you back? I\'m about to go into lecture.',
    'Grandma, you have to hold the button to talk.',
    'Yes, I\'m wearing a coat. ...Okay, I\'ll go get my coat.',
    'Hi Dad! No, I didn\'t forget laundry. Well...',
    'I\'m on the Quad. No, the other quad. There are several.',
    'You\'re here? Where? I see a thousand orange shirts.',
  ],
  morning: [
    'I need coffee before I can form sentences.',
    '8 a.m. lectures should be against the rules.',
    'The dining hall had waffles this morning!',
    'Why is it so quiet? Oh right, everyone\'s asleep.',
    'I woke up nine minutes ago. Be gentle.',
    'Campus is so pretty this early. Don\'t tell anyone I said that.',
    'I set five alarms. I heard the fifth one.',
    'My hair is still wet. It\'s fine. It\'s fine.',
    'Coffee number one. Of many.',
    'I\'m not a morning person, I\'m a morning survivor.',
    'Early bird gets the good seat in Foellinger.',
    'I ate breakfast standing up. Peak efficiency.',
  ],
  lunch: [
    'Lunch? Lunch.',
    'I\'ve been thinking about lunch since 9 a.m.',
    'Let\'s eat outside, it\'s too nice to be indoors.',
    'Grab and go, I have class at one.',
    'Is it too early for lunch? It\'s never too early.',
    'I packed a sandwich and ate it at ten.',
  ],
  evening: [
    'The light right now is unreal. Take a picture.',
    'Golden hour on campus hits different.',
    'The sky is so orange. Very on brand.',
    'Dinner? I\'ve been running on snacks since noon.',
    'Sunsets here are huge. It\'s all the flat land.',
    'Look at the light on the buildings. Wow.',
    'Let\'s walk slowly, it\'s too nice out.',
    'Evening class? Brave.',
    'Every evening I forget how pretty this place is.',
    'The squirrels are doing their evening rush hour.',
    'Night class in an hour. Snack first.',
    'Sunset walk? Sunset walk.',
  ],
  night: [
    'Grainger at 2 a.m. is a whole different world.',
    'It\'s due at midnight. It\'s 11:40. We\'re fine.',
    'Campus is so peaceful at night.',
    'You can actually see some stars out here.',
    'Late-night snack run? I\'m buying.',
    'I only came out for food and now I\'m philosophizing.',
    'Walk me back to the dorm? It\'s sort of on your way.',
    'I\'m sleeping for twelve hours after this.',
    'My code finally compiled. I need to tell someone.',
    'Text me when you get home, okay?',
    'The lamps on the Quad are so pretty at night.',
    'We studied six hours and I remember one fact.',
    'Do you think the library\'s still open?',
    'Tomorrow-me is going to be so upset.',
  ],
  rain: [
    'They never cancel class. Not even for this.',
    'My shoes are soaked. Both of them. Somehow.',
    'My umbrella flipped inside out on the Quad.',
    'The Quad turns into a lake every single time.',
    'I\'ve accepted being wet today.',
    'Who knew a backpack could hold this much water?',
    'The app said zero percent chance of rain!',
    'At least the squirrels are hiding too.',
    'Wait under the overhang, it\'ll pass. Maybe.',
    'My notes are a watercolor painting now.',
    'Puddle! Left! ...Too late.',
    'The Boneyard\'s going to be overflowing after this.',
  ],
  storm: [
    'Was that thunder? Walk faster.',
    'Every thunderclap is my grade dropping.',
    'Lightning! Okay, okay, we\'re going inside.',
    'Classic Illinois. It was sunny an hour ago.',
    'Did class get canceled? No? Of course not.',
    'This is a nap-and-listen-to-the-rain kind of day.',
  ],
  snow: [
    'They never cancel class. Ever.',
    'The sidewalk is basically an ice rink.',
    'I slipped in front of the whole Quad. Iconic.',
    'Okay, the snow is pretty. I\'ll admit it.',
    'Snowball fight after class? You\'re on.',
    'Three layers and I still can\'t feel my face.',
    'Someone built a tiny snowman on that bench.',
    'Do you think they salted the steps before lecture?',
    'My boots are not as waterproof as advertised.',
    'This is the year I buy real gloves.',
    'Snow day? In this state? Keep dreaming.',
    'Walk in the footprints, it\'s safer.',
  ],
  wind: [
    'The wind here is personal. It knows my name.',
    'Nothing to stop the wind out here but us.',
    'Flat land, endless wind. Classic Illinois.',
    'I\'m walking backwards so the wind hits my backpack.',
    'That gust just took my hat to Urbana.',
    'Why is it always windier between buildings?',
    'My ears are going to fall off.',
    'Hold on to your coffee, the wind wants it.',
  ],
  fog: [
    'I can\'t even see the end of the Quad.',
    'It\'s like walking around in a dream.',
    'Spooky fog day. I love it.',
    'I lost you in the fog for a second there.',
    'The fog makes campus look like a movie set.',
  ],
  pp: [
    'Ten minutes to cross campus? Who planned this?',
    'Excuse me, sorry, late, sorry!',
    'Run! Lecture starts in four minutes!',
    'I\'m going to be late. Again.',
    'Why is my next class all the way at the South Quad?',
    'Speed walking is my cardio.',
    'Bikes everywhere! Watch out!',
    'If I sprint, I can still make it.',
    'My last class let out late. It\'s a domino effect.',
    'Left at the Union, right at Lincoln Hall, go go go!',
    'Every crosswalk is red when you\'re late.',
    'Can\'t talk, quiz at the top of the hour!',
    'Just slip in the back, nobody will notice.',
    'Nine minutes if I don\'t stop. Don\'t make me stop.',
  ],
  cs: [
    '...so I just rewrote the whole linked list.',
    'My CS 225 MP passes every test but one.',
    'The office hours queue is forty people deep.',
    'It works on my machine. Why not the autograder?',
    'Three hours. One missing semicolon.',
    'CS 124 was fun. CS 225 is... character building.',
    'Segfault. Again. I\'m going to scream into a pillow.',
    'My hash table has more collisions than the bike lane.',
    'Want to pair program? I\'ll bring snacks.',
    'CS 374 is just math wearing a hoodie.',
    'My CBTF slot is at 8 a.m. Pray for me.',
    'Did you push before you left? Please say you pushed.',
    'I fixed one bug and made three new ones.',
    'Recursion finally clicked. In the shower, of course.',
    'Hackathon this weekend. No sleep, all snacks.',
    'My resume says "proficient in C++". Bold claim.',
    'Valgrind says I\'m leaking memory. And sanity.',
    'Should I take CS 341 or CS 411 next semester?',
    'I drew the whole tree on a whiteboard and it\'s still wrong.',
  ],
  ece: [
    'ECE 391 has eaten my entire semester.',
    'The checkpoint is due Monday and the kernel won\'t boot.',
    'I stared at this circuit for an hour. It\'s a wire.',
    'ECE 110 lab: our robot car drove straight into a wall.',
    'Did you see the solar panels on the roof? So cool.',
    'My multimeter and I are not on speaking terms.',
    'ECE 220 pointers finally make sense. Mostly.',
    'I made an LED very, very bright. Once.',
    'The FPGA lab is taking over my life.',
    'Is it the voltage law or the current law? Both?',
    'Page fault. Page fault. I see them in my sleep.',
    'Who knew a breadboard could cause so much heartbreak?',
  ],
  eng: [
    'Career fair is next week and my resume is a mess.',
    'I talked to a recruiter and forgot my own major.',
    'The PHYS 211 exam was all pulleys. All of them.',
    'MATH 241 has me seeing in three dimensions now.',
    'Engineering Open House is going to be huge this year.',
    'My lab report is longer than the lab.',
    'Team meeting at nine. P.M.',
    'Free bagels in the atrium! Go, go, go.',
    'Statics homework has me questioning gravity.',
    'Our robot works. As long as nobody breathes on it.',
    'I need an internship, a nap, and a miracle.',
    'My design team chat has 400 unread messages.',
    'The concrete canoe actually floated this time!',
    'Did you get a career fair T-shirt? Best one yet.',
    'TAM 211 is just PHYS 211 with extra steps.',
    'We\'re building a bridge out of popsicle sticks. For credit.',
  ],
  study: [
    'Fourth floor is the silent floor. Like, actually silent.',
    'I found a desk with an outlet. I\'m never leaving.',
    'Whisper! People are studying.',
    'I\'ve read the same paragraph nine times.',
    'The stacks are a maze. I was lost for an hour.',
    'Pomodoro: twenty-five minutes, then snacks.',
    'I booked a study room. We have it for two hours.',
    'Someone\'s asleep on the couch in there. Respect.',
    'The reading room is gorgeous. The studying, less so.',
    'My flashcards have flashcards.',
    'Okay, phones in the bag. For real this time.',
    'I checked out a book from 1923. It smells amazing.',
    'During finals the library is basically my apartment.',
    'Is it weird that silence makes me nervous?',
  ],
  grainger: [
    'Grainger at midnight is peak engineering.',
    'The second-floor whiteboards are always taken.',
    'Meet me in the Grainger basement, by the computers.',
    'Everyone in Grainger looks like they\'re in a battle.',
    'I\'ve basically lived in Grainger since midterms.',
    'Grainger\'s quiet floor is quieter than my thoughts.',
  ],
  union: [
    'Bowling in the Union basement after this?',
    'The food court line is wrapping around again.',
    'I just need a quiet couch in the Union for a nap.',
    'My club meets upstairs. The room is impossible to find.',
    'There\'s free food at some event in the Union, apparently.',
    'Let\'s grab a table by the window.',
    'So many staircases in here. Where am I?',
    'Quick, before the lunch rush hits.',
    'The Union looks so good with the sunset behind it.',
    'Want to play pool downstairs?',
    'I printed my resume at the Union. Smells like success.',
    'Everyone\'s studying in the Union today.',
  ],
  quad: [
    'Frisbee on the Quad after class?',
    'I set up my hammock between those two trees. Perfect.',
    'Quad Day was so packed I signed up for eleven clubs.',
    'Let\'s meet at the Alma Mater.',
    'Everyone\'s out on the Quad today.',
    'The Quad on a sunny day is the best place on Earth.',
    'Let\'s lie on the grass and pretend there\'s no homework.',
    'I almost got hit by a frisbee. Almost.',
    'Did you know the Alma Mater left for repairs once?',
    'Grad photos at the Alma Mater are a must.',
    'Someone\'s playing guitar on the Quad again. Nice.',
    'I could watch the squirrels out here all day.',
    'Hammock city out here today.',
    'This is my favorite view on campus.',
    'Let\'s cut across the Quad, it\'s faster.',
    'Some of these trees are older than my grandparents.',
    'Remember Quad Day freshman year? We were so lost.',
    'Snack picnic on the Quad? I\'ll bring the blanket.',
  ],
  foel: [
    'Foellinger seats were made for very small people.',
    'That dome looks like a planetarium.',
    'Lecture in Foellinger: six hundred people, one outlet.',
    'ECON 102 in Foellinger. The clicker questions get me.',
    'There\'s a movie screening in Foellinger this weekend.',
    'Back row of Foellinger. Same seat every time.',
    'You can hear every whisper in Foellinger.',
    'Front row in Foellinger? Who are you?',
  ],
  altgeld: [
    'The chimes! It\'s 12:50, I\'m late!',
    'Did you know students play those chimes?',
    'MATH 241 in Altgeld. Triple integrals, my nemesis.',
    'Altgeld looks like a castle. A math castle.',
    'The math library in Altgeld is so beautiful.',
    'Every time the chimes ring I feel like I\'m in a movie.',
    'MATH 221 homework is due tonight. At midnight. Again.',
    'Altgeld\'s hallways are a labyrinth.',
    'I heard you can sometimes visit the chime tower.',
    'The chimes are playing something new today.',
  ],
  green: [
    'Dumplings? Noodles? Both?',
    'The 22 Illini just left. Of course it did.',
    'Green Street on a Friday is a whole scene.',
    'Bubble tea run? I deserve it.',
    'Let\'s try the new place on the corner.',
    'I\'m saving money. Starting tomorrow.',
    'Late-night pizza is a food group.',
    'Wright and Green, by the bus stop. See you there.',
    'Is that line for food? I\'m getting in it.',
    'I\'m convinced the crosswalk button does nothing.',
    'Late-night cookies? Late-night cookies.',
    'Everyone\'s out tonight. Campustown is alive.',
    'I basically live on Green Street now. Emotionally.',
  ],
  bus: [
    'Is this the 22 Illini or the 12 Teal?',
    'The bus tracker says "DUE". That could mean anything.',
    'I fell asleep on the 13 Silver and woke up in Urbana.',
    'Just tap your i-card when you get on.',
    'The bus driver waited for me. Faith in humanity restored.',
    'Next bus in four minutes. Want to walk instead?',
    'Bus to the terminal, then the train home for break.',
    'Bus or walk? It\'s cold enough to bus.',
  ],
  sports: [
    'Are you going to the game Saturday? Block I!',
    'My throat\'s still sore from the basketball game.',
    'The stadium is so huge when it\'s empty.',
    'The student section was so loud last night.',
    'Game day! Wear orange, obviously.',
    'My dad still calls it Assembly Hall.',
    'Did you see that last-second shot? I screamed.',
    'The Marching Illini halftime show was incredible.',
    'I want to watch a game from the very top row.',
    'Go Illini! Sorry, I just had to.',
    'The arena dome looks like a spaceship landed.',
    'The Illini actually looked good last weekend.',
  ],
  krannert: [
    'Student tickets for the orchestra were so cheap!',
    'The acoustics in the Great Hall gave me chills.',
    'Krannert at night is so elegant.',
    'My friend has a recital tonight. Want to come?',
    'I got lost in Krannert. It\'s a whole underground world.',
    'The jazz concert last week was amazing.',
    'You can hear the practice rooms from the hallway. So nice.',
    'Let\'s dress up for the concert. Sort of.',
  ],
  japan: [
    'The koi are huge. Like, cat-sized.',
    'Tea ceremony on Friday? I signed us up.',
    'The cherry blossoms here in spring are unreal.',
    'This garden is the calmest place on campus.',
    'Shh, it\'s so peaceful here.',
    'I come here when I need to reset.',
    'Look at that orange koi. He\'s posing.',
    'The arboretum is perfect for a long walk.',
  ],
  morrow: [
    'That\'s the oldest experimental field in the country.',
    'They\'ve been growing corn here since 1876.',
    'Don\'t step in the plots! Seriously.',
    'They built the old library underground so it wouldn\'t shade the corn.',
    'It\'s just corn. Historic corn, but corn.',
    'I love that one of the most famous things here is corn.',
    'Imagine being corn with this much fame.',
  ],
  dorm: [
    'Fire alarm at 3 a.m. again. Someone made popcorn.',
    'Laundry room\'s full. Of course.',
    'My roommate and I finally agreed on the thermostat.',
    'The dining hall has stir-fry tonight!',
    'Floor meeting at eight. There\'ll be cookies.',
    'My dorm room is smaller than this sidewalk.',
    'The elevator took four minutes. I could have flown.',
    'Movie night in the lounge?',
    'I got a package! It\'s... the socks I ordered.',
    'Ike or PAR for dinner? Big decision.',
    'I can hear my neighbor\'s music through the wall. It\'s good, though.',
    'Let\'s get to the dining hall before it closes.',
  ],
  rec: [
    'Leg day at the ARC. Pray for me.',
    'The climbing wall is so fun.',
    'Intramural soccer tonight! We\'ll lose, but still.',
    'Pickup basketball? I\'m rusty.',
    'I went to the gym once this semester. Does walking past count?',
    'The pool here is enormous.',
  ],
  chem: [
    'CHEM 102 lab: my solution was supposed to be pink.',
    'I can\'t find my goggles. Again.',
    'Organic chem is a puzzle that bites back.',
    'My titration went one drop too far. Neon pink.',
    'Lab coat, goggles, and a lot of hope.',
    'The quiz was all stoichiometry. I was ready.',
    'This building smells like science.',
    'CHEM 104 is CHEM 102 with more feelings.',
  ],
  phys: [
    'PHYS 211 exam had a pulley question again.',
    'PHYS 212: everything is a capacitor now.',
    'The Loomis lecture hall is freezing.',
    'The discussion quiz was easy if you did the prelecture.',
    'Assume a frictionless spherical cow.',
    'Torque is just spin with extra steps.',
  ],
  biz: [
    'Case competition this weekend. Business casual, I guess.',
    'Three coffee chats today. I\'m made of coffee now.',
    'ACCY 201 is all debits and credits.',
    'The atrium in here is the best on campus.',
    'My elevator pitch is longer than the elevator ride.',
    'ECON 102: supply, demand, and confusion.',
    'Networking event tonight. Wear the blazer.',
  ],
  hum: [
    'I rubbed the statue\'s nose in Lincoln Hall for luck.',
    'My RHET 105 essay is due tomorrow and I have a title.',
    'They say the English Building is haunted. I believe it.',
    'Philosophy class broke my brain today. In a good way.',
    'We read two hundred pages for one discussion section.',
    'For my psych credit I pressed a button for an hour.',
    'History lecture went on a tangent. Best class ever.',
    'I\'m learning Japanese and my flashcards are winning.',
    'PSYC 100 is making me analyze all my friends.',
    'That theater in Lincoln Hall is so pretty.',
  ],
  aces: [
    'Did you see the cows by the barns? So cute.',
    'The South Farms are so peaceful.',
    'Soil science is underrated, honestly.',
    'My plant for class is thriving. Unlike me.',
    'The arboretum is gorgeous this time of year.',
    'The ACES library has the best quiet corners.',
    'Ag classes have field trips. Real fields.',
    'I can name every tree on campus now. It\'s my power.',
  ],
  art: [
    'Studio all-nighter again. The model is almost done.',
    'I cut my finger on basswood. Worth it.',
    'The art museum is free. We should go.',
    'Critique is tomorrow and my design is still a sketch.',
    'I can\'t stop noticing building details now.',
    'Glue gun burns are a badge of honor.',
  ],
  bike: [
    'On your left!',
    'On your left! Sorry!',
    'Coming through!',
    'Bike! On your left!',
    'Passing on your left!',
    '\'Scuse me! On your left!',
    'Heads up, bike!',
    'Ding ding! Left side!',
    'Sorry, late for lab!',
    'Left, left, left!',
  ],
};

const TALKS = {
  general: [
    ['Did you finish the reading?', 'Define "finish".', 'So, no.'],
    ['Are you going to the review session?', 'Only if there\'s free food.', 'There\'s always free food.'],
    ['How was the exam?', 'I wrote a lot. Not sure any of it was right.'],
    ['Want to study tonight?', 'Only if we actually study this time.', 'No promises.'],
    ['I got an internship interview!', 'No way! Where?', 'I\'ll tell you when I get it.'],
    ['Did you eat today?', 'Does coffee count?', 'No.'],
    ['Is it Tuesday or Thursday?', 'It\'s Wednesday.', 'Even worse.'],
    ['My group ghosted me.', 'All of them?', 'All three. In one day.'],
    ['Should I take an 8 a.m. next semester?', 'Do you wake up before ten?', '...No.'],
    ['I\'m thinking about switching majors.', 'Again?', 'Fourth time\'s the charm.'],
    ['What did you get on the quiz?', 'A learning experience.', 'Same.'],
    ['Want to get food?', 'Always.'],
    ['I lost my i-card.', 'Check your phone case.', '...Found it.'],
    ['Going home for break?', 'Yep. Three hours of cornfields.', 'Bring snacks.'],
    ['Did the homework take you long?', 'Six hours.', 'It\'s four problems!'],
  ],
  greet: [
    ['Hey! Long time no see!', 'I know! Text me!'],
    ['Good luck on the exam!', 'You too!'],
    ['See you in lab!', 'Don\'t be late this time!'],
    ['Nice shirt!', 'Thanks! Free at Quad Day.'],
    ['Still on for dinner?', 'Six thirty! Don\'t forget!'],
    ['Hey! We had a class together!', 'Oh hey! Physics, right?'],
    ['Go Illini!', 'Go Illini!'],
    ['Hey! Did you get my text?', 'Replying right now, I swear!'],
  ],
  cs: [
    ['Did your code pass the autograder?', 'It passed... the compiler.', 'That\'s a start.'],
    ['Office hours?', 'The queue\'s at forty.', 'I\'ll bring snacks.'],
    ['Did you start the MP?', 'I opened the folder.', 'Progress!'],
    ['What\'s recursion again?', 'Ask me what recursion is.', 'What\'s recursion again?'],
    ['Did you push your code?', 'I thought you pushed!', 'Oh no.'],
  ],
  ece: [
    ['How\'s ECE 391 going?', 'What day is it?', 'That bad, huh.'],
    ['Does your circuit work?', 'It smells a little warm.', 'That\'s a no.'],
  ],
  eng: [
    ['Career fair tomorrow. You ready?', 'Twelve resumes and one blazer.'],
    ['Can I borrow your PHYS 211 notes?', 'They\'re mostly pulley doodles.', 'Perfect, same.'],
    ['My MATH 241 homework has a cone in it.', 'Every problem has a cone in it.'],
  ],
  quad: [
    ['Frisbee?', 'Frisbee.', 'Grab the one in my bag.'],
    ['Is that a hammock?', 'Three hammocks. Stacked.', 'Engineers, probably.'],
    ['Look, a squirrel!', 'There are like a thousand squirrels.', 'But look at this one!'],
    ['Quad Day was so fun.', 'I still get emails from nine clubs.'],
  ],
  study: [
    ['Can you hear that?', 'Hear what?', 'Exactly. Silent floor.'],
    ['How long have we been here?', 'Four hours.', 'And I\'ve done one problem.'],
    ['Is this seat taken?', 'Only by my backpack. Go for it.'],
  ],
  green: [
    ['Where do you want to eat?', 'I don\'t know, where do you want to eat?', 'We\'re never eating.'],
    ['Should we take the bus?', 'It\'s two blocks.', 'Two cold blocks.'],
    ['Is the 22 coming?', 'Says two minutes.', 'So, ten.'],
  ],
  rain: [
    ['Did they cancel class?', 'They never cancel class.', 'Never ever.'],
    ['You\'re soaked!', 'I had an umbrella. Had.'],
  ],
  snow: [
    ['Snowball fight?', 'After the quiz!', 'Deal.'],
    ['Think they\'ll cancel class?', 'In this state? Never.'],
  ],
  pp: [
    ['Where\'s your next class?', 'South Quad.', 'Run.'],
    ['Are we going to make it?', 'Only if we stop talking!'],
    ['Wait up!', 'Can\'t! Quiz!'],
  ],
  sports: [
    ['I-L-L!', 'I-N-I!'],
    ['Going to the game?', 'Already wearing orange.'],
    ['Did you see the game?', 'I lost my voice.', 'Worth it.'],
  ],
  night: [
    ['Are you sleeping tonight?', 'What\'s sleep?'],
    ['Text me when you get back.', 'Will do! You too.'],
    ['It\'s so quiet out here.', 'Everyone\'s in Grainger.', 'Or asleep. Lucky them.'],
  ],
  morning: [
    ['Coffee?', 'Coffee.', 'Two coffees.'],
    ['Good morning!', 'Is it, though?'],
  ],
  union: [
    ['Bowling after this?', 'Only if we get bumpers.', 'Bumpers are always allowed.'],
    ['Meet at the Union?', 'Which entrance?', '...There\'s more than one?'],
  ],
  dorm: [['Who burnt the popcorn?', 'Not me. This time.']],
  altgeld: [['Is that the chimes?', 'Yep. Means you\'re late.', 'I\'m always late.']],
  morrow: [['Is that just corn?', 'Historic corn.', 'Oh. Respect.']],
  japan: [['Look at the koi!', 'That one\'s bigger than my cat.']],
};

// Place name -> context keys (first match wins). Names come from game.hud.curPlace.
const PLACES = [
  [/Siebel Center for Computer|Digital Computer|NCSA|Coordinated Science/, ['cs', 'eng']],
  [/Electrical and Computer|Everitt|Holonyak/, ['ece', 'eng']],
  [/Grainger/, ['grainger', 'study', 'eng']],
  [/Engineering Hall|Bardeen|Talbot|Mechanical|Newmark|Transportation Building|Materials|Seitz|Ceramics|Campus Instructional|Agricultural Engineering|Beckman/, ['eng']],
  [/Loomis/, ['phys', 'eng']],
  [/Noyes|Roger Adams|Chemical and Life|Chemistry/, ['chem']],
  [/Library/, ['study']],
  [/Illini Union Bookstore|Green Street/, ['green', 'bus']],
  [/Illini Union/, ['union']],
  [/Foellinger/, ['foel', 'quad']],
  [/Main Quad|Alma Mater|Eternal Flame/, ['quad']],
  [/Altgeld/, ['altgeld']],
  [/Memorial Stadium|State Farm|Illinois Field|Huff Hall|Kenney|Atkins|Ice Arena/, ['sports']],
  [/Krannert Center|Music Building|Smith Memorial|Harding Band/, ['krannert']],
  [/Japan House/, ['japan']],
  [/Arboretum/, ['japan', 'aces']],
  [/Morrow Plots/, ['morrow']],
  [/Residence|Allen Hall|Nugent|Wassaja|Bousfield|Sherman Hall|Daniels|Ikenberry|Busey|Orchard Downs/, ['dorm']],
  [/Activities and Recreation|Campus Recreation|Armory/, ['rec']],
  [/Business Instructional|Wohlers|Kinley/, ['biz']],
  [/Lincoln Hall|English Building|Gregory|Literatures|Davenport|Harker|Psychology|Education Building|Law Building|Natural History|Henry Admin|Coble/, ['hum']],
  [/Mumford|Turner Hall|Bevier|Plant Sciences|South Quad|Round Barns|Veterinary|Funk ACES/, ['aces']],
  [/Architecture|Buell|Art and Design|Krannert Art|Siebel Center for Design/, ['art']],
  [/Illinois Terminal|Downtown/, ['bus']],
];

// Shuffle bag: every item comes out once before any repeats; a new round never starts with the last item.
class Bag {
  constructor(items) { this.items = items; this.order = []; this.i = 0; this.last = -1; }
  next() {
    if (this.i >= this.order.length) {
      const o = this.items.map((_, k) => k);
      for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
      if (o.length > 1 && o[0] === this.last) { const j = 1 + Math.floor(Math.random() * (o.length - 1)); [o[0], o[j]] = [o[j], o[0]]; }
      this.order = o; this.i = 0;
    }
    return this.items[this.last = this.order[this.i++]];
  }
}

const HEAD = 1.98;      // bubble anchor height: just above a walker's (or rider's) head
const TAIL = 7.5;       // px from the bubble's bottom edge to the tail tip
const RANGE = 10;       // m: who can be overheard
const MAX = 2;          // bubbles on screen at once
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

class Bubble {
  constructor(layer) {
    const el = this.el = document.createElement('div'); el.className = 'chat-b';
    this.dot = document.createElement('span'); this.dot.className = 'who';
    this.txt = document.createElement('span');
    this.tail = document.createElement('div'); this.tail.className = 'tail';
    el.append(this.dot, this.txt, this.tail); layer.appendChild(el);
    this.on = false; this.ag = null;
    this._tr = ''; this._op = -1; this._tx = -1;
  }
  show(ag, text, dur, bike) {
    this.ag = ag; this.t = 0; this.dur = dur; this.on = true; this.vis = 0; this.hud = 1; this.give = 1; this.fresh = true; this.occT = 0; this.occ = false;
    this.txt.textContent = text;
    this.dot.style.background = '#' + ag.col.getHexString();
    this.el.classList.toggle('bike', !!bike);
    this.el.style.visibility = 'visible'; this.el.style.opacity = 0; this._op = 0;
    this.meas = true; // measured at the start of the next frame, with the other DOM reads
  }
  measure() { this.w = this.el.offsetWidth; this.h = this.el.offsetHeight; this.meas = !this.w; } // 0: layer hidden, retry
  hide() {
    this.on = false; this.ag = null;
    this.el.style.visibility = 'hidden'; this.el.style.opacity = 0; this._op = 0;
  }
  // only touch the DOM when something visibly changed
  place(x, y, s, op, tx) {
    const tr = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    if (tr !== this._tr) { this.el.style.transform = tr; this._tr = tr; }
    op = Math.round(op * 100) / 100;
    if (op !== this._op) { this.el.style.opacity = op; this._op = op; }
    tx = Math.round(tx * 2) / 2;
    if (tx !== this._tx) { this.tail.style.transform = `translateX(${tx - 5.5}px) rotate(45deg)`; this._tx = tx; }
  }
}

export class Chatter {
  constructor(game) {
    this.g = game; this.heard = 0; this.onHeard = null; this.enabled = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.layer = document.createElement('div'); this.layer.id = 'chatter'; this.layer.className = 'off';
    document.body.appendChild(this.layer);
    this.pool = Array.from({ length: MAX }, () => new Bubble(this.layer));
    this.bags = new Map();
    // debug: ?chatter (a line every ~3 s) or ?chatter=N (every N seconds)
    const dbg = params.has('chatter') ? +params.get('chatter') || 3 : 0;
    this.interval = dbg ? [dbg, dbg * 1.3] : [6, 14];
    this.timer = rand(3, 6); this.bikeT = rand(8, 16); this.bikeCool = 0;
    this.queue = [];        // scheduled replies: { at, ag, text }
    this.clock = 0; this.lastLine = 0; this.layerOn = false;
    this.v = new THREE.Vector3(); this.lay = [];
    this.W = innerWidth; this.H = innerHeight;
    addEventListener('resize', () => { this.W = innerWidth; this.H = innerHeight; this.avoidT = 0; });
    this.avoid = []; this.avoidT = 0; this.wantAvoid = true; this.rafPending = false;
    this.readPhase = () => {
      this.rafPending = false;
      for (const b of this.pool) if (b.on && b.meas) b.measure();
      if (this.wantAvoid) { this.wantAvoid = false; this.readAvoid(); }
    };
    this.spoke = new WeakSet(); // cyclists who already called out
  }

  bag(kind, key) {
    const k = kind + ':' + key; let b = this.bags.get(k);
    if (!b) { const src = (kind === 'L' ? LINES : TALKS)[key]; if (!src || !src.length) return null; this.bags.set(k, b = new Bag(src)); }
    return b;
  }

  // ------------------------------------------------------------------ per frame
  update(dt) {
    const g = this.g, active = g.state === 'play' && this.enabled && !g.indoors;   // no street talk through the walls
    if (active !== this.layerOn) { this.layerOn = active; this.layer.classList.toggle('off', !active); }
    if (!active) return;
    const T = g.activities && g.activities.traffic; if (!T) return;
    this.clock += dt;
    const cam = g.camera; cam.updateMatrixWorld(); // this frame's camera, not last frame's

    // DOM reads (new bubbles' sizes; twice a second the HUD panels to keep clear of) happen in a rAF callback queued
    // now, which runs at the start of the next frame before the game loop: layout is clean then, so reads cost nothing.
    if ((this.avoidT -= dt) <= 0) { this.avoidT = 0.5; this.wantAvoid = true; }

    // scheduled replies in an exchange
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i]; if (this.clock < q.at) continue;
      this.queue.splice(i, 1);
      if (this.inRange(q.ag, 18)) this.say(q.ag, q.text, false, true);
    }
    const busyUI = g.hud && (g.hud.full || g.hud.modalOpen); // full map or a dialog covers the street: start nothing new
    if (!this.queue.length && !busyUI) {
      if ((this.timer -= dt) <= 0) {
        // the gap starts after an exchange's last line, since the timer waits for the queue
        this.timer = this.trySpeak(T) ? rand(...this.interval) : rand(0.6, 1.2); // nobody in earshot: look again soon
      }
    }
    this.bikeCool -= dt;
    if ((this.bikeT -= dt) <= 0) { this.bikeT = 0.4; if (this.bikeCool <= 0 && !busyUI && this.tryBike(T)) this.bikeCool = rand(18, 35); }

    let meas = false; const lay = this.lay; lay.length = 0;
    for (const b of this.pool) if (b.on) { if (b.meas) meas = true; else { const l = this.layout(b, dt); if (l) lay.push(l); } }
    if (lay.length === 2) this.separate(lay[0], lay[1], dt);
    else for (const l of lay) l.b.give += (1 - l.b.give) * Math.min(1, dt * 10);
    for (const l of lay) l.b.place(l.left, l.top, l.sc, l.op * l.b.give, clamp((l.sx - l.left) / l.sc, 13, l.b.w - 13));
    if (!this.rafPending && (meas || this.wantAvoid)) { this.rafPending = true; requestAnimationFrame(this.readPhase); }
  }

  // Two bubbles side by side: slide them apart (each tail still on its own bubble); if their speakers are too close
  // on screen for that, the older bubble fades out early.
  separate(p, q, dt) {
    if (p.sx > q.sx) [p, q] = [q, p];
    let clash = p.top < q.top + q.bh && q.top < p.top + p.bh && p.left + p.bw + 6 > q.left;
    if (clash) {
      const mid = (p.sx + q.sx) / 2;
      p.left = Math.max(p.lo, p.sx - (p.b.w - 13) * p.sc, Math.min(p.left, mid - 4 - p.bw));
      q.left = Math.min(q.hi - q.bw, q.sx - 13 * q.sc, Math.max(q.left, mid + 4));
      clash = p.left + p.bw + 2 > q.left;
    }
    const old = p.b.t > q.b.t ? p.b : q.b, young = old === p.b ? q.b : p.b;
    old.give += ((clash ? 0 : 1) - old.give) * Math.min(1, dt * 10);
    young.give += (1 - young.give) * Math.min(1, dt * 10);
  }

  readAvoid() {
    const out = this.avoid; out.length = 0;
    const hud = this.g.hud && this.g.hud.root; if (!hud) return;
    const add = (el) => { if (!el) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push(r); };
    add(hud.querySelector('#mini'));
    const bn = hud.querySelector('#banner'); if (bn && +bn.style.opacity > 0) add(bn.querySelector('.bt'));
    add(hud.querySelector('#menubtn'));
    const p = hud.querySelector('#prompt.on'); if (p) add(p);
    const s = hud.querySelector('#status'); if (s && s.textContent) add(s);
    hud.querySelectorAll('#compass, #toasts .toast, #journal').forEach(add);
    add(document.getElementById('chimes'));
    const tb = document.getElementById('tbtns'); if (tb && tb.offsetParent !== null) add(tb);
  }

  inRange(a, r) {
    const P = this.g.player.pos; const dx = a.x - P.x, dz = a.z - P.z; return dx * dx + dz * dz < r * r;
  }
  busy(a) {
    for (const b of this.pool) if (b.on && b.ag === a) return true;
    for (const q of this.queue) if (q.ag === a) return true;
    return false;
  }
  // camera-space depth and NDC of a head; null when behind the camera
  screen(x, y, z) {
    const cam = this.g.camera, v = this.v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    const depth = -v.z; if (depth < 0.4) return null;
    v.applyMatrix4(cam.projectionMatrix);
    return { nx: v.x, ny: v.y, depth };
  }
  // is a building between the camera and this point? (sampled along the segment against the footprint grid)
  // (or the player's own avatar, so a hidden speaker never looks like the player talking)
  occluded(x, y, z) {
    const C = this.g.camera.position, col = this.g.collision, P = this.g.player.pos;
    const dx = x - C.x, dy = y - C.y, dz = z - C.z, L = Math.hypot(dx, dz);
    const px = P.x - C.x, pz = P.z - C.z, u = clamp((px * dx + pz * dz) / (L * L || 1), 0, 1);
    if (u < 0.97) {
      const ox = dx * u - px, oz = dz * u - pz, hy = C.y + dy * u - P.y;
      if (ox * ox + oz * oz < 0.42 * 0.42 && hy > -0.1 && hy < 2.1) return true;
    }
    for (let t = 0.8; t < L - 0.6; t += 1.2) { const k = t / L; if (col.inside(C.x + dx * k, C.z + dz * k, C.y + dy * k)) return true; }
    return false;
  }
  visibleAt(a, edge = 0.82) {
    const s = this.screen(a.x, HEAD, a.z);
    if (!s || s.depth < 1.5 || Math.abs(s.nx) > edge || s.ny < -0.7 || s.ny > 0.86) return null;
    if (this.occluded(a.x, HEAD, a.z)) return null;
    return s;
  }

  // ------------------------------------------------------------------ choosing what is said
  contexts(sp) {
    const g = this.g, out = [];
    const add = (k, w) => { if (w > 0 && LINES[k]) out.push([k, w]); };
    add('general', 2.2);
    add('phone', 0.45);
    const place = g.hud && g.hud.curPlace;
    let quad = false;
    if (place && place.name) for (const [re, keys] of PLACES) if (re.test(place.name)) {
      keys.forEach((k, i) => add(k, i === 0 ? 3.2 : 1.8)); quad = keys.includes('quad'); break;
    }
    add('squirrel', quad ? 1.3 : 0.45);
    const A = g.activities;
    if (A && A.pp) add('pp', 6);
    const pin = A && A.squirrels && A.squirrels.pinto;
    if (pin && pin.active && Math.hypot(pin.x - sp.x, pin.z - sp.z) < 25) add('pinto', 9);
    const W = g.weather && g.weather.cur;
    if (W) {
      if (W.storm > 0.4) add('storm', 2.2);
      if (W.rain > 0.25) add('rain', 2.6);
      if (W.snow > 0.25 || W.ground > 0.5) add('snow', 2.6);
      if (W.wind > 0.55 || W.snow > 0.25) add('wind', 1.4);
      if (W.fog > 8) add('fog', 1.6);
    }
    const env = g.env, h = env ? env.hour : 12, el = env && env.state ? env.state.el : 30;
    if (env && env.real && (env.doy > 330 || env.doy < 60)) add('wind', 1);
    const night = el < -4 || h >= 22 || h < 4.5;
    if (night) add('night', 2.2);
    else if (h >= 5 && h < 10.5) add('morning', 1.7);
    else if (h >= 11 && h < 13.75) add('lunch', 1);
    else if (h >= 16.5 && h < 21) add('evening', 1.3);
    return out;
  }
  pickKey(ctx) {
    let sum = 0; for (const [, w] of ctx) sum += w;
    let r = Math.random() * sum;
    for (const [k, w] of ctx) if ((r -= w) <= 0) return k;
    return ctx[ctx.length - 1][0];
  }

  // Look for someone in earshot and have them say something (false: nobody, keep looking).
  trySpeak(T) {
    if (this.active() >= MAX) return false;
    const P = this.g.player.pos, peds = T.kinds.ped.agents;
    const R = this.clock - this.lastLine > 25 ? RANGE + 3 : RANGE; // a quiet stretch: listen a little further
    let sp = null, best = 1e9;
    for (const a of peds) {
      const dx = a.x - P.x, dz = a.z - P.z, d2 = dx * dx + dz * dz;
      if (d2 > R * R || this.busy(a)) continue;
      const s = this.visibleAt(a); if (!s) continue;
      const score = Math.sqrt(d2) + Math.abs(s.nx) * 4 + Math.random() * 2.5;
      if (score < best) { best = score; sp = a; }
    }
    if (!sp) return false;
    // a partner walking near them turns it into a short exchange (or a hello, if they are passing each other)
    let mate = null, md = 1e9;
    for (const a of peds) {
      if (a === sp || this.busy(a)) continue;
      const d = Math.hypot(a.x - sp.x, a.z - sp.z);
      if (d < 5 && d < md && this.inRange(a, RANGE + 4) && this.visibleAt(a, 0.95)) { md = d; mate = a; }
    }
    const ctx = this.contexts(sp), key = this.pickKey(ctx);
    if (mate && Math.random() < 0.7) {
      const same = Math.sin(sp.yaw) * Math.sin(mate.yaw) + Math.cos(sp.yaw) * Math.cos(mate.yaw);
      const tb = this.bag('T', same < -0.3 ? 'greet' : TALKS[key] ? key : 'general');
      if (tb) {
        const talk = tb.next();
        let at = this.clock;
        talk.forEach((text, i) => {
          if (i === 0) { this.say(sp, text); return; }
          at += rand(2.1, 2.9) + Math.min(1.2, talk[i - 1].length * 0.012);
          this.queue.push({ at, ag: i % 2 ? mate : sp, text });
        });
        return true;
      }
    }
    const lb = this.bag('L', key);
    return this.say(sp, lb.next());
  }

  // A cyclist closing in on the player (and in view) calls out as they pass.
  tryBike(T) {
    if (this.active() >= MAX) return false;
    const P = this.g.player.pos;
    for (const a of T.kinds.bike.agents) {
      if (this.spoke.has(a) || this.busy(a)) continue;
      const dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz);
      if (d > 11 || d < 2) continue;
      const toward = (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / d; // 1 = riding straight at the player
      if (toward < 0.55 || a.stop > 0) continue;
      if (!this.visibleAt(a, 0.9)) continue;
      this.spoke.add(a);
      if (Math.random() < 0.55) { this.say(a, this.bag('L', 'bike').next(), true); return true; }
    }
    return false;
  }

  active() { let n = 0; for (const b of this.pool) if (b.on) n++; return n; }

  say(ag, text, bike = false, reply = false) {
    // a speaker replaces their own bubble; a reply may retire the oldest bubble to stay within MAX
    let b = this.pool.find(x => x.on && x.ag === ag);
    if (!b && this.active() >= MAX) {
      if (!reply) return false;
      b = this.pool.filter(x => x.on).sort((p, q) => q.t - p.t)[0];
    }
    if (!b) b = this.pool.find(x => !x.on);
    if (!b) return false;
    const dur = bike ? 2.6 : clamp(2.6 + text.length * 0.045, 3.5, 5.2);
    b.show(ag, text, dur, bike);
    b.hgt = HEAD;
    this.heard++; this.lastLine = this.clock;
    if (this.onHeard) { try { this.onHeard(text, this.heard); } catch (e) { console.warn(e); } }
    return true;
  }

  // ------------------------------------------------------------------ bubble placement
  // Where a bubble goes this frame (null when it is off screen or finished).
  layout(b, dt) {
    b.t += dt;
    if (b.t >= b.dur || !b.ag) { b.hide(); return null; }
    const a = b.ag, P = this.g.player.pos, W = this.W, H = this.H;
    const dist = Math.hypot(a.x - P.x, a.z - P.z);
    if (dist > 30) { b.hide(); return null; } // recycled or long gone
    if ((b.occT -= dt) <= 0) { b.occT = 0.2; b.occ = this.occluded(a.x, b.hgt, a.z); }
    const s = this.screen(a.x, b.hgt, a.z);
    let sx = 0, sy = 0, on = false;
    if (s) { sx = (s.nx * 0.5 + 0.5) * W; sy = (0.5 - s.ny * 0.5) * H; on = sx > -30 && sx < W + 30 && sy > -10 && sy < H + 40; }
    b.vis += ((on && !b.occ ? 1 : 0) - b.vis) * Math.min(1, dt * 9);
    if (!on) { if (b._op !== 0) b.place(-999, -999, 1, 0, 0); return null; }

    // envelope: soft pop in, fade out, fade with distance
    const fin = Math.min(1, b.t / 0.3), fout = Math.min(1, (b.dur - b.t) / 0.45);
    const ease = 1 - (1 - fin) * (1 - fin);
    const far = clamp((19 - dist) / 7, 0, 1) * clamp((s.depth - 1.8) / 1.4, 0, 1); // and fade as they brush past the camera
    const sc = clamp(1.06 - s.depth * 0.011, 0.84, 1) * (0.9 + 0.1 * ease);
    const bw = b.w * sc, bh = (b.h + TAIL) * sc;
    const tipY = sy - (1 - ease) * 6;
    const top = tipY - bh, bottom = tipY;

    // keep out of the HUD: slide sideways off a panel; if the head itself is under one, fade out
    let lo = 8, hi = W - 8, hudT = 1;
    for (const r of this.avoid) {
      if (bottom < r.top - 4 || top > r.bottom + 4) continue;
      if (sx < r.left - 6) hi = Math.min(hi, r.left - 6);
      else if (sx > r.right + 6) lo = Math.max(lo, r.right + 6);
      else hudT = 0;
    }
    if (hi - lo < bw) hudT = 0;
    b.hud = b.fresh ? hudT : b.hud + (hudT - b.hud) * Math.min(1, dt * 8); b.fresh = false;
    // the body stays on screen; the tail slides along it to point at the head
    const left = hi - lo >= bw ? clamp(sx - bw / 2, lo, hi - bw) : clamp(sx - bw / 2, 6, Math.max(6, W - 6 - bw));
    const op = 0.95 * Math.min(fin, fout) * b.vis * far * b.hud;
    return { b, sx, left, lo, hi, top: Math.max(4, top), sc, bw, bh, op };
  }

  // debug: make the nearest visible student say something now
  sayNow(text) {
    const T = this.g.activities && this.g.activities.traffic; if (!T) return false;
    if (!text) return this.trySpeak(T);
    let sp = null, bd = 1e9; const P = this.g.player.pos;
    for (const a of T.kinds.ped.agents) { const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < 25 && d < bd && this.screen(a.x, HEAD, a.z)) { bd = d; sp = a; } }
    return sp ? this.say(sp, text) : false;
  }
}

export const CHATTER_LINES = LINES; // for tests and tooling
export const CHATTER_TALKS = TALKS;
