// Every storefront in town opens: an interior generated from the shop's trade, name and frontage (seeded, so a shop is
// the same every visit). Trades (street data): 0 cafe 1 restaurant 2 fast food 3 bar 4 retail 5 grocery/pharmacy
// 6 service 7 venue. Names refine it into about sixty kinds (hot pot, boba, laundromat, leasing office, dentist...),
// each kind picks one of nine room templates, and each template has three layouts chosen by the seed.
// Things to do (ordering, tip jars, arcade, darts, claw, jukebox...) are in shop-fun.js.
// Local frame as in kit.js: the door is at x = 0 on the street wall (z = 0), the shop runs back along +z.
import * as THREE from 'three';
import { signature, ready } from './signature.js';
import * as F from './shop-fun.js';
export { ready };   // (index.js waits for the signature packs before building a shop)

const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }

// the first version of the classifier (plain substrings). Only the signature places still use it, so their seeded
// details (which depend on how many random numbers the shell draws) stay exactly as they were.
function flavour0(cat, name) {
  const n = name.toLowerCase(), has = (...k) => k.some(w => n.includes(w));
  if (has('tattoo', 'ink')) return 'tattoo';
  if (has('hair', 'salon', 'barber', 'nail', 'beauty', 'spa', 'brow', 'lash')) return 'salon';
  if (has('bank', 'credit union', 'chase', 'busey', 'pnc')) return 'bank';
  if (has('urgent care', 'clinic', 'dental', 'optometr', 'eye', 'health')) return 'clinic';
  if (has('mobile', 'phone', 'computer', 'repair', 'tech', 'apple', 'electronic')) return 'tech';
  if (has('book')) return 'books';
  if (has('bike', 'cycle')) return 'bikes';
  if (has('pizza', 'za\'s', 'papa', 'domino')) return 'pizza';
  if (has('sushi', 'ramen', 'poke', 'japanese', 'ichiban', 'izakaya')) return 'sushi';
  if (has('boba', 'tea', 'matcha', 'bubble', 'teamoji', 'moge', 'kung fu')) return 'boba';
  if (has('cookie', 'bakery', 'donut', 'dunkin', 'insomnia', 'crepe', 'dessert', 'cream', 'yogurt', 'cocomero')) return 'sweets';
  if (has('coffee', 'cafe', 'café', 'espresso', 'brew', 'starbucks', 'latte', 'roast')) return 'coffee';
  if (has('malatang', 'noodle', 'wonton', 'dim sum', 'pho', 'thai', 'china', 'chinese', 'hot pot', 'korean', 'bbq', 'cuisine', 'kitchen', 'yunnan')) return 'asian';
  if (has('taco', 'burrito', 'chipotle', 'mexican', 'cantina')) return 'mexican';
  if (has('pub', 'bar', 'tavern', 'brew', 'grille', 'saloon', 'inn', 'kam', 'murphy')) return cat === 3 ? 'bar' : null;
  if (has('pharmacy', 'cvs', 'walgreens')) return 'pharmacy';
  if (has('market', 'grocery', 'mart', 'foods', 'h mart', 'county market')) return 'grocery';
  if (has('cloth', 'apparel', 'boutique', 'outfit', 'illini', 'gear', 'shop', 'store')) return cat === 4 ? 'apparel' : null;
  return null;
}

// what kind of place this is, from the trade and the name: whole words only ("ink" is not in "Brinkmeyer", "pho" is
// not in "Photography", "mart" is not in "Martin"), the most specific trades first. null: the trade's default.
function flavour(cat, name) {
  const n = ' ' + name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'") + ' ';
  const has = (re) => re.test(n);
  const food = cat <= 3, shopc = cat === 4 || cat === 5, svc = cat === 6, ven = cat === 7;
  if (has(/\b(tattoos?|piercing)\b/)) return 'tattoo';
  if (has(/\b(pharmacy|cvs|walgreens)\b/)) return 'pharmacy';
  if ((cat === 3 || svc) && has(/\b(brewery|brewpub|brewing|taproom|tap house|kombucha)\b/)) return 'brewery';
  if (!food) {
    if (has(/\b(auto|automotive|tires?|lube|oil change|brake|midas|car-x|dyno-tune|autoglass|u-haul|garages|engine)\b/)) return 'auto';
    if (has(/\b(dental|dentists?|dentistry|dds|dmd|smiles|orthodont\w*)\b/)) return 'dentist';
    if (has(/\b(veterinar\w*|animal hospital|pet|pets|cruelty to animals)\b/)) return 'vet';
    if (has(/\bnails?\b/)) return 'nails';
    if (has(/\b(hair|haircut\w*|salon|barbers?|barbershop|beauty|brow|lash|great clips|cost cutters|clutch cuts|sister curls|jazzie looks|groom culture|esthetique|aesthetics|wig)\b/)) return 'salon';
    if (has(/\b(spa|massage|tan|bodywork)\b/)) return 'spa';
    if (has(/\b(urgent care|clinic|health|healthcare|pediatrics|dermatology|orthopedics|neuroscience|physical therapy|convenient care|infusion|cancer|oncology|planned parenthood|medicine|miracle-ear|counseling|recovery|hospital|optometr\w*|eye ?care|vision)\b/)) return 'clinic';
    if (has(/\b(law|legal|attorneys?|public defender|p\.c|pc|pllc|webber thies|meyer capel|martinkus|thomas & ellars|frederick & hagle|kanoski|tummelson|immigration)\b/)) return 'law';
    if (has(/\b(bank\w*|credit union|chase|busey|pnc|first federal|first mid)\b/)) return 'bank';
    if (has(/\b(insurance|state farm|allstate|farmers|country financial|agency)\b/)) return 'insurance';
    if (has(/\b(financial|edward jones|morgan stanley|advisors|h&r block|jackson hewitt|cpa|accounting|tax|lending|loan|retirement|ventures)\b/)) return 'finance';
    if (has(/\b(leasing|realty|real estate|property management|properties|apartments|re\/max|housing|development group|roland|university group|weiner companies|royse)\b/)) return 'leasing';
    if (has(/\b(cleaners|laundromat|laundry|coin wash)\b/)) return 'laundry';
    if (has(/print|photograph|\b(copy systems|signarama|graphics|campus ink)\b/)) return 'print';
    if (has(/\b(travel|taxi|mtd)\b/)) return 'travel';
    if (has(/\b(alterations?|tailor\w*|embroidery|drapery|uniforms|shoe repair|heel to toe)\b/)) return 'tailor';
    if (has(/\bpost office\b/)) return 'postal';
    if (has(/\bfuneral\b/)) return 'funeral';
    if (svc && has(/\b(cuisine|catering|chefs)\b/)) return 'restaurant';
  }
  if (has(/\b(fitness|pilates|yoga|crossfit|boxing|ymca|boulders|gym|orangetheory|aquatic|training center|basketball complex|football facility|golf facility|tennis|defy gravity)\b/) && !has(/bike|\bcycle/)) return 'gym';
  if (ven) {
    if (has(/\b(hotel|ihotel|inn|suites|motel|hyatt|b&b|bed & breakfast)\b/)) return 'hotel';
    if (has(/\blibrary\b/)) return 'library';
    if (has(/\b(arcade|escapes?|cyber|gaming)\b/)) return 'arcade';
    if (has(/\b(church|chapel|cathedral|temple|mosque|synagogue|parish|ministr\w*|worship)\b/)) return 'church';
    if (has(/\b(art|arts|studio|gallery|japan house|museum)\b/)) return 'gallery';
    return null;
  }
  if (svc && has(/\b(church|chapel|fellowship|intervarsity|ministr\w*)\b/)) return 'church';
  if (!food && has(/\b(tutor\w*|learning|scholars|college|education|graduate|tech ed)\b/)) return 'tutor';
  if (food) {
    if (cat === 3) return 'bar';
    if (has(/\b(pizza|pizzeria|za's|papa|domino'?s|little caesars|by the slice|d\.p\. dough|rosati'?s)\b/)) return 'pizza';
    if (has(/\b(hot ?pot|malatang|shabu)\b/)) return 'hotpot';
    if (has(/\b(sushi|ramen|poke\w*|japanese|ichiban|izakaya|sakura|yatai|kajiken|ittonken|ishi|sakayana)\b/)) return 'sushi';
    if (has(/kung fu bbq|yeah! bbq|royal bbq/)) return 'asian';
    if (has(/\b(bbq|barbecue|smoke & ale|hog|sooie|porketta|ribeye|chophouse|steakhouse|shack)\b/)) return 'bbq';
    if (has(/\b(chicken|wings?|wingstop|kfc|cane's)\b/)) return 'chicken';
    if (has(/\b(burgers?|mcdonald's|wendy's|culver's|steak 'n shake|arby's|dq)\b/)) return 'burger';
    if (has(/\b(tacos?|burritos?|chipotle|mexican|cantina|qdoba|southwest|cactus|el paraiso|mixteca|nopales|maize|fiesta|encanto)\b/)) return 'mexican';
    if (has(/\b(indian(?! acres)|tandoori|himalayan|kohinoor|naya|curry|masala)\b/)) return 'indian';
    if (has(/\b(halal|shawarma|gyros?|jerusalem|dubai|mezza|kebab|falafel|mediterranean)\b/)) return 'mideast';
    if (has(/\b(italian|ristorante|napoli's|manzella's|milano|pasta|biaggi's)\b/)) return 'italian';
    if (has(/\b(noodles?|wonton|dim sum|pho|thai|china|chinese|korean?|szechuan|sichuan|yunnan|peking|kimbap|jipbap|masijta|wok|chopstix|panda|asian|siam|sticky rice|golden harbor|ko-fusion|rainbow garden|kaja|yogi|lao|xinh|spoon house|aroma garden|chili bistro|dd fish|sumo)\b/)) return 'asian';
    if (has(/\b(boba|bubble tea|tea|tee|matcha|teamoji|latea|smoothie)\b/)) return 'boba';
    if (has(/\b(ice cream|creamery|yogurt|scoop|custard|baskin-robbins|gelato|froyo|cocomero)\b/)) return 'icecream';
    if (has(/\b(cookies?|bakery|bake\w*|donuts?|dunkin'?|insomnia|crepes?|dessert|patisserie|oven|tart|pekara|fannie may)\b/)) return 'sweets';
    if (has(/\b(subway|jimmy john's|potbelly|silvermine|sandwich\w*|bagels|subs)\b/)) return 'subs';
    if (cat >= 1 && has(/\b(ethiopian|zambian|african|cuisine|bistro|grille?|tavern|lounge|restaurant)\b/)) return null;
    if (cat >= 1 && has(/\b(diner|le peep|perkins|pancake\w*|waffle\w*|cafe|cracked|bread company|eatery)\b/)) return 'breakfast';
    if (has(/\b(coffee\w*|cafe|caffe|caffeine|espresso|brew|brewlab|roastery|latte)\b/)) return 'coffee';
    return null;
  }
  if (has(/\bbook/)) return 'books';
  if (has(/bike|\b(cycle|bicycle)\b/)) return 'bikes';
  if (has(/\b(mobile|wireless|at&t|verizon|computers?|electronics?|t-mobile|radio|tv service|digiso)\b/)) return 'tech';
  if (shopc || svc) {
    if (has(/\b(liquors?|spirits|wine|enoteca)\b/)) return 'liquor';
    if (has(/\b(smoke|vapes?|tobacco|pipe shop|hookah)\b/)) return 'smoke';
    if (has(/\b(games?|comics?|collectibles)\b/)) return 'games';
    if (has(/\b(records?|vinyl|music|guitars?|upper bout|acoustics|organ|exile on main street|polyvinyl|cd)\b/)) return 'music';
    if (has(/\b(jewel\w*|gems|coins|gold|pawn)\b/)) return 'jewelry';
    if (has(/\b(flowers?|florist|fleurish|planted|plant|roots)\b/)) return 'florist';
    if (has(/\b(furniture|mattress|rug|interiors?|window|flooring)\b/)) return 'furniture';
    if (has(/\b(hardware|do it best|supply|paints?|sherwin-williams|tool|electric|vacuum|salvage|locksmiths?|glass)\b/)) return 'hardware';
  }
  if (cat === 5) return 'grocery';
  if (cat === 4 && has(/\b(cloth\w*|apparel|boutique|outfit\w*|threads|gameday|fanstore|spirit|hat|knit|yarns?|consignment|twice is nice|illini|shop|store)\b/)) return 'apparel';
  return null;
}
const KIND = ['cafe', 'restaurant', 'fastfood', 'bar', 'retail', 'grocery', 'service', 'venue'];
// which room template each kind gets
const FAM = { coffee: 'cafe', cafe: 'cafe', boba: 'cafe', sweets: 'cafe', icecream: 'cafe',
  pizza: 'quick', mexican: 'quick', fastfood: 'quick', chicken: 'quick', burger: 'quick', subs: 'quick',
  asian: 'diner', sushi: 'diner', hotpot: 'diner', indian: 'diner', mideast: 'diner', bbq: 'diner', italian: 'diner', breakfast: 'diner', restaurant: 'diner',
  bar: 'bar', brewery: 'bar',
  retail: 'store', apparel: 'store', books: 'store', bikes: 'store', tech: 'store', smoke: 'store', games: 'store', music: 'store', hardware: 'store', florist: 'store', furniture: 'store', jewelry: 'store',
  grocery: 'grocer', pharmacy: 'grocer', liquor: 'grocer',
  salon: 'salon', nails: 'salon', tattoo: 'salon', spa: 'salon',
  bank: 'service', clinic: 'service', dentist: 'service', vet: 'service', law: 'service', insurance: 'service', finance: 'service', leasing: 'service', laundry: 'service', print: 'service', travel: 'service', tailor: 'service', tutor: 'service', postal: 'service', auto: 'service', funeral: 'service', service: 'service',
  venue: 'venue', hotel: 'venue', gym: 'venue', library: 'venue', arcade: 'venue', gallery: 'venue', church: 'venue' };

const MENUS = {
  coffee: [['Drip coffee', '2.45'], ['Latte', '4.65'], ['Cappuccino', '4.25'], ['Cold brew', '4.10'], ['Chai latte', '4.75'], ['Mocha', '4.95'], ['Croissant', '3.25'], ['Bagel', '2.95']],
  boba: [['Classic milk tea', '5.25'], ['Brown sugar boba', '6.25'], ['Taro milk tea', '5.75'], ['Mango green tea', '5.50'], ['Matcha latte', '5.95'], ['Lychee jelly', '5.50'], ['Thai tea', '5.50'], ['Add pearls', '0.75']],
  sweets: [['Chocolate chunk', '2.25'], ['Snickerdoodle', '2.25'], ['Sugar cookie', '2.25'], ['Six-pack', '12.50'], ['Cookie cake', '24.00'], ['Milk', '2.00']],
  icecream: [['Single scoop', '4.25'], ['Double scoop', '6.25'], ['Waffle cone', '5.25'], ['Hot fudge sundae', '7.50'], ['Custard concrete', '6.75'], ['Milkshake', '6.50'], ['Pint to go', '8.50']],
  pizza: [['Cheese slice', '3.75'], ['Pepperoni slice', '4.25'], ['Veggie slice', '4.25'], ['Garlic knots', '4.50'], ['Whole pie', '18.00'], ['Fountain drink', '2.25']],
  sushi: [['California roll', '7.50'], ['Spicy tuna roll', '8.50'], ['Salmon nigiri', '6.00'], ['Tonkotsu ramen', '13.50'], ['Poke bowl', '13.95'], ['Miso soup', '3.00'], ['Edamame', '4.50'], ['Gyoza', '6.50']],
  asian: [['Beef noodle soup', '13.50'], ['Wonton soup', '9.95'], ['Fried rice', '11.50'], ['Dumplings (12)', '10.95'], ['Mapo tofu', '12.50'], ['Pad thai', '13.25'], ['Bibimbap', '13.50'], ['Bubble tea', '5.50']],
  hotpot: [['Malatang (by weight)', '12.99'], ['Spicy broth pot', '15.50'], ['Tomato broth pot', '15.50'], ['Lamb slices', '7.50'], ['Fish balls', '5.50'], ['Glass noodles', '3.50'], ['Sesame dip', '1.50'], ['Plum juice', '3.50']],
  indian: [['Butter chicken', '14.50'], ['Chana masala', '12.50'], ['Lamb biryani', '16.00'], ['Garlic naan', '3.50'], ['Samosas (2)', '5.50'], ['Mango lassi', '4.50'], ['Lunch buffet', '13.99'], ['Masala chai', '3.00']],
  mideast: [['Chicken shawarma', '10.99'], ['Gyro plate', '12.50'], ['Falafel wrap', '9.50'], ['Chicken over rice', '10.99'], ['Hummus & pita', '6.50'], ['Baklava', '3.50'], ['Mint lemonade', '3.75']],
  bbq: [['Brisket plate', '17.50'], ['Pulled pork sandwich', '11.50'], ['Half rack of ribs', '18.00'], ['Burnt ends', '13.00'], ['Mac & cheese', '4.50'], ['Cornbread', '2.50'], ['Sweet tea', '3.00']],
  italian: [['Spaghetti & meatballs', '15.50'], ['Chicken parm', '17.00'], ['Lasagna', '16.50'], ['Caesar salad', '9.00'], ['Garlic bread', '5.50'], ['Tiramisu', '7.50'], ['Italian soda', '3.75']],
  breakfast: [['Pancake stack', '9.50'], ['Two eggs any style', '8.50'], ['Biscuits & gravy', '9.00'], ['Breakfast skillet', '12.50'], ['French toast', '10.00'], ['Hash browns', '3.50'], ['Bottomless coffee', '3.00']],
  mexican: [['Burrito', '10.75'], ['Burrito bowl', '10.75'], ['Tacos (3)', '9.95'], ['Quesadilla', '9.50'], ['Chips & guac', '5.25'], ['Horchata', '3.50']],
  chicken: [['Tenders box', '10.49'], ['Hot chicken sandwich', '9.99'], ['Wings (8)', '11.99'], ['Crinkle fries', '3.49'], ['Texas toast', '1.49'], ['Slaw', '1.99'], ['Lemonade', '2.99']],
  burger: [['Cheeseburger', '6.49'], ['Double combo', '10.99'], ['Butter burger', '7.29'], ['Cheese curds', '5.49'], ['Fries', '3.29'], ['Chocolate shake', '4.59'], ['Root beer float', '4.29']],
  subs: [['Italian sub', '9.25'], ['Turkey club', '9.50'], ['Veggie sub', '8.25'], ['Meatball sub', '9.75'], ['Chips', '1.75'], ['Pickle', '1.50'], ['Cookie', '1.25'], ['Fountain drink', '2.25']],
  fastfood: [['Combo #1', '9.99'], ['Combo #2', '10.49'], ['Chicken sandwich', '6.79'], ['Fries', '3.29'], ['Nuggets (10)', '6.49'], ['Shake', '4.59'], ['Fountain drink', '2.29'], ['Late-night deal', '5.00']],
  restaurant: [['Soup of the day', '6.50'], ['House salad', '9.00'], ['Burger & fries', '14.50'], ['Chicken plate', '16.00'], ['Pasta', '15.50'], ['Steak', '24.00'], ['Dessert', '7.00'], ['Iced tea', '3.00']],
  bar: [['Draft beer', '5.00'], ['Pitcher', '14.00'], ['House cocktail', '9.00'], ['Wings', '12.00'], ['Fries', '6.00'], ['Soda', '2.50'], ['Trivia Tue', ''], ['Must be 21+', '']],
  brewery: [['House lager', '6.00'], ['Corn Belt IPA', '7.00'], ['Flight of four', '10.00'], ['House root beer', '4.00'], ['Giant pretzel', '9.00'], ['Cheese curds', '8.00'], ['Growler fill', '16.00']],
};
// what the PLAYER can order at a bar (no ID, so it is root beer)
const BAR_ORDER = [['Root beer', 1], ['Basket of fries', 2], ['Wings', 4], ['Pretzel bites', 3], ['Mocktail', 2], ['Soda', 1]];
// what the register sells, by kind of shop: [name, acorns]
const GOODS = {
  apparel: [['Block I tee', 5], ['Orange beanie', 3], ['Foam finger', 2], ['Illini socks', 2]], retail: [['Mystery gift', 3], ['Greeting card', 1], ['Scented candle', 2], ['Sticker pack', 1]],
  books: [['Used textbook (highlighted by a stranger)', 5], ['Blue book three-pack', 1], ['Novel for after finals', 3], ['Bookmark', 1]],
  bikes: [['U-lock', 5], ['Bike light', 3], ['Bell', 2], ['Inner tube', 2]], tech: [['Phone case', 3], ['Charger (you lost yours)', 4], ['Screen protector', 2], ['USB-C dongle', 3]],
  smoke: [['Incense sticks', 1], ['Glass ornament', 4], ['Novelty lighter', 2], ['Sticker', 1]], games: [['Booster pack', 2], ['Dice set', 3], ['Comic book', 2], ['Miniature squirrel', 4]],
  music: [['Used vinyl', 3], ['Guitar picks', 1], ['Band tee', 4], ['Mystery cassette', 2]], hardware: [['Duct tape', 2], ['Wall hooks', 2], ['A single screw', 1], ['Paint sample', 1]],
  florist: [['Bouquet', 5], ['Succulent', 3], ['Corsage', 4], ['Seed packet (corn)', 1]], furniture: [['Throw pillow', 3], ['Desk lamp', 4], ['Futon deposit', 6], ['Rug sample', 1]],
  jewelry: [['Tiny acorn charm', 4], ['Watch battery', 2], ['Ring polish', 1], ['Mystery coin', 3]],
  grocery: [['Instant ramen', 1], ['Bananas', 1], ['Frozen pizza', 3], ['Energy drink', 2], ['Oat milk', 2]], pharmacy: [['Cough drops', 1], ['Vitamin C', 2], ['Bandages', 1], ['Lip balm', 1]],
  liquor: [['Sparkling cider', 3], ['Fancy tonic water', 2], ['Bag of ice', 1], ['Corkscrew', 2]],
};
const WIT = {
  cafe: ['They spelled your name "Illini". Close enough.', 'It is 40% ice. It is perfect.', 'Tastes like the first week of the semester: hopeful.', 'You now have enough energy to finish the MP. Probably.', 'You take a photo first. Of course you do.'],
  quick: ['Still hot. So is the bag. Especially the bag.', 'Gone in the time it takes the 22 Illini to not show up.', 'A meal fit for someone with a lab in six minutes.', 'Extra napkins were the right call.', 'Your order number was 217. Naturally.'],
  diner: ['The portion is enormous. Tomorrow\'s lunch is sorted.', 'You take a picture first. Of course you do.', 'Somewhere, your meal plan weeps.', 'The table next to you asks what you ordered. Power move.', 'Worth every acorn.'],
  bar: ['No ID, no problem: this one is alcohol-free. The bartender slides it down the bar and it stops exactly at your hand.', 'Served with a napkin and zero judgment.', 'It arrives in a basket lined with checkered paper, as tradition demands.', 'The regulars raise a glass in your general direction.'],
  store: ['The clerk double-bags it, out of respect.', 'A fine purchase. Your backpack disagrees.', 'You did not need it. You love it.', 'Receipt? It is longer than the item.', 'It goes straight into the bag you will forget on the bus.'],
  grocer: ['Dinner for one, or a snack for two, or neither.', 'Self-checkout approved it on the first scan. A miracle.', 'An unexpected item in the bagging area: your dignity.', 'The essentials. Nutritionists hate this one cart.'],
};
// who works here and what people say (staff name, staff lines, a customer's lines), by kind
const TALK = {
  coffee: ['Barista', ['What can I get started for you?', 'Midterms? Try the cold brew. It has opinions.', 'We close at ten. The people with laptops close at never.'], ['I have been "almost done" with this essay since noon.', 'The outlet by the window is mine. I have a system.']],
  boba: ['Boba barista', ['Less ice, half sugar? Got it.', 'The brown sugar one is the best, honestly.', 'The pearls are fresh. I made them an hour ago.'], ['This is my third one today. Do not tell my wallet.']],
  sweets: ['Baker', ['Fresh out of the oven, they are still warm.', 'We deliver until 3 am. We have seen things.'], ['I came in for one cookie. That was six cookies ago.']],
  icecream: ['Scooper', ['Sample spoons are free. Go wild.', 'Yes, even in January. Especially in January.'], ['Two scoops is a personality.']],
  pizza: ['Pizza maker', ['Slices are up front, whole pies take fifteen.', 'After midnight this line goes out the door.'], ['This slice is bigger than my head. I measured.']],
  mexican: ['Line cook', ['Guac is extra. I know. I am sorry.', 'Mild, medium, or "I have an exam tomorrow"?'], ['A burrito this size should count as a credit hour.']],
  fastfood: ['Cashier', ['Next guest!', 'For here or to go?', 'Want to make it a combo?'], ['I said I would cook this semester. Anyway.']],
  chicken: ['Fry cook', ['The sauce is the whole point. Take two.', 'Hot, extra hot, or "call your mother"?'], ['I would write a thesis on this sauce.']],
  burger: ['Grill cook', ['Order forty-two!', 'Pickles? Everybody has an opinion on pickles.'], ['Fries first. Always fries first.']],
  subs: ['Sandwich maker', ['Toasted? Of course toasted.', 'Fast is the whole brand. Blink and it is done.'], ['Four days running. It is called a routine.']],
  asian: ['Server', ['Spice level one to five? Five is a lifestyle.', 'The dumplings are folded in the back every morning.'], ['Tastes like home. Costs less than a flight.']],
  hotpot: ['Server', ['Pick your broth, then grab what you like from the fridge.', 'It is by weight. No, the bowl does not count.'], ['My bowl is 90% noodles and I regret nothing.']],
  sushi: ['Sushi chef', ['The salmon came in this morning.', 'Ramen takes eight minutes. It is worth eight minutes.'], ['I could eat the spicy tuna roll every day. I do.']],
  indian: ['Server', ['Naan comes with it. More naan comes if you ask nicely.', 'Medium here is not medium elsewhere. You have been warned.'], ['The lunch buffet is the best deal in the county.']],
  mideast: ['Grill cook', ['Extra white sauce? Say no more.', 'Everything on the grill is halal.'], ['I walk past three other places to come here.']],
  bbq: ['Pitmaster', ['The brisket went on at four this morning.', 'Sauce is on the table. Try it without first.'], ['You can smell this place from two blocks away.']],
  italian: ['Host', ['Table for two? Right this way.', 'The red sauce is my grandmother\'s recipe. She is watching.'], ['Parents\' weekend reservations fill up in August.']],
  breakfast: ['Server', ['Coffee? I will keep it coming.', 'The pancakes are the size of the plate. We checked.'], ['Breakfast at 2 pm is still breakfast.']],
  restaurant: ['Host', ['Table for one? Right this way.', 'The specials are on the board.'], ['We come here every time my parents visit.']],
  bar: ['Bartender', ['ID, please. No ID? Root beer it is.', 'Trivia starts at nine. You in?', 'Darts are on the wall, and the jukebox takes requests.'], ['We came in for one game of darts. That was at seven.']],
  brewery: ['Brewer', ['Everything on tap was made in those tanks.', 'The root beer is brewed here too. No ID needed for that one.'], ['I can taste the... hops? I think that is hops.']],
  apparel: ['Clerk', ['Let me know if you need a size.', 'Everything with the Block I is 20% off.'], ['Do I need a fifth orange hoodie? Yes.']],
  retail: ['Clerk', ['Looking for anything in particular?', 'We just got a new shipment in. It is all over the back room.'], ['I am just browsing. For the third hour.']],
  books: ['Bookseller', ['Looking for anything in particular?', 'Buyback is at the counter. Lower your expectations.'], ['I only came in to smell the books.']],
  bikes: ['Mechanic', ['Flat tire? Bring it in.', 'U-locks are on the wall. Get a good one, trust me.'], ['My bike was stolen, so now I am buying a bike. The circle of campus life.']],
  tech: ['Technician', ['Cracked screen? Twenty minutes.', 'Did you try turning it off and on again? I have to ask.'], ['My laptop died the night before the MP was due. Classic.']],
  smoke: ['Clerk', ['ID at the counter, please.', 'The glass cases are just for looking.'], ['I am only here for the incense. It is for my dorm.']],
  games: ['Game master', ['Friday is tournament night. Bring a deck.', 'Go on, roll the big twenty-sided die. Everybody wants to.'], ['I have been painting this one miniature since sophomore year.']],
  music: ['Record clerk', ['New arrivals are in the crate by the door.', 'Go ahead and try a guitar. Gently.'], ['I do not own a record player. I own forty records.']],
  hardware: ['Hardware clerk', ['Aisle four. It is always aisle four.', 'You will be back for the other size. Everyone is.'], ['I need one screw. They come in packs of fifty.']],
  florist: ['Florist', ['Roses are in the cooler. Corsages need a day.', 'Water it once a week. Less than you think.'], ['It is for my mom. And one for me.']],
  furniture: ['Salesperson', ['Go ahead, sit on it. That is what it is for.', 'Delivery is free. Stairs are extra.'], ['Will a futon fit in a studio? Asking for me.']],
  jewelry: ['Jeweller', ['We can resize that while you wait.', 'Everything in this case is one of a kind.'], ['I am just looking. Looking is free.']],
  grocery: ['Cashier', ['Do you need a bag?', 'Instant noodles are two for three today.'], ['I made a list. I am ignoring the list.']],
  pharmacy: ['Pharmacist', ['Pickup is on the left. Flu shots are walk-in.', 'It will be about fifteen minutes.'], ['The receipt is longer than I am tall.']],
  liquor: ['Clerk', ['ID, please. Every time. Yes, even you.', 'Ice is by the door.'], ['Just sparkling cider for me. Big night in.']],
  salon: ['Stylist', ['Just a trim? They all say just a trim.', 'Who cut this last? Be honest. Was it you?'], ['I said "surprise me". I am now surprised.']],
  nails: ['Nail tech', ['Pick a colour from the wall. Orange is popular. Obviously.', 'Gel or regular?'], ['I typed an entire lab report with these. Worth it.']],
  spa: ['Therapist', ['Shoes off, phone off, worries off.', 'Your shoulders are carrying an entire semester.'], ['I fell asleep in there. Best nap of the term.']],
  tattoo: ['Artist', ['Got a design in mind? Flash is on the wall.', 'Walk-ins after four. Think about it first.'], ['It is a squirrel. It is meaningful to me.']],
  bank: ['Teller', ['How can I help you today?', 'Student accounts are no-fee. The pens are chained for a reason.'], ['I am depositing a birthday check from my grandma.']],
  clinic: ['Reception', ['Please fill out the form and have a seat.', 'Insurance card? The wait is about twenty minutes.'], ['I looked up my symptoms online. Big mistake.']],
  dentist: ['Hygienist', ['Have you been flossing? Be honest.', 'The dentist will be right with you. Pick a toothbrush colour.'], ['I flossed this morning for the first time in a month. They will know.']],
  vet: ['Vet tech', ['Who is a good patient? Oh, you are the human. Hello.', 'Squirrels are not pets. We get asked weekly.'], ['He is not scared. I am scared.']],
  law: ['Paralegal', ['Do you have an appointment?', 'First consultations are free. Advice about your landlord is our bestseller.'], ['It is about my security deposit. It is always about the deposit.']],
  insurance: ['Agent', ['Renters insurance? Smart. Twelve dollars a month.', 'Yes, it covers bike theft. No, not "emotional damage from finals".'], ['A squirrel got into my car. Is that covered?']],
  finance: ['Advisor', ['Have you thought about retirement? You are twenty? Perfect.', 'Step one: stop buying boba daily. I am kidding. Mostly.'], ['I have forty dollars and a dream.']],
  leasing: ['Leasing agent', ['Looking for fall? Most of campus signs in October. Yes, the October before.', 'Every unit has "in-unit laundry nearby".'], ['Four bedrooms, five of us. We will make it work.']],
  laundry: ['Attendant', ['Machines take quarters or the app. The app is down.', 'Do not leave it in the dryer. Someone WILL move it.'], ['I have been watching it spin for twenty minutes. It is kind of nice.']],
  print: ['Print tech', ['Posters by tomorrow? For research symposium week? Bold.', 'Large format is a dollar an inch. Yes, it adds up.'], ['My poster has a typo in the title. I am reprinting.']],
  travel: ['Agent', ['Where to? Spring break is filling up.', 'The cheapest flight home is always at 5 am.'], ['I just want to go somewhere without wind.']],
  tailor: ['Tailor', ['Stand up straight. Straighter. There.', 'Hemming takes two days. Graduation gowns, a week.'], ['My interview suit is from high school. Help.']],
  tutor: ['Tutor', ['Show me where you got stuck. Ah. The first line.', 'Office hours are a free buffet of knowledge.'], ['I understand it when SHE explains it.']],
  postal: ['Postal clerk', ['Anything fragile, liquid or perishable?', 'Stamps? We have the ones with corn on them.'], ['I am mailing a care package to myself. Do not judge.']],
  auto: ['Service writer', ['It will be ready by four. Maybe five.', 'When did you last change the oil? ...Oh.'], ['The noise stops when I turn the radio up. So it is fixed.']],
  funeral: ['Director', ['Welcome. Please, take your time.', 'The guest book is by the door, if you would like to sign.'], ['It was a lovely service.']],
  service: ['Front desk', ['Hi! How can I help?', 'Have a seat, someone will be right with you.'], ['My appointment was at two. It is two-forty.']],
  venue: ['Usher', ['Doors open at seven. The show starts whenever the band finds parking.', 'Seating is general. Choose wisely.'], ['I have seen every show here since freshman year.']],
  hotel: ['Front desk', ['Checking in? Parents\' weekend, I assume.', 'Breakfast is six to ten. The waffle maker is self-serve and dangerous.'], ['We booked this room a year ago for graduation.']],
  gym: ['Trainer', ['Three more. That was one. Three more.', 'Wipe down the equipment. I am watching.'], ['I came once in January. I am back. It is a comeback story.']],
  library: ['Librarian', ['Shh. But welcome.', 'Holds are on the shelf by the desk. Fines are forgiven on Fridays.'], ['It is quiet, it is warm, and there is free Wi-Fi. I live here now.']],
  arcade: ['Attendant', ['Tokens are at the counter. High scores are on the wall.', 'Nobody has beaten the claw machine twice in a row. Nobody.'], ['One more game. I said that an hour ago.']],
  gallery: ['Docent', ['Please do not touch the art. The art has been through enough.', 'This month\'s show is all local artists.'], ['I do not get it, but I like it.']],
  church: ['Volunteer', ['Welcome! There is coffee in the back.', 'Free dinner for students on Thursdays. Everyone is welcome.'], ['I came for the free dinner and stayed for the people.']],
};
const RESTROOM = ['"Occupied!"', 'Someone inside is practising a presentation. It is going badly.', 'The key is on a hubcap behind the counter. You decide you can wait.', 'Locked. From inside, a hand dryer roars for a full minute.', 'A voice: "Just a minute!" It has been said with the confidence of ten minutes.'];
const BACK = {
  cafe: ['Sacks of beans, a mop, and a barista on break staring into the middle distance.', 'Forty boxes of oat milk. The demand is real.', 'A whiteboard reads: "Days since someone ordered a medium: 0".'],
  quick: ['A walk-in freezer hums. Someone has drawn a face on it.', 'Towers of to-go boxes, structurally load-bearing.', 'The fryer oil is being changed. You were never here.'],
  diner: ['A cook is folding dumplings at terrifying speed.', 'The chef tastes the sauce, frowns, adds butter, smiles.', 'Rice. So much rice. A room of rice.'],
  bar: ['Kegs stacked to the ceiling and a broken neon sign that says "OPE".', 'The trivia host is rehearsing tonight\'s questions. You overhear two answers.', 'A lost-and-found box: nine single gloves and one calculator.'],
  store: ['Boxes labelled "FALL RUSH" from three years ago.', 'An employee is hiding from the back-to-school crowd. You nod. They nod.', 'The stockroom smells like cardboard and ambition.'],
  grocer: ['Pallets of instant noodles as far as the eye can see.', 'A pallet jack beeps at you, politely.', 'The legendary back stock. They did have it "in the back" all along.'],
  salon: ['Towels. Towers of towels, warm from the dryer.', 'A shelf of colour tubes labelled only by number. 7.43 looks nice.', 'Someone is eating lunch standing up. Stylists never sit.'],
  service: ['A supply closet with one working stapler, guarded jealously.', 'The break-room microwave has a queue and a posted schedule.', 'Filing cabinets, and a plant that is thriving despite everything.'],
  venue: ['Stacked chairs, a ladder, and a fog machine that has seen things.', 'The green room: one couch, one mirror, forty signatures on the wall.', 'A storage room of lost umbrellas. They multiply in the dark.'],
};

export function build(ik, ctx) {
  const S = ctx.shop, r = rng(S.seed);
  const sg = signature(S.name);          // the famous ones have their own look
  const fl = (sg ? flavour0(S.cat, S.name) : flavour(S.cat, S.name)) || KIND[S.cat] || 'retail';
  const fam = FAM[fl] || 'store', q = rng(S.seed * 31 + 7);          // q: a second stream for everything new
  // big-box stores, gyms and hotel lobbies run wider than a storefront when the frontage says so
  const big = !sg && S.width > 14 && (fam === 'grocer' || ['hardware', 'furniture', 'apparel', 'retail', 'gym', 'hotel', 'library'].includes(fl));
  const W = clamp(S.width, 4.2, big ? 22 : 14), D = clamp(S.depth, 7, big ? 18 : 16), H = sg?.H ?? (big ? 4.6 : fl === 'grocery' || fam === 'venue' ? 4.2 : 3.5);
  const x0 = -W / 2, x1 = W / 2, z0 = 0, z1 = D;
  const pick = (a) => a[Math.floor(r() * a.length)];
  // ---- palette per trade
  const warm = ['cafe', 'coffee', 'sweets', 'restaurant', 'bar', 'pizza', 'asian', 'sushi', 'mexican', 'books'].includes(fl)
    || (!sg && (fam === 'diner' || fam === 'bar' || ['icecream', 'music', 'florist', 'furniture', 'tailor', 'church', 'hotel', 'library', 'law', 'funeral', 'jewelry', 'bbq'].includes(fl)));
  let floorM = { coffee: pick(['oak', 'terrazzo2', 'concrete']), cafe: pick(['oak', 'terrazzo2']), boba: pick(['terrazzo2', 'tile']), sweets: pick(['checker', 'terrazzo2']),
    pizza: pick(['checker', 'tile']), sushi: 'oak', asian: pick(['tile', 'oak', 'terrazzo']), mexican: pick(['tile', 'terrazzo']), fastfood: pick(['tile', 'terrazzo']),
    restaurant: pick(['oak', 'checker']), bar: 'oak', retail: pick(['concrete', 'oak']), apparel: pick(['oak', 'concrete']), books: 'oak', bikes: 'concrete',
    grocery: 'tile', pharmacy: 'tile', salon: pick(['checker', 'terrazzo2']), tattoo: 'concrete', bank: 'marble', clinic: 'tile', tech: 'concrete', service: pick(['carpet', 'oak']), venue: 'concrete' }[fl] || 'oak';
  if (sg?.floor) floorM = sg.floor;
  if (!sg) {
    const FL2 = { icecream: ['checker', 'terrazzo2'], chicken: ['tile', 'checker'], burger: ['checker', 'tile'], subs: ['tile', 'terrazzo'], hotpot: ['tile', 'terrazzo'], indian: ['oak', 'tile'], mideast: ['tile', 'terrazzo2'], bbq: ['oak', 'concrete'], italian: ['oak', 'checker'], breakfast: ['checker', 'oak'],
      brewery: ['concrete'], smoke: ['concrete', 'tile'], games: ['carpet', 'concrete'], music: ['oak'], hardware: ['concrete'], florist: ['terrazzo2', 'concrete'], furniture: ['oak', 'carpet'], jewelry: ['marble', 'carpet'], liquor: ['tile', 'oak'],
      nails: ['terrazzo2', 'marble'], spa: ['oak'], dentist: ['tile', 'terrazzo2'], vet: ['tile'], law: ['carpet', 'oak'], insurance: ['carpet'], finance: ['carpet', 'oak'], leasing: ['oak', 'terrazzo2'], laundry: ['tile', 'checker'], print: ['concrete', 'tile'], travel: ['carpet'], tailor: ['oak'], tutor: ['carpet'], postal: ['tile', 'terrazzo'], auto: ['tile', 'concrete'], funeral: ['carpet'],
      hotel: ['marble', 'terrazzo'], gym: ['concrete'], library: ['carpet'], arcade: ['carpet'], gallery: ['oak', 'concrete'], church: ['oak', 'carpet'] }[fl];
    if (FL2) floorM = FL2[Math.floor(q() * FL2.length)];
  }
  const wallC = sg?.wallC ?? (warm ? pick(['#efe4d2', '#e9dccb', '#d9c3a3', '#c9d3c2', '#e6d2bd', '#f0e8dc']) : pick(['#eef0f1', '#e9ecee', '#f3f1ec', '#dfe6ea']));
  const accent = sg?.accent ?? pick(['#13294b', '#2f5d3a', '#7a1f2b', '#ff5f05', '#1f6f78', '#5b3a7a', '#b5562a', '#2b2d30']);
  const dark = fl === 'bar' || fl === 'tattoo' || (!sg && (fl === 'brewery' || fl === 'arcade'));
  ik.ambient = dark ? { sky: '#ffcf9a', ground: '#3a2a1e', k: 0.3, env: 0.3 } : warm ? { sky: '#ffeccf', ground: '#5e4f40', k: 0.45, env: 0.42 } : { sky: '#f4f8ff', ground: '#7a7f86', k: 0.55, env: 0.5 };
  ik.keyK = dark ? 0.15 : warm ? 0.3 : 0.45;
  if (sg) { if (sg.ambient) ik.ambient = sg.ambient; if (sg.keyK != null) ik.keyK = sg.keyK; if (sg.exposure) ik.exposure = sg.exposure; }

  // ---- shell: street wall with the door and display windows, side walls, back wall (feature finish), ceiling
  const dw = 1.2, lenS = W + 0.4, at = (lenS - dw) / 2;
  const wins = [];
  if (at > 1.0) wins.push({ at: 0.35, w: at - 0.65, y0: 0.45, y1: H - 0.7 }, { at: at + dw + 0.3, w: at - 0.65, y0: 0.45, y1: H - 0.7 });
  // food and drink places mostly have the open industrial ceiling (painted dark, ducts and track lights showing);
  // shops, offices and clinics a drop ceiling
  let openCeil = dark || ['coffee', 'restaurant', 'pizza', 'asian', 'sushi', 'mexican', 'boba', 'sweets', 'tattoo', 'bikes'].includes(fl) || (fl === 'fastfood' && r() < 0.5) || (fl === 'apparel' && r() < 0.5);
  if (!sg && (['hotpot', 'bbq', 'mideast', 'chicken', 'burger', 'music', 'games', 'hardware', 'gym', 'gallery', 'print', 'laundry'].includes(fl))) openCeil = true;
  let ceilC = dark ? '#211d1b' : pick(['#2b2a29', '#34302c', '#3a3d40', '#f1efe9']);
  if (sg) { openCeil = sg.ceil === 'open' || sg.ceil === 'flat'; if (sg.ceilC) ceilC = sg.ceilC; }
  ik.room(x0, z0, x1, z1, { h: H, floor: floorM, floorColor: sg?.floorColor, walls: 'plaster', wallColor: wallC, ceil: openCeil ? 'paint' : 'ceiling', ceilColor: openCeil ? ceilC : '#ffffff',
    doors: { s: [{ at, w: dw, h: 2.4 }] }, windows: { s: wins } });
  if (openCeil && (!sg || sg.ceil === 'open')) exposedCeiling(ik, x0, x1, z1, H, ceilC, r);
  ik.entrance({ w: dw, h: 2.4, frameColor: '#202225' });
  // feature back wall
  const feat = sg?.feat ?? (warm ? pick(['brick', 'wood', 'plaster']) : 'plaster');
  ik.box(feat, x0, 0, z1 - 0.06, x1, H, z1, { color: sg?.featC ?? (feat === 'brick' ? '#8f4f3a' : feat === 'wood' ? '#b48a5a' : accent) });
  // skirting; in food places a wainscot (wood boards or white subway tile) with a cap rail
  for (const [ax, az, bx, bz] of [[x0, z0, x0, z1], [x1, z0, x1, z1]]) ik.box('paint', Math.min(ax, bx) - 0.01, 0, az, Math.max(ax, bx) + 0.01, 0.1, bz, { color: '#3a3937' });
  const food = ['cafe', 'quick', 'diner'].includes(fam);
  const wsc = sg ? sg.wainscot : (warm || fl === 'boba' || fl === 'fastfood' || food) && fam !== 'venue' && fam !== 'service' && fam !== 'store' ? { m: pick(['wood', 'tile', 'wood']), h: 1.05 } : null;
  if (wsc) {
    const wm = wsc.m, wc = wsc.c ?? (wm === 'tile' ? '#f3f1ec' : pick(['#6b4a2f', '#8a6a48', '#3b3f46', accent])), wh = wsc.h ?? 1.05;
    for (const sd of [-1, 1]) {
      const xw = sd < 0 ? x0 : x1, xi = xw - sd * 0.03;
      ik.box(wm, Math.min(xw, xi), 0.1, 0.25, Math.max(xw, xi), wh, z1 - 0.1, { color: wc });
      ik.box('wood', Math.min(xw, xi - sd * 0.03), wh, 0.25, Math.max(xw, xi - sd * 0.03), wh + 0.04, z1 - 0.1, { color: '#3a2a1c' });
    }
  }
  // framed prints down one side wall: campus scenes in flat colour (the Alma Mater, the Quad, Altgeld, a game day).
  // T.art: which wall has them (-1 the x0 wall, 1 the x1 wall, 0 none), so layouts can keep that wall clear or not.
  let art = 0;
  if (sg ? sg.prints : ['cafe', 'quick', 'diner', 'salon'].includes(fam) || ['bank', 'clinic', 'service', 'venue'].includes(fl)) {
    const side = r() < 0.5 ? -1 : 1, xw = side < 0 ? x0 + 0.03 : x1 - 0.03, nArt = Math.max(1, Math.min(4, Math.floor((D - 4) / 2.4)));
    for (let i = 0; i < nArt; i++) campusPrint(ik, xw, 1.75, 2.6 + i * 2.4, side < 0 ? PI / 2 : -PI / 2, Math.floor(r() * 6), accent);
    art = side;
  }
  // the shop's name on the back wall
  const ducted = openCeil && (!sg || sg.ceil === 'open');   // (the ceiling duct runs W * 0.34 off centre: the name stays clear of it)
  const signY = H - 0.55, sgn = sg ? sg.sign : { bg: dark ? '#1a1514' : accent, fg: dark ? '#ffb347' : '#ffffff', glow: dark ? 1.8 : false };
  if (sgn) ik.text(S.name, 0, signY, z1 - 0.08, { w: Math.min(W - 0.8, 4.6, ducted ? Math.max(1.8, W * 0.68 - 0.7) : 99), h: 0.55, ry: PI, bg: sgn.bg, fg: sgn.fg, glow: sgn.glow || false });
  // lights
  const lightsN = Math.max(2, Math.round(D / 4));
  const cols = W > 15 ? [-W / 3, 0, W / 3] : W > 6 ? [-W / 4, W / 4] : [0];
  for (let i = 0; i < lightsN; i++) {
    const z = (i + 0.5) * D / lightsN;
    const pend = sg ? sg.lights === 'pendant' : dark || fl === 'coffee' || fam === 'diner' || fam === 'bar' || fl === 'jewelry' || fl === 'florist';
    if (sg?.lights === 'none') {}
    else if (pend) {
      for (const x of cols) ik.pendant(x, H, z, { drop: dark ? 1.1 : 0.9, shade: sg?.shade ?? (dark ? '#1b1b1b' : accent), k: sg?.lightK ? sg.lightK * 1.4 : dark ? 5 : 3.5, bulb: sg?.bulb ?? '#ffcf8a' });
    } else for (const x of cols) ik.lightPanel(x, H, z, 1.2, 0.6, { k: sg?.lightK ?? 2.6 });
    ik.light(0, H - 1.0, z, { color: (sg ? pend : dark || warm) ? '#ffd6a0' : '#f3f6ff', k: sg?.lightK ?? (dark ? 2.5 : 3.5) * (big ? 1.5 : 1), dist: big ? 16 : 9 });
  }

  // ---- the trade
  const T = { x0, x1, z0, z1, W, D, H, r, pick, accent, fl, name: S.name };
  if (sg) { const made = sg.trade(ik, T); if (!ik.spots.length) sigFun(ik, T, S); return made; }
  Object.assign(T, { fam, q, big, art, v: Math.floor(q() * 3), seed: S.seed, guests: 0 });
  ({ cafe, quick, diner, bar, store, grocer, salon, service, venue }[fam] || store)(ik, T);
}

// ---------------------------------------------------------------------------------------------- shared by the templates
const talk = (T) => { const t = TALK[T.fl] || TALK[{ cafe: 'coffee', quick: 'fastfood', diner: 'restaurant', store: 'retail', grocer: 'grocery' }[T.fam]] || TALK[T.fam] || TALK.service; return { who: t[0], staff: t[1], guest: t[2] }; };
// a customer: the first two in a shop have something to say about the place
function guest(ik, T, x, z, ry, pose = 'sit') { const tk = talk(T), on = tk.guest && tk.guest.length && T.guests++ < 2; ik.npc(x, z, { ry, pose, say: on ? tk.guest : undefined, name: on ? 'Regular' : undefined }); }
const items = (T) => (MENUS[T.fl] || MENUS[{ cafe: 'coffee' }[T.fl]] || MENUS.restaurant).filter(i => i[1]).map(([n, p]) => [n, clamp(Math.round(parseFloat(p) / 3), 1, 6)]);
// a menu board for this flavour
function menu(ik, T, x, y, z, w, h, ry = PI) {
  const list = MENUS[T.fl] || MENUS[{ cafe: 'coffee', diner: 'restaurant' }[T.fl]] || MENUS.restaurant;
  ik.menuBoard(x, y, z, w, h, T.name.length > 22 ? 'MENU' : T.name, list, ry, { accent: T.fl === 'boba' || T.fl === 'icecream' ? '#ff9ec7' : '#ffb347' });
}
function seat(ik, x, z, ry, pose = 'sit', say) { ik.npc(x, z, { ry, pose, say }); }
// a door in a wall that leads somewhere you cannot go: the slab, its frame, a plate. (x, z) on the wall face, ry into the room
function wallDoor(ik, x, z, ry, label, color = '#5b4a3a') {
  const nx = Math.sin(ry), nz = Math.cos(ry), side = Math.abs(nx) > 0.5, w = 0.9, h = 2.1;
  if (side) { ik.box('paint', x, 0, z - w / 2 - 0.07, x + nx * 0.03, h + 0.07, z + w / 2 + 0.07, { color: '#2b2d30' }); ik.box('wood', x, 0, z - w / 2, x + nx * 0.05, h, z + w / 2, { color }); ik.boxC('chrome', x + nx * 0.08, 1.0, z + w / 2 - 0.12, 0.06, 0.03, 0.12, {}); }
  else { ik.box('paint', x - w / 2 - 0.07, 0, z, x + w / 2 + 0.07, h + 0.07, z + nz * 0.03, { color: '#2b2d30' }); ik.box('wood', x - w / 2, 0, z, x + w / 2, h, z + nz * 0.05, { color }); ik.boxC('chrome', x + w / 2 - 0.12, 1.0, z + nz * 0.08, 0.12, 0.03, 0.06, {}); }
  ik.text(label, x + nx * 0.06, 1.72, z + nz * 0.06, { w: 0.62, h: 0.15, ry, bg: '#1c1c1f', fg: '#ffffff' });
}
// the restroom door (always occupied) and the staff door (a peek into the back): sx, sz where you stand
function restroom(ik, T, x, z, ry, sx, sz) { wallDoor(ik, x, z, ry, 'RESTROOM', '#e7e5e0'); F.quip(ik, 'restroom', sx ?? x + Math.sin(ry) * 0.7, sz ?? z + Math.cos(ry) * 0.7, 'Knock on the restroom door', RESTROOM, { title: 'Restroom', r: 1.0, snd: ['thud'] }); }
function backroom(ik, T, x, z, ry, sx, sz, label = 'STAFF ONLY') { wallDoor(ik, x, z, ry, label, '#3b3f46'); F.quip(ik, 'backroom', sx ?? x + Math.sin(ry) * 0.7, sz ?? z + Math.cos(ry) * 0.7, 'Peek into the back room', BACK[T.fam] || BACK.service, { title: T.name, r: 1.0, first: 3, key: 'backroom', why: 'Nosy' }); }
// a register on a counter top
function till(ik, x, y, z, ry = 0) { ik.boxC('plastic', x, y, z, 0.3, 0.12, 0.3, { ry, color: '#2b2c30' }); ik.boxC('glow', x, y + 0.13, z, 0.26, 0.16, 0.02, { ry, color: new THREE.Color('#7fd0ff').multiplyScalar(1.4) }); }
const GLOW = (c, k = 1.5) => new THREE.Color(c).multiplyScalar(k);
// ---- small props
function pastry(ik, x, z, alongZ, tint = '#ffe4b8') {
  const a = alongZ ? 0.28 : 0.6, b = alongZ ? 0.6 : 0.28;
  ik.box('glass', x - a, 1.05, z - b, x + a, 1.45, z + b, {}); ik.box('glow', x - a + 0.04, 1.055, z - b + 0.04, x + a - 0.04, 1.065, z + b - 0.04, { color: GLOW(tint, 1.3) });
  for (let i = 0; i < 6; i++) { const u = -0.45 + i * 0.18; ik.cyl('matte', x + (alongZ ? 0 : u), 1.07, z + (alongZ ? u : 0), 0.06, 0.07, 0.05, { color: ['#c58a4a', '#8a4b26', '#e8c48a', '#f6c9d8'][i % 4], seg: 10 }); }
}
function espresso(ik, x, y, z) {
  ik.boxC('chrome', x, y, z, 0.6, 0.42, 0.42, { color: '#cfd3d6' }); ik.boxC('metal', x, y + 0.42, z, 0.6, 0.05, 0.42, { color: '#2b2d30' });
  for (let i = 0; i < 4; i++) ik.cyl('matte', x - 0.2 + i * 0.13, y + 0.47, z, 0.04, 0.035, 0.08, { color: '#f4f1ea', seg: 8 });
}
function twoTop(ik, T, x, z, o = {}) {
  ik.table(x, z, 0.7, 0.7, { top: o.top || 'wood', topColor: o.topColor || '#c9a36d', leg: 'metal', legColor: '#2b2d30' });
  ik.chair(x, z - 0.55, 0, { color: o.color || T.accent, mat: o.mat || 'plastic' }); ik.chair(x, z + 0.55, PI, { color: o.color || T.accent, mat: o.mat || 'plastic' });
  if (T.r() < 0.5) { guest(ik, T, x, z - 0.55, 0, o.pose || 'sit'); tableTop(ik, x, 0.75, z - 0.15, o.kind || T.fl, T.r); }
  if (T.r() < 0.3) ik.npc(x, z + 0.55, { ry: PI, pose: 'sit' });
}
function board(ik, x, y, z, ry, title, lines, label) {
  ik.text(title, x, y, z, { w: 0.9, h: 0.7, ry, bg: '#b48a5a', lines: [''], draw: (g, W, H) => {
    g.fillStyle = '#1c1c1f'; g.font = `800 ${H * 0.11}px system-ui`; g.textAlign = 'center'; g.fillText(title, W / 2, H * 0.12);
    const c = ['#f4ead8', '#ffd24a', '#9cc4e4', '#f6c9d8', '#cfe8c9', '#ffffff']; for (let i = 0; i < 9; i++) { g.save(); g.translate(W * (0.18 + (i % 3) * 0.32), H * (0.34 + Math.floor(i / 3) * 0.24)); g.rotate((i * 37 % 9 - 4) * 0.03); g.fillStyle = c[i % 6]; g.fillRect(-W * 0.12, -H * 0.09, W * 0.24, H * 0.18); g.fillStyle = '#555'; for (let k = 0; k < 3; k++) g.fillRect(-W * 0.09, -H * 0.05 + k * H * 0.04, W * (0.1 + (i + k) % 3 * 0.04), H * 0.012); g.restore(); }
  } });
  F.quip(ik, 'board', x + Math.sin(ry) * 0.8, z + Math.cos(ry) * 0.8, label, lines, { title, r: 1.1, first: 2, key: 'board', why: 'Well read' });
}
const FLYERS = ['"Roommate wanted. Must tolerate trombone."', '"Lost: one glove, left. Found: one glove, left. Different glove."', '"Guitar lessons! (Also selling my guitar.)"', '"Study group for the class you are failing. Tonight. Bring snacks."', '"Free couch. It is on Green Street. Literally on the street."', '"Squirrel Appreciation Society: we meet on the Quad. So do they."'];

// ---------------------------------------------------------------------------------------------- cafe
function cafe(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T), wood = ['#6b4a2f', '#3b3f46', '#8a6a48', '#f4f1ea'][Math.floor(T.q() * 4)];
  const side = v === 1 && D >= 9 && W >= 5, m = T.art > 0 ? -1 : 1;       // m: the wall without prints
  const top = { top: 'wood', topColor: '#d8c2a0' }, kind = fl === 'boba' ? 'boba' : fl === 'sweets' || fl === 'icecream' ? 'sweets' : 'coffee';
  let n = 0;
  const round = (x, z) => {
    ik.roundTable(x, z, 0.38, top); ik.chair(x, z - 0.6, 0, { color: T.accent, mat: 'plastic' }); ik.chair(x, z + 0.6, PI, { color: T.accent, mat: 'plastic' });
    if (r() < 0.6) tableTop(ik, x, 0.75, z, kind, r);
    if (r() < 0.55 && n < 4) { guest(ik, T, x, z - 0.6, 0, r() < 0.5 ? 'read' : 'type'); n++; if (r() < 0.4) { const lx = x - 0.05, lz = z - 0.2; ik.boxC('metal', lx, 0.74, lz, 0.34, 0.015, 0.24, { color: '#9aa0a6' }); ik.screen('code', lx, 0.86, lz + 0.11, 0.32, 0.2, { ry: PI + 0.2 }); } }
  };
  const big = (fl === 'boba' && W >= 5.6) ? 'claw' : ((fl === 'sweets' || fl === 'icecream') && W >= 7) ? 'photo' : null;
  if (!side) {
    // the counter across the back: pastry case, till, a back counter with the machines, menu above
    const cz = z1 - 2.2, cw = Math.min(W - 1.6, 4.2), cx = W > 6 ? x0 + 0.8 + cw / 2 : 0, e0 = cx - cw / 2;
    ik.counter(cx, cz, cw, 0, { body: 'wood', bodyColor: wood, top: 'marble', register: false });
    pastry(ik, e0 + 0.72, cz, false, fl === 'icecream' ? '#d8f0ff' : '#ffe4b8');
    till(ik, e0 + Math.min(cw - 0.55, 2.2), 1.05, cz + 0.05);
    ik.box('wood', e0, 0, z1 - 0.62, e0 + cw, 0.92, z1 - 0.08, { color: wood, collide: true }); ik.box('marble', e0 - 0.02, 0.92, z1 - 0.64, e0 + cw + 0.02, 0.96, z1 - 0.08, {});
    espresso(ik, e0 + cw - 0.6, 0.96, z1 - 0.36);
    for (let i = 0; i < 5; i++) ik.cyl('plastic', e0 + 0.3 + i * 0.16, 0.96, z1 - 0.3, 0.04, 0.04, 0.26, { color: ['#c9a04a', '#7a1c12', '#f4ead8', '#2f6b34', '#5b3a24'][i], seg: 8 });
    menu(ik, T, cx, H - 1.35, z1 - 0.1, Math.min(cw, 3), 1.1);
    ik.npc(cx + 0.2, cz + 0.75, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
    F.order(ik, e0 + 1.65, cz - 0.85, items(T), { at: [e0 + 1.62, 1.06, cz - 0.08], title: T.name, lines: WIT.cafe, fl });
    F.tipJar(ik, e0 + cw - 0.2, 1.05, cz - 0.12, { sx: e0 + cw - 0.2, sz: cz - 0.8 });
    backroom(ik, T, x0, z1 - 1.1, PI / 2, x0 + 0.45, cz - 0.55);
    if (W > 6.9) restroom(ik, T, x1 - 0.9, z1 - 0.06, PI); else restroom(ik, T, m > 0 ? x1 : x0, cz - 1.0, m > 0 ? -PI / 2 : PI / 2);
    const zs = cz - (W > 6.9 ? 1.5 : 2.1);
    if (v === 2 && W >= 5.5 && zs > 4.4) {
      // a long shared table down the middle, a sofa corner and a shelf of books by the window
      const L = clamp(zs - 3.2, 1.6, 3.6), tz = 3.0 + L / 2;
      ik.table(0, tz, 0.8, L, { top: 'wood', topColor: '#b48a5a', leg: 'metal', legColor: '#2b2d30' });
      for (let z = tz - L / 2 + 0.4; z < tz + L / 2 - 0.2; z += 0.75) for (const sd of [-1, 1]) { ik.stool(sd * 0.72, z, { h: 0.48, color: T.accent }); if (r() < 0.4) guest(ik, T, sd * 0.72, z, sd > 0 ? -PI / 2 : PI / 2, r() < 0.5 ? 'read' : 'type'); if (r() < 0.6) tableTop(ik, sd * 0.2, 0.75, z, kind, r); }
      ik.sofa(m * (W / 2 - 0.5), 1.7, 1.6, m > 0 ? -PI / 2 : PI / 2, { color: T.accent }); ik.roundTable(m * (W / 2 - 1.45), 1.7, 0.3, { h: 0.45, top: 'wood', topColor: '#5b3a24' });
      if (big !== 'claw' && big !== 'photo') { ik.shelf(-m * (W / 2 - 0.25), 1.6, 1.5, m > 0 ? PI / 2 : -PI / 2, { kind: 'books', h: 1.9, frame: '#6b4a2f' }); F.quip(ik, 'bookswap', -m * (W / 2 - 1.0), 1.6, 'Browse the take-one-leave-one shelf', ['A calculus textbook, 4th edition. The class now requires the 11th.', 'A paperback with someone\'s exam notes in the margins. The notes are better than the book.', 'A cookbook: "100 Things to Do with Ramen". You take it.', 'A board game with one piece missing. It is always the same piece.'], { title: 'Book swap', first: 2, key: 'bookswap', why: 'Well read' }); }
    } else {
      const rows = Math.max(1, Math.floor((zs - 2.0) / 1.9) + 1), cols = Math.max(1, Math.floor((W - 1.2) / 2.0));
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const x = x0 + 1.0 + (W - 2.0) * (cols === 1 ? 0.5 : j / (cols - 1)), z = 2.0 + i * 1.9;
        if (z > zs || (Math.abs(x) < 0.9 && z < 2.6) || (big && x * -m > W / 2 - 2.2 && z < 2.9)) continue;      // keep the door path (and the machine) clear
        round(x, z);
      }
      ik.plant(m * (W / 2 - 0.45), 0.6);
    }
  } else {
    // the counter down one side wall, tables down the other, a little open-mic stage at the back
    const len = clamp(D - 6, 3, 5.5), cz = 2.6 + len / 2, xw = m * W / 2, bx = xw - m * 1.35, ry = m > 0 ? PI / 2 : -PI / 2;
    ik.counter(bx, cz, len, ry, { body: 'wood', bodyColor: wood, top: 'marble', register: false });
    ik.box('wood', xw - m * 0.5, 0, cz - len / 2, xw - m * 0.04, 0.92, cz + len / 2, { color: wood, collide: true });
    espresso(ik, xw - m * 0.3, 0.92, cz + 0.6); pastry(ik, bx, cz - len / 2 + 0.75, true, fl === 'icecream' ? '#d8f0ff' : '#ffe4b8'); till(ik, bx, 1.05, cz + 0.55, ry);
    menu(ik, T, xw - m * 0.03, H - 1.3, cz, Math.min(len, 3), 1.1, -ry);
    ik.npc(xw - m * 0.85, cz, { ry: -ry, pose: 'serve', name: tk.who, say: tk.staff });
    F.order(ik, bx - m * 0.95, cz - 0.2, items(T), { at: [bx - m * 0.05, 1.06, cz - 0.2], title: T.name, lines: WIT.cafe, fl });
    F.tipJar(ik, bx - m * 0.1, 1.05, cz + len / 2 - 0.25, { ry: -ry, sx: bx - m * 0.85, sz: cz + len / 2 - 0.25 });
    const ox = -m * (W / 2 - 0.95);
    for (let z = 2.3; z < z1 - 2.7; z += 1.7) twoTop(ik, T, ox, z, { kind, pose: r() < 0.5 ? 'read' : 'type', topColor: '#d8c2a0' });
    // past the end of the counter: round tables fill the back half of a long room
    for (let z = cz + len / 2 + 1.5, k = 0; z < z1 - 2.6; z += 2.0, k++) { const tx = m * (W / 2 - 1.35 - (W >= 6.4 && k % 2 ? 0.9 : 0));
      ik.roundTable(tx, z, 0.42, { top: 'wood', topColor: '#d8c2a0' }); ik.chair(tx, z - 0.72, 0); ik.chair(tx, z + 0.72, PI);
      if (r() < 0.6) { guest(ik, T, tx, z - 0.72, 0, 'sit'); tableTop(ik, tx, 0.75, z - 0.12, kind, r); } }
    if (W >= 5.2) {
      ik.box('wood', -1.1, 0, z1 - 1.5, 1.1, 0.2, z1 - 0.08, { color: '#3b2416' }); ik.floorZone([[-1.1, z1 - 1.5], [1.1, z1 - 1.5], [1.1, z1 - 0.08], [-1.1, z1 - 0.08]], 0.2);
      ik.tube('metal', [0.3, 0.2, z1 - 0.9], [0.3, 1.55, z1 - 0.9], 0.012, 6); ik.geo('matte', new THREE.SphereGeometry(0.04, 8, 6), 0.3, 1.58, z1 - 0.9, { color: '#1c1c1f' }); ik.stool(-0.3, z1 - 0.8, { y: 0.2 });
      ik.light(0, H - 0.4, z1 - 1.0, { color: '#ffd9a0', k: 5, dist: 5 });
      F.quip(ik, 'openmic', 0, z1 - 1.0, 'Step up to the open mic', ['You read a poem about the wind on the Quad. Two people snap. One is asleep.', 'You tell a joke about the bus schedule. It arrives late. So does the laugh.', 'You sing. The barista turns the espresso machine on. Coincidence, surely.', 'You freestyle about corn for ninety seconds. Standing ovation (one person, already standing).'], { title: 'Open mic', first: 6, key: 'openmic', why: 'Stage presence', r: 1.2, snd: ['chirp'] });
    }
    restroom(ik, T, -m * (W / 2 - 0.8), z1 - 0.06, PI); backroom(ik, T, m * (W / 2 - 0.8), z1 - 0.06, PI);
  }
  if (big === 'claw') F.claw(ik, -m * (W / 2 - 0.62), 0.62, 0, { color: '#ff7eb6' });
  else if (big === 'photo') F.photoBooth(ik, -m * (W / 2 - 0.8), 0.72, 0, {});
  else if (fl !== 'boba') board(ik, m * (W / 2 - 0.04), 1.55, 1.25, m > 0 ? -PI / 2 : PI / 2, 'COMMUNITY BOARD', FLYERS, 'Read the flyer board');
  if (fl === 'icecream') F.quip(ik, 'sample', side ? 0 : x0 + 1.3, side ? 2.0 : z1 - 3.4, 'Ask for a sample spoon', ['Morrow Plot Mint. It is very, very green.', 'Quad Cookie Dough. Suspiciously like regular cookie dough. Excellent.', 'Blue and Orange Sherbet. Your tongue is now school colours.', 'Sweet Corn. It is Illinois. Of course there is corn.', 'Altgeld Almond Chime. It rings a bell.'], { title: 'Sample spoon', first: 3, key: 'icecream', why: 'Taste test', r: 1.0 });
}

// ---------------------------------------------------------------------------------------------- counter-service food
function quick(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const cz = z1 - 2.6, cw = W - 1.0;
  ik.counter(0, cz, cw, 0, { body: 'steel', bodyColor: '#b9bdc2', top: 'steel', topColor: '#d5d8dc', register: false });
  till(ik, -cw / 4, 1.05, cz + 0.05); if (cw > 4) till(ik, cw / 4, 1.05, cz + 0.05);
  // kitchen behind: stainless line, a heat lamp glow, menu screens over the counter
  ik.box('steel', x0 + 0.3, 0, z1 - 0.9, x1 - 0.3, 0.95, z1 - 0.2, { color: '#a7acb1', collide: true });
  ik.box('glow', x0 + 0.4, 1.55, z1 - 0.7, x1 - 0.4, 1.58, z1 - 0.4, { color: GLOW('#ff9a4a', 1.4) });
  const nScr = Math.max(1, Math.min(4, Math.floor(cw / 1.4)));
  for (let i = 0; i < nScr; i++) { const x = -cw / 2 + cw * (i + 0.5) / nScr; if (i === 0) menu(ik, T, x, H - 1.0, cz + 0.6, Math.min(1.3, cw / nScr - 0.1), 0.72); else ik.screen('menu', x, H - 1.0, cz + 0.6, Math.min(1.3, cw / nScr - 0.1), 0.72, { ry: PI, title: T.name.toUpperCase().slice(0, 18), seed: i }); }
  if (fl === 'pizza') { ik.box('brick', x1 - 1.6, 0, z1 - 1.4, x1 - 0.2, 1.6, z1 - 0.1, { color: '#8f4f3a', collide: true }); ik.box('glow', x1 - 1.3, 0.6, z1 - 1.41, x1 - 0.5, 1.0, z1 - 1.40, { color: GLOW('#ff7a2a', 2.5) }); }
  if (fl === 'chicken' || fl === 'burger') for (let i = 0; i < 3; i++) { ik.boxC('steel', -0.8 + i * 0.8, 0.95, z1 - 0.55, 0.5, 0.25, 0.4, { color: '#8a8f94' }); ik.boxC('matte', -0.8 + i * 0.8, 1.2, z1 - 0.55, 0.42, 0.02, 0.32, { color: '#d9a441' }); }
  ik.npc(-cw / 4, cz + 0.75, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
  if (cw > 3) ik.npc(cw / 4, z1 - 1.3, { ry: PI, pose: 'serve' });
  F.order(ik, 0.25, cz - 0.9, items(T), { at: [0.25, 1.06, cz - 0.05], title: T.name, lines: WIT.quick, fl });
  F.tipJar(ik, cw / 2 - 0.3, 1.05, cz - 0.12, { sx: cw / 2 - 0.3, sz: cz - 0.8 });
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); if (r() < 0.6) guest(ik, T, -cw / 4 - 0.2, cz - 1.8, 0.2, 'stand');
  // a self-serve soda fountain on the left wall
  ik.box('steel', x1 - 0.6, 0, cz - 1.9, x1 - 0.05, 0.95, cz - 0.7, { color: '#b9bdc2', collide: true }); ik.box('plastic', x1 - 0.45, 0.95, cz - 1.8, x1 - 0.08, 1.6, cz - 0.8, { color: '#2b2d30' });
  for (let i = 0; i < 6; i++) { ik.boxC('glow', x1 - 0.46, 1.3, cz - 1.7 + i * 0.16, 0.02, 0.2, 0.11, { color: GLOW(['#c7252c', '#1f63c6', '#f6c343', '#3aa25a', '#ff7a1a', '#7a3fa0'][i], 1.4) }); ik.boxC('metal', x1 - 0.5, 1.12, cz - 1.7 + i * 0.16, 0.06, 0.1, 0.03, { color: '#555' }); }
  F.quip(ik, 'soda', x1 - 1.2, cz - 1.3, 'Fill a cup at the soda fountain', ['You mix all six flavours. It tastes like victory and regret.', 'Half lemonade, half iced tea. A classic. You feel 45 years old.', 'Just water, in the tiny clear cup. The cashier respects it.', 'The ice dispenser gives you exactly one cube, then forty.', 'Orange soda and blue sports drink: school spirit, and a concerning colour.'], { title: 'Soda fountain', first: 3, key: 'soda', why: 'Mixologist', snd: ['blip', 500, 0.25, 'sawtooth', 0.03] });
  const game = (fl === 'pizza' || T.q() < 0.5) && W >= 5.4;
  const zf = 3.0;
  if (v === 1 && W >= 5.4) {
    // one long high table down the middle
    const L = clamp(cz - 2.2 - zf, 1.4, 4.5), tz = zf + L / 2;
    if (cz - 2.2 - zf >= 1.2) { ik.table(-0.3, tz, 0.75, L, { top: 'wood', topColor: '#8a5a36', h: 1.02, leg: 'metal', legColor: '#2b2d30' });
      for (let z = tz - L / 2 + 0.35; z < tz + L / 2 - 0.2; z += 0.7) for (const sd of [-1, 1]) { ik.stool(-0.3 + sd * 0.68, z, { h: 0.76, color: T.accent }); if (r() < 0.35) ik.npc(-0.3 + sd * 0.68, z, { ry: sd > 0 ? -PI / 2 : PI / 2, pose: 'stand' }); if (r() < 0.5) tableTop(ik, -0.3 + sd * 0.15, 1.02, z, fl, r); } }
    for (let z = 3.2; z < cz - 2.4; z += 1.7) { const bx = x0 + 0.55; ik.table(bx, z, 0.7, 1.0, { top: 'plastic', topColor: '#e8e3d8', leg: 'metal' }); ik.booth(bx, z - 0.75, 1.0, 0, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' }); ik.booth(bx, z + 0.75, 1.0, PI, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' }); if (r() < 0.5) { guest(ik, T, bx, z - 0.72, 0); tableTop(ik, bx, 0.72, z, fl, r); } }
  } else if (v === 2 && W >= 5) {
    // order kiosks by the door, small tables in a grid
    for (const sx of [-1.5, 1.5]) if (Math.abs(sx) < W / 2 - 0.6) { ik.boxC('metal', sx, 0, 2.2, 0.12, 1.0, 0.12, { color: '#2b2d30' }); ik.boxC('plastic', sx, 1.0, 2.2, 0.5, 0.75, 0.08, { color: '#1c1c1f' }); ik.screen('menu', sx, 1.38, 2.15, 0.44, 0.66, { ry: PI, title: 'ORDER HERE', seed: 2 }); ik.solidCircle(sx, 2.2, 0.2, 0, 1.7); }
    F.quip(ik, 'kiosk', -1.5, 1.6, 'Poke at the order kiosk', ['The kiosk asks if you want to add a cookie. Then again. Then once more, with feeling.', 'You tap "no thanks" four times. The kiosk seems hurt.', '"Would you like to round up?" You round up. You are a good person.', 'The screen freezes on a photo of fries. Honestly, same.'], { title: 'Order kiosk', r: 1.0, snd: ['tick'] });
    for (let z = 3.6; z < cz - 2.3; z += 1.9) for (let x = x0 + 1.0; x < x1 - 1.4; x += 1.9) twoTop(ik, T, x, z, { top: 'plastic', topColor: '#e8e3d8' });
  } else {
    // booths along the side walls
    for (let z = zf; z < cz - 2.6; z += 1.7) for (const sd of W > 5 ? [-1, 1] : [-1]) {
      if (sd > 0 && z > cz - 2.95) continue;
      const bx = sd * (W / 2 - 0.5);
      ik.table(bx, z, 0.7, 1.0, { top: 'plastic', topColor: '#e8e3d8', leg: 'metal' });
      ik.booth(bx, z - 0.75, 1.0, 0, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' }); ik.booth(bx, z + 0.75, 1.0, PI, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' });
      if (r() < 0.5) { guest(ik, T, bx, z - 0.72, 0); tableTop(ik, bx, 0.72, z, fl, r); }
    }
    if (W > 7) for (let z = 3.4; z < cz - 2.4; z += 1.9) twoTop(ik, T, -0.2 + (r() - 0.5) * 0.4, z + 0.3, { top: 'plastic', topColor: '#e8e3d8' });
  }
  // by the door: the restroom on the left, a game or the bins on the right
  restroom(ik, T, x1, 1.25, -PI / 2);
  if (game) { if (T.q() < 0.6) F.arcade(ik, x0 + 0.5, 1.2, PI / 2, { color: T.accent }); else F.claw(ik, x0 + 0.62, 1.2, PI / 2, {}); ik.bin(x0 + 0.4, 2.2, { color: '#2b2d30' }); }
  else { ik.bin(x0 + 0.4, 1.0, { color: '#2b2d30' }); ik.fridge(x0 + 0.5, 1.9, 0.9, PI / 2); }
  backroom(ik, T, x0, z1 - 1.6, PI / 2, x0 + 0.5, cz - 0.6);
}

// ---------------------------------------------------------------------------------------------- sit-down restaurants
function diner(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const asianish = ['sushi', 'asian', 'hotpot'].includes(fl), barSeat = (v === 1 || fl === 'sushi') && W >= 5, buffet = !barSeat && (v === 2 || fl === 'indian' || fl === 'hotpot') && W >= 6.5;
  const kz = z1 - 2.4, tc = fl === 'sushi' ? '#c9a36d' : fl === 'breakfast' ? '#e8e3d8' : '#6b4a2f';
  if (barSeat) {
    // an open kitchen: the chefs work behind a counter you can sit at
    ik.counter(0, kz, W - 1.6, 0, { body: 'wood', bodyColor: '#5b3a24', top: 'wood', topColor: '#c9a36d', register: false, h: 1.0 });
    ik.box('steel', x0 + 0.4, 0, z1 - 0.8, x1 - 0.4, 0.92, z1 - 0.15, { color: '#a7acb1', collide: true }); ik.box('glow', x0 + 0.5, 1.9, z1 - 0.5, x1 - 0.5, 1.93, z1 - 0.3, { color: GLOW('#ffe0b0', 1.2) });
    ik.box('glass', -(W - 2.4) / 2, 1.0, kz - 0.05, (W - 2.4) / 2, 1.28, kz + 0.2, {});
    for (let x = -(W - 2.6) / 2; x < (W - 2.6) / 2; x += 0.22) ik.boxC('matte', x, 1.02, kz + 0.08, 0.14, 0.05, 0.07, { color: ['#e9765a', '#f4f1ea', '#f2b134', '#c62828', '#3c8d3a'][Math.floor(r() * 5)] });
    for (let x = -(W - 2.4) / 2; x <= (W - 2.4) / 2 + 0.01; x += 0.75) { ik.stool(x, kz - 0.62, { h: 0.7, color: '#1c1c1f' }); if (r() < 0.45) guest(ik, T, x, kz - 0.62, 0, 'stand'); }
    ik.npc(-0.6, kz + 0.75, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff }); if (W > 6) ik.npc(1.2, z1 - 1.25, { ry: PI, pose: 'serve' });
    menu(ik, T, 0, H - 1.25, z1 - 0.1, Math.min(2.8, W - 1.8), 0.95);
  } else {
    // kitchen pass at the back: a wall with a long hatch, warm light behind
    ik.wall('plaster', x0, kz, x1, kz, 0, H, { thick: 0.15, color: '#e9e2d6', openings: [{ at: 0.6, w: Math.min(2.6, W - 2.6), y0: 1.05, y1: 1.6, glass: null }, { at: W - 1.4, w: 0.9, y0: 0, y1: 2.2 }] });
    ik.box('glow', x0 + 0.5, 0.2, z1 - 0.15, x1 - 0.5, 2.6, z1 - 0.1, { color: GLOW('#ffe0b0', 0.9) });
    ik.box('steel', x0 + 0.6, 1.02, kz - 0.25, x0 + 0.6 + Math.min(2.6, W - 2.6), 1.06, kz + 0.1, { color: '#cfd3d6' });
    menu(ik, T, (x0 + x1) / 2 + 0.6, 2.35, kz - 0.09, Math.min(2.6, W - 1.8), 0.9);
    ik.npc(x0 + 1.6, kz + 1.1, { ry: PI, pose: 'serve' });
    F.bell(ik, x0 + 0.9, 1.06, kz - 0.1, { sx: x0 + 0.9, sz: kz - 0.75, lines: ['Ding! "Order up!"', 'Ding! A cook glares at you through the hatch.', 'Ding ding! "That bell is for the SERVERS."', 'The cook has hidden the bell. No, wait, there it is. Ding.'] });
  }
  // host stand by the door: takeout orders, a tip jar, and (where it fits) a bowl of fortune cookies
  const hx = x1 - 0.8;
  ik.boxC('wood', hx, 0, 1.4, 0.6, 1.1, 0.45, { color: '#5b3a24', collide: true });
  ik.npc(hx, 1.95, { ry: PI, pose: 'stand', name: barSeat ? 'Host' : tk.who, say: barSeat ? ['Sit anywhere at the counter.', 'Takeout? Order right here.'] : tk.staff });
  F.order(ik, hx - 0.9, 1.4, items(T), { at: [hx - 0.1, 1.11, 1.4], title: T.name, lines: WIT.diner, fl, label: 'Order takeout at the host stand', r: 1.1 });
  if (asianish) F.fortune(ik, hx + 0.15, 1.1, 1.32, { sx: hx - 0.2, sz: 0.75 }); else F.tipJar(ik, hx + 0.15, 1.1, 1.32, { sx: hx - 0.2, sz: 0.75, ry: PI });
  // dining room
  const zEnd = kz - (barSeat ? 1.9 : 1.0), booths = W > 6.5 && !buffet;
  if (buffet) {
    // a buffet line (or the hot-pot fridge wall) down the right wall, round tables for groups
    const bz0 = 3.0, bz1 = Math.max(bz0 + 1.6, zEnd - 0.4);
    if (fl === 'hotpot') { for (let z = bz0 + 0.45; z < bz1; z += 0.9) ik.fridge(x0 + 0.4, z, 0.85, PI / 2); F.quip(ik, 'hotpotbar', x0 + 1.3, (bz0 + bz1) / 2, 'Fill a bowl from the fridge wall', ['Noodles, more noodles, a token vegetable, and fish balls. Perfectly balanced.', 'You add lotus root because it looks cool. Good instinct.', 'The bowl is now heavier than your backpack. It is by weight. Uh oh.', 'Tofu skin, enoki, lamb. You are basically a chef.'], { title: 'Build your bowl', first: 4, key: 'hotpot', why: 'Bowl architect' }); }
    else { ik.box('steel', x0 + 0.1, 0, bz0, x0 + 0.75, 0.9, bz1, { color: '#b9bdc2', collide: true }); ik.box('glass', x0 + 0.1, 1.25, bz0, x0 + 0.8, 1.28, bz1, {}); ik.box('glow', x0 + 0.12, 1.22, bz0 + 0.1, x0 + 0.7, 1.24, bz1 - 0.1, { color: GLOW('#ffb46a', 1.2) });
      for (let z = bz0 + 0.3; z < bz1 - 0.2; z += 0.5) { ik.boxC('steel', x0 + 0.42, 0.9, z, 0.5, 0.06, 0.4, { color: '#d5d8dc' }); ik.boxC('matte', x0 + 0.42, 0.95, z, 0.44, 0.02, 0.34, { color: ['#c98a45', '#b5562a', '#f2d16b', '#3c8d3a', '#e9765a', '#f4f1ea'][Math.floor(r() * 6)] }); }
      F.quip(ik, 'buffet', x0 + 1.35, (bz0 + bz1) / 2, 'Load a plate at the buffet', [(g, n) => `Plate ${n}. A tasteful sampler.`, (g, n) => `Plate ${n}. The structural engineering on this one is impressive.`, (g, n) => `Plate ${n}. The buffet manager is watching you now.`, (g, n) => `Plate ${n}. You have gone back for "just dessert". It is not just dessert.`, (g, n) => `Plate ${n}. You and the buffet have reached an understanding.`], { title: 'Buffet', first: 4, key: 'buffet', why: 'All you can eat' }); }
    for (let z = 3.2; z < zEnd - 0.6; z += 2.3) for (let x = x0 + 2.6; x < x1 - 1.6; x += 2.4) {
      ik.roundTable(x, z, 0.62, { top: 'wood', topColor: tc }); ik.cyl(fl === 'hotpot' ? 'steel' : 'glass', x, 0.75, z, 0.26, fl === 'hotpot' ? 0.2 : 0.26, fl === 'hotpot' ? 0.12 : 0.02, { color: fl === 'hotpot' ? '#8a8f94' : '#cfe3ea', seg: 18 });
      if (fl === 'hotpot') ik.cyl('glow', x, 0.865, z, 0.22, 0.22, 0.008, { color: GLOW('#c0392b', 1.3), seg: 18 });
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, cx = x + Math.cos(a) * 0.95, cz2 = z + Math.sin(a) * 0.95; ik.chair(cx, cz2, Math.atan2(x - cx, z - cz2), { mat: 'wood', color: '#5b3a24', leg: 'wood', legColor: '#5b3a24' }); if (r() < 0.45) guest(ik, T, cx, cz2, Math.atan2(x - cx, z - cz2)); }
    }
  } else {
    if (booths) for (let z = 2.9; z < zEnd - 0.4; z += 1.8) {
      const bx = x0 + 0.55;
      ik.table(bx, z, 0.75, 0.9, { top: 'wood', topColor: '#8a5a36', leg: 'metal' });
      ik.booth(bx, z - 0.72, 1.0, 0, { color: '#7a1f2b' }); ik.booth(bx, z + 0.72, 1.0, PI, { color: '#7a1f2b' });
      if (r() < 0.6) guest(ik, T, bx, z - 0.7, 0); if (r() < 0.4) ik.npc(bx, z + 0.7, { ry: PI, pose: 'sit' });
      if (r() < 0.7) tableTop(ik, bx, 0.75, z, fl, r);
    }
    const xa = booths ? x0 + 2.0 : x0 + 1.0;
    for (let z = 2.9; z < zEnd; z += 2.0) for (let x = xa; x < x1 - (z < 3.4 ? 1.9 : 0.8); x += 2.1) {
      if (Math.abs(x) < 0.8 && z < 3) continue;
      ik.table(x, z, 0.8, 0.8, { top: 'wood', topColor: tc, leg: 'metal', legColor: '#2b2d30' });
      ik.chair(x, z - 0.58, 0, { mat: 'wood', color: '#5b3a24', leg: 'wood', legColor: '#5b3a24' }); ik.chair(x, z + 0.58, PI, { mat: 'wood', color: '#5b3a24', leg: 'wood', legColor: '#5b3a24' });
      if (r() < 0.45) { guest(ik, T, x, z - 0.58, 0); tableTop(ik, x, 0.75, z - 0.18, fl, r); }
      else for (const dz of [-0.22, 0.22]) ik.cyl('matte', x, 0.75, z + dz, 0.12, 0.12, 0.012, { color: '#f4f1ea', seg: 18 });
    }
  }
  if (!barSeat && !buffet) ik.npc(0, kz - 1.0, { pose: 'walk', path: [[x0 + 1.4, kz - 0.9], [x1 - 1.2, kz - 0.9], [x1 - 1.2, 2.6], [x0 + 1.4, 2.6]], speed: 0.9, name: 'Server', say: ['I\'ll be right with you!', 'Can I get you started with something to drink?', ...tk.staff] });
  if (asianish) for (let x = x0 + 1; x < x1 - 0.5; x += 1.5) ik.pendant(x, H, 1.2, { shade: '#b5302a', r: 0.18, drop: 0.6, k: 3 });
  if (fl === 'breakfast') F.quip(ik, 'coffeepot', 0, kz - 0.9, 'Ask for a coffee refill', [(g, n) => `Refill ${n}. Bottomless means bottomless.`, (g, n) => `Refill ${n}. Your hands have started to vibrate slightly.`, (g, n) => `Refill ${n}. You can hear colours now. The server tops you off anyway.`], { title: 'Bottomless coffee', first: 3, key: 'refill', why: 'Caffeinated', r: 1.0 });
  // restroom and kitchen doors: in the back corners of the dining room
  restroom(ik, T, x0, 1.3, PI / 2);
  if (barSeat) backroom(ik, T, x1, kz + 1.2, -PI / 2, x1 - 0.5, kz - 0.6, 'KITCHEN'); else F.quip(ik, 'backroom', x1 - 0.95, kz - 0.5, 'Peek into the kitchen', BACK.diner, { title: T.name, r: 0.9, first: 3, key: 'backroom', why: 'Nosy' });
  ik.plant(x0 + 0.45, 0.5);
}

// ---------------------------------------------------------------------------------------------- bars
function bar(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const bottles = (xa, za, xb, zb, alongZ) => {     // lit shelves of bottles on a wall
    for (let k = 0; k < 3; k++) {
      const y = 1.25 + k * 0.42;
      if (alongZ) ik.box('glow', Math.min(xa, xb), y - 0.02, za, Math.max(xa, xb), y, zb, { color: GLOW('#ffb46a', 1.6) }); else ik.box('glow', xa, y - 0.02, Math.min(za, zb), xb, y, Math.max(za, zb), { color: GLOW('#ffb46a', 1.6) });
      const a = alongZ ? za : xa, b = alongZ ? zb : xb, mid = alongZ ? (xa + xb) / 2 : (za + zb) / 2;
      for (let u = a + 0.1; u < b - 0.1; u += 0.11 + r() * 0.05) {
        const hb = 0.18 + r() * 0.08, c = ['#6a3d12', '#2f6b34', '#b9d6dc', '#7a1c12', '#c9a04a', '#3a2a1a'][Math.floor(r() * 6)], px = alongZ ? mid : u, pz = alongZ ? u : mid;
        ik.cyl('plastic', px, y, pz, 0.036, 0.036, hb, { color: c, seg: 8 }); ik.cyl('plastic', px, y + hb, pz, 0.012, 0.036, 0.04, { color: c, seg: 8 }); ik.cyl('plastic', px, y + hb + 0.04, pz, 0.012, 0.012, 0.07, { color: c, seg: 6 });
      }
    }
  };
  const order = (sx, sz, at) => F.order(ik, sx, sz, BAR_ORDER, { at, title: T.name, lines: WIT.bar, fl });
  const m = v === 2 ? -1 : 1;                      // which side wall the bar is on (v2: the right)
  if (v === 1 && W >= 5.5) {
    // the bar across the back, a pool table in the middle of the room
    const bz = z1 - 1.7, bw = W - 1.8;
    ik.counter(0, bz, bw, 0, { body: 'wood', bodyColor: '#3b2416', top: 'wood', topColor: '#5b3a24', h: 1.08, d: 0.7, register: false });
    for (let x = -bw / 2 + 0.4; x < bw / 2 - 0.2; x += 0.75) { ik.stool(x, bz - 0.7, { color: '#1c1c1f' }); if (r() < 0.4) guest(ik, T, x, bz - 0.7, 0, 'sit'); }
    ik.box('wood', -bw / 2, 0, z1 - 0.5, bw / 2, 0.95, z1 - 0.07, { color: '#2b1b12', collide: true }); bottles(-bw / 2 + 0.1, z1 - 0.45, bw / 2 - 0.1, z1 - 0.12, false);
    for (const x of [-bw / 4, bw / 4]) ik.screen('scores', x, 2.75, z1 - 0.1, 1.2, 0.68, { ry: PI });
    ik.npc(0.4, bz + 0.75, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
    order(-0.5, bz - 0.95, [-0.5, 1.09, bz - 0.05]); F.tipJar(ik, bw / 2 - 0.3, 1.08, bz - 0.1, { sx: bw / 2 - 0.3, sz: bz - 0.85 });
    // pool table
    const pz = clamp(D * 0.42, 3.4, bz - 3.0);
    if (bz - 3.0 >= 3.4) { ik.box('wood', -0.75, 0.55, pz - 1.3, 0.75, 0.82, pz + 1.3, { color: '#3b2416' }); ik.box('fabric', -0.65, 0.82, pz - 1.2, 0.65, 0.83, pz + 1.2, { color: '#1f6f3a' }); for (const [lx, lz] of [[-0.65, -1.2], [0.65, -1.2], [0.65, 1.2], [-0.65, 1.2]]) ik.boxC('wood', lx, 0, pz + lz, 0.12, 0.55, 0.12, { color: '#2b1b12' });
      ik.solidBox(-0.75, pz - 1.3, 0.75, pz + 1.3, 0, 0.85);
      for (let i = 0; i < 9; i++) ik.geo('plastic', new THREE.SphereGeometry(0.029, 8, 6), -0.4 + r() * 0.8, 0.86, pz - 0.9 + r() * 1.8, { color: ['#f2c94c', '#1f63c6', '#c62828', '#5b3a7a', '#ff5f05', '#2f6b34', '#7a1f2b', '#111111', '#f4f1ea'][i] });
      ik.pendant(0, H, pz, { drop: H - 1.9, shade: '#1f6f3a', r: 0.3, k: 5 });
      F.quip(ik, 'pool', 1.35, pz, 'Take a shot at the pool table', ['You sink the 3 ball. Then, in a separate and unrelated event, the cue ball.', 'A clean break! Nothing goes in, but it LOOKED professional.', 'Corner pocket, just like you called. Nobody heard you call it.', 'The 8 ball drops early. You declare it "practice".', 'Bank shot off two rails and in. You will be telling this story for a week.'], { title: 'Pool', first: 5, key: 'pool', why: 'Pool shark', snd: ['tick'] }); }
    for (const sd of [-1, 1]) for (let z = 2.4; z < bz - 2.2; z += 2.2) { const x = sd * (W / 2 - 0.9); ik.roundTable(x, z, 0.4, { h: 1.05, top: 'wood', topColor: '#4a2f1e', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(x, z - 0.6, { h: 0.78 }); ik.stool(x, z + 0.6, { h: 0.78 }); if (r() < 0.5) ik.npc(x, z - 0.6, { ry: 0, pose: 'stand' }); }
    F.darts(ik, x0 + 0.03, 1.7, Math.min(D - 4.2, 5.2), PI / 2, {}); F.jukebox(ik, x1 - 0.42, Math.min(D - 4.4, 5.0), -PI / 2, {});
    restroom(ik, T, x1, 1.25, -PI / 2); backroom(ik, T, x0, z1 - 1.0, PI / 2, x0 + 0.5, bz - 0.8);
  } else {
    // the bar along one side wall, back bar with lit bottle shelves, TVs; high tops on the other side
    const xw = m * W / 2, bx = xw - m * 1.6, len = D - (v === 2 ? 5.4 : 3.6), ry = m > 0 ? PI / 2 : -PI / 2, za = 1.6;
    ik.counter(bx, za + len / 2, len, ry, { body: 'wood', bodyColor: '#3b2416', top: 'wood', topColor: '#5b3a24', h: 1.08, d: 0.7, register: false });
    for (let z = za + 0.4; z < za + len - 0.3; z += 0.75) ik.stool(bx - m * 0.7, z, { color: '#1c1c1f' });
    ik.box('wood', xw - m * 0.45, 0, za - 0.2, xw - m * 0.05, 0.95, za + len, { color: '#2b1b12', collide: true }); bottles(xw - m * 0.42, za - 0.1, xw - m * 0.1, za + len, true);
    for (const z of [2.5, Math.max(3.5, za + len - 1.5)]) ik.screen('scores', xw - m * 0.05, 2.75, z, 1.2, 0.68, { ry: -ry });
    if (fl === 'brewery') for (let i = 0; i < 3; i++) { const tx = -m * (W / 2 - 0.75), tzz = z1 - 1.0 - i * 1.3; ik.cyl('chrome', tx, 0.3, tzz, 0.5, 0.5, 1.7, { color: '#c9b27a', seg: 20, collide: true }); ik.geo('chrome', new THREE.SphereGeometry(0.5, 16, 8, 0, PI * 2, 0, PI / 2), tx, 2.0, tzz, { color: '#c9b27a', scale: [1, 0.5, 1] }); for (let k = 0; k < 3; k++) ik.tube('steel', [tx + Math.cos(k * 2.1) * 0.4, 0, tzz + Math.sin(k * 2.1) * 0.4], [tx + Math.cos(k * 2.1) * 0.4, 0.3, tzz + Math.sin(k * 2.1) * 0.4], 0.03); }
    ik.npc(xw - m * 0.95, za + len / 2, { ry: -ry, pose: 'serve', name: tk.who, say: tk.staff });
    for (let z = za + 0.4; z < za + len - 0.5; z += 1.5) if (r() < 0.6) guest(ik, T, bx - m * 0.7, z, ry, 'sit');
    order(bx - m * 1.0, za + len / 2 + 0.7, [bx - m * 0.05, 1.09, za + len / 2 + 0.7]); F.tipJar(ik, bx - m * 0.1, 1.08, za + 0.3, { ry: -ry, sx: bx - m * 0.9, sz: za + 0.3 });
    const hx = -m * (W / 2 - 1.0), zb = v === 2 ? z1 - 4.4 : fl === 'brewery' ? z1 - 4.6 : D - 1.2;
    for (let z = 2.2; z < zb; z += 1.8) { if (Math.abs(z - 4.0) < 0.9) continue; ik.roundTable(hx, z, 0.4, { h: 1.05, top: 'wood', topColor: '#4a2f1e', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(hx - 0.6, z, { h: 0.78 }); ik.stool(hx + 0.6, z, { h: 0.78 }); if (r() < 0.5) ik.npc(hx + m * 0.6, z, { ry: -ry, pose: 'stand' }); }
    F.darts(ik, -m * (W / 2 - 0.03), 1.7, 4.0, ry, { d: 1.5 });
    if (v === 2) {
      // a little stage and a dance floor at the back: karaoke night
      ik.box('wood', -W / 2 + 0.3, 0, z1 - 1.6, W / 2 - 0.3, 0.25, z1 - 0.08, { color: '#2b1b12' }); ik.floorZone([[-W / 2 + 0.3, z1 - 1.6], [W / 2 - 0.3, z1 - 1.6], [W / 2 - 0.3, z1 - 0.08], [-W / 2 + 0.3, z1 - 0.08]], 0.25);
      ik.tube('metal', [0, 0.25, z1 - 1.0], [0, 1.6, z1 - 1.0], 0.012, 6); ik.geo('matte', new THREE.SphereGeometry(0.04, 8, 6), 0, 1.63, z1 - 1.0, { color: '#c9c9c9' });
      for (const sx of [-1, 1]) ik.boxC('matte', sx * (W / 2 - 0.8), 0.25, z1 - 0.5, 0.5, 0.9, 0.4, { color: '#151515' });
      ik.screen('scores', 0, 2.5, z1 - 0.1, 1.4, 0.75, { ry: PI });
      const tiles = []; for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ color: '#ff5fa2' })); t.rotation.x = -PI / 2; t.position.set(-1 + (i % 3), 0.012, z1 - 3.6 + Math.floor(i / 3)); ik.root.add(t); tiles.push(t); }
      const DC = ['#ff5fa2', '#7fd0ff', '#ffd24a', '#ff5f05', '#9b6bff', '#3fd16a'].map(c => new THREE.Color(c));
      ik.onUpdate((dt, t) => tiles.forEach((tl, i) => tl.material.color.copy(DC[(i + Math.floor(t * 2)) % 6]).multiplyScalar(0.9 + 0.5 * Math.sin(t * 6 + i))));
      F.quip(ik, 'karaoke', 0, z1 - 1.0, 'Sing karaoke', ['You sing a power ballad. You hit the high note. The high note hits back.', 'A duet, solo. You do both voices. The bar is, against all odds, into it.', 'You pick a song with a three-minute guitar solo. You air-guitar all of it.', 'Crowd goes wild. (Two people clap, one whistles, the bartender nods. Wild.)', 'You forget the second verse and hum with total confidence.'], { title: 'Karaoke night', first: 8, key: 'karaoke', why: 'Rock star', r: 1.3, then: (g) => F.tune(g, [392, 440, 494, 587, 659, 587], 160) });
      F.jukebox(ik, -m * (W / 2 - 0.45), z1 - 2.4, ry, {});
    } else {
      F.jukebox(ik, 0.2 * m, z1 - 0.45, PI, {});
      if (W >= 6.5 && fl !== 'brewery') F.arcade(ik, -m * (W / 2 - 0.5), z1 - 0.9, ry, { color: '#7a1f2b' });
    }
    restroom(ik, T, -m * W / 2, 1.2, ry); backroom(ik, T, xw, za + len + 0.8 > z1 - 0.6 ? z1 - 0.7 : za + len + 0.8, -ry, bx - m * 0.4, Math.min(z1 - 1.0, za + len + 0.8));
  }
  ik.text(T.name, (v === 1 && W >= 5.5 ? 1 : -m) * (W / 2 - 0.04), 2.45, v === 1 && W >= 5.5 ? 3.2 : 2.2, { w: Math.min(3, D - 2), h: 0.5, ry: (v === 1 && W >= 5.5 ? 1 : -m) > 0 ? -PI / 2 : PI / 2, bg: null, fg: '#ff5fa2', glow: 3.2, weight: 800, font: '"Brush Script MT", "Segoe Script", cursive' });
}

// ---------------------------------------------------------------------------------------------- shops
function bike(ik, x, z) {
  for (const dz of [-0.52, 0.52]) ik.geo('matte', new THREE.TorusGeometry(0.33, 0.025, 6, 20), x, 0.35, z + dz, { ry: PI / 2, color: '#151515' });
  ik.tube('metal', [x, 0.35, z - 0.52], [x, 0.85, z - 0.15], 0.02); ik.tube('metal', [x, 0.36, z - 0.05], [x, 0.85, z - 0.15], 0.02);
  ik.tube('metal', [x, 0.85, z - 0.15], [x, 0.9, z + 0.38], 0.02); ik.tube('metal', [x, 0.36, z - 0.05], [x, 0.9, z + 0.38], 0.02); ik.tube('metal', [x, 0.9, z + 0.38], [x, 0.35, z + 0.52], 0.016);
  ik.boxC('matte', x, 0.88, z - 0.2, 0.1, 0.04, 0.22, { color: '#1c1c1f' });
}
function rack(ik, x, z, r) {      // a round clothes rack
  ik.cyl('chrome', x, 0, z, 0.02, 0.02, 1.5, { seg: 6 }); ik.cyl('chrome', x, 0, z, 0.25, 0.28, 0.02, { seg: 12 });
  ik.geo('chrome', new THREE.TorusGeometry(0.5, 0.012, 5, 20).rotateX(PI / 2), x, 1.5, z, {});
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; ik.boxC('fabric', x + Math.cos(a) * 0.5, 0.78, z + Math.sin(a) * 0.5, 0.36, 0.68, 0.035, { ry: -a + PI / 2, color: ['#13294b', '#ff5f05', '#f4ead8', '#1c1c1f', '#7a1f2b', '#9cc4e4'][Math.floor(r() * 6)] }); }
  ik.solidCircle(x, z, 0.55, 0, 1.5);
}
function mannequin(ik, x, z, c) {
  ik.cyl('matte', x, 0, z, 0.16, 0.18, 0.03, { color: '#c9c9c9', seg: 12 }); ik.cyl('matte', x, 0.03, z, 0.02, 0.02, 0.8, { color: '#c9c9c9', seg: 6 });
  ik.cyl('fabric', x, 0.83, z, 0.17, 0.13, 0.55, { color: c, seg: 12 }); ik.geo('matte', new THREE.SphereGeometry(0.1, 10, 8), x, 1.52, z, { color: '#e8e4dc', scale: [0.9, 1.15, 0.95] });
  ik.solidCircle(x, z, 0.2, 0, 1.6);
}
function glassCase(ik, x, z, w, d, r) {
  ik.boxC('wood', x, 0, z, w, 0.7, d, { color: '#2b1b12', collide: [0, 1.05] }); ik.boxC('glass', x, 0.7, z, w, 0.35, d, {}); ik.boxC('glow', x, 0.705, z, w - 0.06, 0.006, d - 0.06, { color: GLOW('#fff6ea', 1.2) });
  for (let i = 0; i < Math.floor(w / 0.2); i++) ik.geo('chrome', new THREE.TorusGeometry(0.022, 0.007, 5, 10).rotateX(PI / 2), x - w / 2 + 0.12 + i * 0.2, 0.74, z + (r() - 0.5) * (d - 0.2), { color: ['#f2c94c', '#d9d9d9', '#f2c94c', '#e6a8a0'][i % 4] });
}
function store(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const kind = { books: 'books', apparel: 'clothes', tech: 'boxes', hardware: 'boxes', games: 'books', music: 'books', smoke: 'boxes' }[fl] || (r() < 0.5 ? 'clothes' : 'boxes');
  const frame = fl === 'books' || fl === 'music' || fl === 'jewelry' ? '#6b4a2f' : fl === 'tech' || fl === 'games' ? '#2b2d30' : '#e7e5e0';
  const backTill = v === 1 && W >= 5.5, soft = fl === 'florist' || fl === 'furniture' || fl === 'jewelry';
  const zEnd = z1 - (backTill ? 3.4 : 1.6);
  // wall shelving down both sides (boutiques keep the left wall for a feature display)
  for (const sd of [-1, 1]) { if ((v === 2 || soft) && sd > 0) continue; for (let z = sd > 0 ? 3.2 : 1.6; z + 1.8 <= z1 - 0.9; z += 1.9) ik.shelf(sd * (W / 2 - 0.25), z + 0.9, 1.8, sd > 0 ? -PI / 2 : PI / 2, { kind: fl === 'florist' ? 'boxes' : kind, h: 2.1, frame }); }
  if (v === 2 || soft) { ik.box('wood', x1 - 0.06, 0.6, 3.4, x1 - 0.02, 2.6, Math.min(z1 - 1.5, 8), { color: T.accent }); ik.text(fl === 'apparel' ? 'NEW ARRIVALS' : T.name.toUpperCase().slice(0, 20), x1 - 0.07, 2.2, (3.4 + Math.min(z1 - 1.5, 8)) / 2, { w: Math.min(3, z1 - 5.5), h: 0.4, ry: -PI / 2, bg: null, fg: '#ffffff' }); for (let z = 3.9; z < Math.min(z1 - 1.8, 7.6); z += 1.2) {
      if (kind === 'clothes' && !soft) mannequin(ik, x1 - 0.45, z, ['#ff5f05', '#13294b', '#f4ead8', '#7a1f2b'][Math.floor(r() * 4)]);
      else { ik.boxC('wood', x1 - 0.4, 0, z, 0.5, 0.75, 0.5, { color: '#e7e5e0', collide: [0, 0.75] });
        if (fl === 'florist') { ik.cyl('plastic', x1 - 0.4, 0.75, z, 0.11, 0.08, 0.24, { color: '#f4f1ea', seg: 10 }); for (let k = 0; k < 6; k++) ik.geo('matte', new THREE.SphereGeometry(0.07, 7, 5), x1 - 0.4 + Math.cos(k) * 0.1, 1.08 + (k % 3) * 0.06, z + Math.sin(k) * 0.1, { color: ['#e86a92', '#f2d16b', '#ffffff', '#c0392b', '#b98ad6'][Math.floor(r() * 5)] }); ik.cyl('matte', x1 - 0.4, 0.99, z, 0.05, 0.05, 0.1, { color: '#3d7a3a', seg: 6 }); }
        else if (fl === 'jewelry') { ik.boxC('glass', x1 - 0.4, 0.75, z, 0.44, 0.3, 0.44, {}); ik.geo('metal', new THREE.TorusGeometry(0.05, 0.012, 6, 14), x1 - 0.4, 0.84, z, { color: '#e8c35a' }); }
        else ik.cyl('plastic', x1 - 0.4, 0.75, z, 0.1, 0.14, 0.34, { color: ['#c9d6df', '#e9a25f', '#f4ead8', '#7a9a8a'][Math.floor(r() * 4)], seg: 12 }); } } }
  // the middle of the floor, by kind
  const rows = []; for (let z = 3.0; z < zEnd - 0.6; z += 2.3) rows.push(z);
  const cw = Math.min(1.8, W - 3.4), xs = W > 10 ? [-W / 4, 0, W / 4] : W > 7.5 ? [-1.5, 1.5] : [0];
  if (W > 5.2) rows.forEach((z, i) => { for (const x of xs) {
    if (fl === 'bikes') { for (let k = -1; k <= 1; k++) bike(ik, x + k * 0.55, z); ik.solidBox(x - 0.8, z - 0.6, x + 0.8, z + 0.6, 0, 1); }
    else if (fl === 'florist') { for (let k = 0; k < 6; k++) { const bx = x - 0.5 + (k % 3) * 0.5, bz = z - 0.25 + Math.floor(k / 3) * 0.5; ik.cyl('steel', bx, 0, bz, 0.16, 0.13, 0.45, { color: '#8a8f94', seg: 10 }); for (let f = 0; f < 5; f++) ik.geo('matte', new THREE.SphereGeometry(0.07, 7, 5), bx + (r() - 0.5) * 0.22, 0.62 + r() * 0.2, bz + (r() - 0.5) * 0.22, { color: ['#e9415b', '#f2c94c', '#f4f1ea', '#b06bd6', '#ff8a3a', '#f6a8c0'][(k + f) % 6] }); ik.cyl('matte', bx, 0.45, bz, 0.1, 0.12, 0.14, { color: '#2f6b34', seg: 8 }); } ik.solidBox(x - 0.75, z - 0.5, x + 0.75, z + 0.5, 0, 0.9); }
    else if (fl === 'furniture') { if (i % 2 === 0) { ik.sofa(x, z, 1.8, PI, { color: ['#5b6470', '#7a1f2b', '#2f5d3a', '#c9b79a'][Math.floor(r() * 4)] }); if (Math.abs(x) > 0.9 || z > 3.6) ik.roundTable(x, z - 0.95, 0.35, { h: 0.42, top: 'wood', topColor: '#5b3a24' }); } else { ik.boxC('wood', x, 0, z, 1.5, 0.3, 1.9, { color: '#5b3a24', collide: [0, 0.6] }); ik.boxC('fabric', x, 0.3, z, 1.45, 0.22, 1.85, { color: '#f4f1ea' }); ik.boxC('fabric', x, 0.52, z + 0.7, 1.2, 0.1, 0.35, { color: '#9cc4e4' }); ik.boxC('wood', x, 0, z + 0.98, 1.5, 0.95, 0.06, { color: '#5b3a24' }); } }
    else if (fl === 'jewelry') glassCase(ik, x, z, Math.max(1.2, cw), 0.6, r);
    else if (fl === 'tech') { ik.table(x, z, cw, 0.9, { top: 'wood', topColor: '#e8e3d8', h: 0.9 }); for (let k = 0; k < 4; k++) { const px = x - cw / 2 + 0.25 + k * (cw - 0.5) / 3; ik.boxC('metal', px, 0.9, z, 0.2, 0.012, 0.3, { color: '#2b2d30' }); ik.screen(['web', 'code', 'slides', 'web'][k], px, 1.02, z + 0.12, 0.3, 0.2, { ry: PI, seed: k }); } }
    else if (backTill && kind !== 'clothes') { ik.shelf(x - 0.24, z, 1.9, -PI / 2, { kind, h: 1.5, levels: 4, frame }); ik.shelf(x + 0.24, z, 1.9, PI / 2, { kind, h: 1.5, levels: 4, frame, collide: false }); }
    else if (v === 2 && kind === 'clothes') rack(ik, x, z, r);
    else { ik.table(x, z, cw, 1.0, { top: 'wood', topColor: '#c9b79a', h: 0.82 }); for (let k = 0; k < 8; k++) ik.boxC(kind === 'books' ? 'plastic' : 'fabric', x - cw / 2 + 0.3 + (k % 4) * (cw - 0.6) / 3, 0.82, z - 0.25 + Math.floor(k / 4) * 0.5, 0.3, 0.04 + r() * 0.06, 0.38, { color: ['#13294b', '#ff5f05', '#f4ead8', '#7a1f2b', '#2f5d3a'][k % 5] }); }
  } });
  // checkout: by the door, or across the back
  const goods = GOODS[fl] || GOODS.retail;
  if (backTill) {
    const bw = Math.min(3, W - 3.2);
    ik.counter(0, z1 - 1.5, bw, 0, { body: 'wood', bodyColor: '#3b3f46', top: 'wood', topColor: '#c9b79a' });
    ik.npc(-0.3, z1 - 0.8, { ry: PI, pose: 'stand', name: tk.who, say: tk.staff });
    F.order(ik, -0.3, z1 - 2.4, goods, { at: [-0.3, 1.06, z1 - 1.6], title: T.name, lines: WIT.store, fl, goods: true, label: 'Buy something at the register' });
  } else {
    ik.counter(x1 - 1.4, 1.6, 1.6, PI / 2, { body: 'wood', bodyColor: '#3b3f46', top: 'wood', topColor: '#c9b79a' });
    ik.npc(x1 - 0.7, 1.6, { ry: -PI / 2, pose: 'stand', name: tk.who, say: tk.staff });
    F.order(ik, x1 - 2.35, 1.75, goods, { at: [x1 - 1.45, 1.06, 1.25], title: T.name, lines: WIT.store, fl, goods: true, label: 'Buy something at the register' });
  }
  if (r() < 0.8) guest(ik, T, -W / 4, Math.min(z1 * 0.6, zEnd), PI / 2, 'stand');
  // something to do, by kind
  const fx = W > 5.2 ? Math.min(W / 2 - 1.5, 2.2) : 0, fz = rows.length ? rows[0] : 3.2;
  if (fl === 'bikes') F.quip(ik, 'bells', fx + 1.0, fz, 'Ring every bike bell in the row', ['Ding ding ding. The mechanic does not look up. They are used to this.', 'A beautiful chord of bike bells. Someone on Green Street moves out of the way by instinct.', 'You find the one bell that sounds like a sad duck. This is the one.'], { title: 'Bike bells', first: 3, key: 'bells', why: 'Ding ding', snd: ['bikeBell'] });
  else if (fl === 'music') { for (let i = 0; i < 4; i++) { const gz = 3.7 + i * 0.7; ik.boxC('wood', x1 - 0.1, 1.3, gz, 0.06, 0.45, 0.34, { color: ['#c9803a', '#1c1c1f', '#7a1f2b', '#e8c48a'][i] }); ik.boxC('wood', x1 - 0.1, 1.75, gz, 0.04, 0.6, 0.06, { color: '#5b3a24' }); }
    F.quip(ik, 'guitar', x1 - 1.0, 4.6, 'Strum a guitar off the wall', ['A perfect G chord. The clerk nods. You do not know a second chord.', 'You play the four chords. Every song ever written comes out.', 'It is out of tune. You play it confidently anyway.', 'You attempt a solo. The price tag swings accusingly.'], { title: 'Wall of guitars', first: 4, key: 'guitar', why: 'Rock on', then: (g, s, I, n) => F.tune(g, [[196, 247, 294, 392], [262, 330, 392, 523], [220, 277, 330, 440], [175, 220, 262, 349]][n % 4], 70) });
    F.quip(ik, 'crates', fx - 1.1, fz, 'Flip through the record crates', ['A live album recorded at a campus bar in 1987. The crowd noise is 40% of it.', 'Seventeen copies of the same Christmas album. As is tradition.', 'A marching band LP. You can almost hear halftime.', 'An unlabelled white sleeve. Mysterious. Three acorns well spent, someday.'], { title: 'Record crates', first: 2, key: 'crates', why: 'Crate digger' }); }
  else if (fl === 'games') F.quip(ik, 'd20', fx + 1.0, fz, 'Roll the giant twenty-sided die', [(g) => { const n = 1 + Math.floor(Math.random() * 20); if (n === 20 && F.first(g.interiors, 'shop.nat20')) F.give(g, 15, 'Natural 20'); return n === 20 ? 'NATURAL 20! The whole shop cheers. You pass your next exam (not legally binding).' : n === 1 ? 'A 1. Critical failure. You trip over nothing on the way out.' : `You rolled a ${n}. ${n >= 15 ? 'A solid hit.' : n >= 8 ? 'It will do.' : 'The dice gods are napping.'}`; }], { title: 'Giant d20', snd: ['tick'] });
  else if (fl === 'books') F.quip(ik, 'picks', fx + 1.0, fz, 'Read the staff picks', ['"A sweeping novel about a town surrounded by corn. I cried twice." - Dana', '"Technically a textbook. Reads like a thriller if you are behind in the class." - Raj', '"I have not finished it but the cover is gorgeous." - Mel', '"Buy this for the person who has every book. They do not have this one. Nobody does."'], { title: 'Staff picks', first: 2, key: 'picks', why: 'Well read' });
  else if (fl === 'florist') F.quip(ik, 'smell', fx + 1.0, fz, 'Smell the flowers', ['Roses. Classic. You briefly forget about your problem set.', 'Lilies. Your nose is now yellow. Worth it.', 'Eucalyptus. Your sinuses have never been this open.', 'Sunflowers do not smell like much, but they are trying their best.'], { title: 'Fresh flowers', first: 3, key: 'smell', why: 'Stop and smell the roses' });
  else if (fl === 'furniture') F.quip(ik, 'couch', fx + 1.2, fz, 'Test the display furniture', ['You sit. You sink. You may live here now.', 'A salesperson says "take your time". You take forty minutes.', 'The mattress is a nine out of ten. You ask about the student discount. There is no student discount.', 'It is a recliner. You recline. Finals feel very far away.'], { title: 'Showroom', first: 3, key: 'couch', why: 'Comfort tester' });
  else if (fl === 'jewelry') F.quip(ik, 'ring', fx + 1.0, fz, 'Try on something sparkly', ['A ring worth more than your tuition. You hand it back very, very carefully.', 'A watch that tells the time in four cities. None of them are Champaign.', 'A tiny gold acorn on a chain. The squirrels would approve.', 'It is stuck. It is stuck! ...It is off. Nobody saw that.'], { title: 'The display case', first: 3, key: 'ring', why: 'Fancy' });
  else if (fl === 'tech') F.quip(ik, 'demo', fx + 1.0, fz, 'Play with the demo phone', ['Forty-seven selfies of strangers in the camera roll. You add one.', 'Someone left a note open: "buy milk. call mom. drop CS 374?"', 'You set the wallpaper to a squirrel. Your work here is done.', 'The demo laptop is logged into nothing and still has nineteen tabs open.'], { title: 'Demo table', first: 2, key: 'demo', why: 'Early adopter' });
  else if (fl === 'hardware') F.quip(ik, 'keys', fx + 1.0, fz, 'Get a key cut', ['The machine shrieks for eight seconds. You now have a spare key to lose.', 'It works on the first try. This has never happened to anyone before.', 'You get a key with a tiny Block I on it. Extra fifty cents. Obviously worth it.'], { title: 'Key cutting', first: 2, key: 'keys', why: 'Handy', snd: ['blip', 1400, 0.5, 'sawtooth', 0.03] });
  else if (fl === 'smoke') F.quip(ik, 'glass', fx + 1.0, fz, 'Admire the hand-blown glass', ['A glass octopus the size of a fist. It costs more than your bike.', 'Swirls of orange and blue. Somebody knew their market.', 'A sign: "You break it, you bought it." You put your hands in your pockets.'], { title: 'The glass case' });
  else if (W >= 6 && T.q() < 0.6) F.claw(ik, x0 + 0.62, 0.62, 0, {});
  if (fl === 'apparel' || (kind === 'clothes' && !soft)) {      // fitting rooms at the back
    const fxr = backTill ? x0 + 1.6 : 0;
    for (const sx of [-0.55, 0.55]) { ik.box('wood', fxr + sx - 0.5, 0, z1 - 1.25, fxr + sx - 0.46, 2.1, z1 - 0.08, { color: '#e7e5e0' }); ik.box('fabric', fxr + sx - 0.4, 0.15, z1 - 1.22, fxr + sx + 0.4, 2.0, z1 - 1.19, { color: T.accent }); }
    ik.box('wood', fxr + 1.01, 0, z1 - 1.25, fxr + 1.05, 2.1, z1 - 0.08, { color: '#e7e5e0' }); ik.solidBox(fxr - 1.05, z1 - 1.25, fxr + 1.05, z1, 0, 2.1);
    ik.text('FITTING ROOMS', fxr, 2.3, z1 - 1.2, { w: 1.5, h: 0.2, ry: PI, bg: '#1c1c1f', fg: '#ffffff' });
    F.quip(ik, 'fitting', fxr, z1 - 1.9, 'Try something on', ['An orange hoodie, one size up. You look like a traffic cone. A confident traffic cone.', 'Jeans that fit perfectly. You check the price. You put them back, gently.', 'A vintage Illini jacket. You are now the coolest person in the mirror.', 'It looked better on the mannequin. The mannequin has no head, so that is saying something.', 'You try on a hat. It is a hat. You nod at yourself.'], { title: 'Fitting room', first: 4, key: 'fitting', why: 'New look' });
  }
  restroom(ik, T, x1 - 0.85, z1 - 0.06, PI, x1 - 0.85, z1 - (backTill ? 0.9 : 0.8)); backroom(ik, T, x0 + 0.85, z1 - 0.06, PI);
  ik.plant(x0 + 0.45, 0.55);
}

// ---------------------------------------------------------------------------------------------- groceries, pharmacies
function grocer(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T), ph = fl === 'pharmacy', kind = fl === 'liquor' ? 'drinks' : 'grocery';
  // the back wall: fridges, or the pharmacy counter
  if (ph) { const pw = Math.min(W - 2.4, 5); ik.counter(0, z1 - 1.6, pw, 0, { body: 'plastic', bodyColor: '#f4f1ea', top: 'plastic', topColor: '#e3e1dc' }); for (let x = -pw / 2 + 0.5; x < pw / 2; x += 1.0) ik.shelf(x, z1 - 0.3, 0.95, PI, { kind: 'boxes', h: 2.0, frame: '#f4f1ea' });
    ik.npc(0.5, z1 - 0.95, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
    ik.boxC('plastic', -pw / 2 - 0.6, 0, z1 - 2.6, 0.6, 1.1, 0.6, { color: '#3b3f46', collide: true }); ik.boxC('glow', -pw / 2 - 0.6, 1.1, z1 - 2.6, 0.4, 0.25, 0.05, { color: GLOW('#7fd0ff', 1.3) }); ik.chair(-pw / 2 - 0.6, z1 - 3.3, 0, { color: '#4a4f57' });
    F.quip(ik, 'bp', -pw / 2 - 0.6, z1 - 3.3, 'Check your blood pressure', ['120 over midterms. The cuff recommends a nap.', 'The machine squeezes, thinks, and prints: "Have you tried fewer energy drinks?"', 'Normal! Suspiciously normal, for week fourteen.', 'It reads "ERR". Relatable.'], { title: 'Blood pressure machine', first: 3, key: 'bp', why: 'Heart healthy', snd: ['blip', 300, 0.4, 'sine', 0.05] });
  } else for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.85) ik.fridge(x, z1 - 0.45, 0.8, PI);
  // aisles; v2 has a deli counter down the right wall, v1 produce islands at the front
  const deli = v === 2 && !ph && W >= 7, xa = x0 + (deli ? 3.0 : 1.3), aisles = Math.max(1, Math.floor((x1 - 1.3 - xa) / 2.1) + 1);
  for (let i = 0; i < aisles; i++) {
    const x = aisles === 1 ? (xa + x1 - 1.3) / 2 : xa + (x1 - 1.3 - xa) * i / (aisles - 1);
    for (let z = 4.4; z < z1 - (ph ? 3.4 : 2.4); z += 2.0) { if (Math.abs(x - (x1 - 1.2)) < 0.9 && z < 3.6) continue; ik.shelf(x - 0.24, z, 1.9, -PI / 2, { kind, h: 1.6, levels: 4 }); ik.shelf(x + 0.24, z, 1.9, PI / 2, { kind, h: 1.6, levels: 4, collide: false }); }
  }
  if (deli) { const za = 3.4, zb = z1 - 2.2; ik.box('steel', x0 + 0.9, 0, za, x0 + 1.5, 0.9, zb, { color: '#d5d8dc', collide: true }); ik.box('glass', x0 + 0.9, 0.9, za, x0 + 1.5, 1.35, zb, {}); ik.box('glow', x0 + 0.95, 0.91, za + 0.05, x0 + 1.45, 0.92, zb - 0.05, { color: GLOW('#fff0e0', 1.2) });
    for (let z = za + 0.3; z < zb - 0.2; z += 0.4) ik.boxC('matte', x0 + 1.2, 0.93, z, 0.4, 0.1, 0.28, { color: ['#c0392b', '#e9a25f', '#f2d16b', '#f4f1ea', '#8a5a36'][Math.floor(r() * 5)] });
    ik.text('DELI & BAKERY', x0 + 0.04, H - 0.9, (za + zb) / 2, { w: Math.min(3.4, zb - za), h: 0.45, ry: PI / 2, bg: T.accent }); ik.npc(x0 + 0.45, (za + zb) / 2, { ry: PI / 2, pose: 'serve', name: 'Deli counter', say: ['Number 47? Number 47!', 'Half a pound of the good turkey? Coming up.', 'The cookies by the register are still warm. I am just saying.'] }); }
  if (v === 1 && !ph && fl !== 'liquor' && W >= 6) for (const px of W > 9 ? [-2.6, -0.2] : [-1.6]) { const pz = 2.7; ik.boxC('wood', x0 / 2 + px + 1.2, 0, pz, 1.5, 0.6, 1.0, { color: '#8a6a48', collide: [0, 0.95] });
    for (let k = 0; k < 24; k++) ik.geo('matte', new THREE.SphereGeometry(0.06, 7, 5), x0 / 2 + px + 0.6 + (k % 6) * 0.24, 0.66 + (k % 2) * 0.03, pz - 0.36 + Math.floor(k / 6) * 0.24, { color: [['#d9412b', '#d9412b', '#f2b134', '#f2b134'], ['#3d9a4a', '#3d9a4a', '#ff8a3a', '#ff8a3a']][px < -1 ? 0 : 1][Math.floor(k / 6)] }); }
  // checkouts by the door
  const lanes = T.big ? 3 : 1;
  for (let i = 0; i < lanes; i++) { const lx = x1 - 1.2 - i * 2.0; ik.counter(lx, 1.7, 1.6, PI / 2, { body: 'plastic', bodyColor: '#e3e1dc', top: 'steel' }); ik.npc(lx + 0.65, 1.7, { ry: -PI / 2, pose: 'serve', name: i ? 'Cashier' : tk.who, say: i ? ['Next in line!', 'Paper or plastic? Kidding. It is always plastic.'] : tk.staff }); ik.boxC('glow', lx, 2.2, 1.7, 0.3, 0.3, 0.06, { color: GLOW(i ? '#3fd16a' : '#ffb347', 1.5) }); ik.tube('metal', [lx, 1.05, 2.3], [lx, 2.2, 2.3], 0.012, 5); }
  F.order(ik, x1 - 2.15, 1.85, GOODS[fl] || GOODS.grocery, { at: [x1 - 1.25, 1.06, 1.3], title: T.name, lines: WIT.grocer, fl, goods: true, label: 'Buy something at the checkout' });
  ik.npc(0, 4, { pose: 'walk', path: [[x0 + 0.7, 3.3], [x0 + 0.7, z1 - 1.5], [x1 - 0.7, z1 - 1.5], [x1 - 0.7, 3.3]], speed: 0.7, name: 'Shopper', say: talk(T).guest });
  ik.text(ph ? 'PHARMACY' : fl === 'liquor' ? 'COLD DRINKS' : 'FRESH', 0, ph ? H - 1.35 : 2.32, z1 - (ph ? 0.12 : 0.95), { w: 2.4, h: 0.4, ry: PI, bg: T.accent });
  // by the door on the right: the ATM, free samples (groceries), a claw machine in the big ones
  F.atm(ik, x0 + 0.45, 0.4, 0, { color: T.accent });
  if (!ph && fl !== 'liquor') F.samples(ik, x0 + (W >= 6 ? 1.9 : 1.2), W >= 6 ? 1.6 : 2.6, {});
  if (T.big || (W >= 8 && T.q() < 0.5)) F.claw(ik, x0 + 0.62, 2.4, PI / 2, {});
  restroom(ik, T, x1, z1 - 1.7, -PI / 2); backroom(ik, T, x0, z1 - 1.7, PI / 2);
}

// ---------------------------------------------------------------------------------------------- salons, nails, spas, tattoo
const HAIRCUT = ['"The Freshman": too short on the sides. It will grow back by midterms.', '"The Engineer": practical, symmetrical, last updated in 2019.', '"The Alma Mater": arms out, bronze highlights. Timeless.', '"The Quad Day": windswept on one side only.', '"The Finals Week": you asked for a trim and got honesty.', '"The Chief of Staff": sharp enough to get an internship.', '"The Morrow Plot": do not touch it, do not shade it.', '"The Squirrel": bushy, confident, slightly chaotic. It works.'];
function salon(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const tattoo = fl === 'tattoo', nails = fl === 'nails', spa = fl === 'spa';
  // reception by the door, waiting chairs by the window
  ik.counter(x1 - 1.2, 1.7, 1.4, PI / 2, { body: 'wood', bodyColor: tattoo ? '#1c1c1f' : '#f4f1ea', top: 'marble' });
  ik.npc(x1 - 0.55, 1.7, { ry: -PI / 2, pose: 'stand', name: 'Front desk', say: tattoo ? ['Got a design in mind? Flash is on the wall.', 'Walk-ins after four.'] : ['Do you have an appointment?', 'It\'ll be about ten minutes.', ...tk.staff] });
  F.tipJar(ik, x1 - 1.25, 1.05, 2.2, { ry: -PI / 2, sx: x1 - 2.0, sz: 2.3 });
  for (let i = 0; i < 3; i++) { const cx = x0 + 0.6 + i * 0.6; if (cx > -0.8) break; ik.chair(cx, 0.9, 0, { color: '#2b2d30', mat: 'leather' }); if (i === 1 && r() < 0.7) guest(ik, T, cx, 0.9, 0, 'read'); }
  F.quip(ik, 'mags', x0 + 1.0, 1.6, 'Flip through a waiting-room magazine', ['"Illinois Corn Quarterly", winter issue. Riveting.', 'A celebrity magazine from four years ago. Everyone in it has since broken up.', 'The crossword is half done, in pen. Wrong, in pen.', '"40 Hairstyles for Spring". You dog-ear number 23. It is not your magazine.'], { title: 'Magazines', r: 1.0 });
  const zb = z1 - (v === 1 ? 2.2 : 1.0), both = (v === 1 || W > 8) && W >= 6 && !spa;
  let chair = null;
  if (spa) {
    // treatment rooms behind curtains, a trickle of water on the back wall
    for (let z = 3.6; z < z1 - 1.6; z += 2.4) { ik.box('fabric', x0 + 2.3, 0.1, z - 1.1, x0 + 2.34, 2.2, z + 1.1, { color: '#e6d2bd' }); ik.boxC('leather', x0 + 1.1, 0, z, 0.75, 0.7, 1.9, { color: '#f4f1ea', collide: true }); ik.boxC('fabric', x0 + 1.1, 0.7, z + 0.7, 0.4, 0.1, 0.3, { color: '#c9d3c2' }); for (let k = 0; k < 3; k++) ik.cyl('glow', x0 + 0.3, 0.9 + k * 0.01, z - 0.6 + k * 0.5, 0.03, 0.03, 0.08, { color: GLOW('#ffcf8a', 2), seg: 6 }); ik.boxC('wood', x0 + 0.3, 0, z, 0.35, 0.9, 1.4, { color: '#8a6a48' }); }
    const ww = Math.min(1.0, W / 2 - 1.5); ik.box('glow', -ww, 0.3, z1 - 0.1, ww, 2.6, z1 - 0.07, { color: GLOW('#9fd8e8', 0.9) }); ik.box('steel', -ww - 0.1, 0, z1 - 0.5, ww + 0.1, 0.3, z1 - 0.07, { color: '#5a6a70' });
    F.quip(ik, 'massage', x0 + 2.9, 3.6, 'Try the massage chair', ['The chair finds a knot labelled "group project". It gets to work.', 'Ten minutes later you have no bones. Wonderful.', 'It karate-chops your shoulders with surprising enthusiasm.', 'You fall asleep and wake up after the semester. (It was four minutes.)'], { title: 'Massage', first: 5, key: 'massage', why: 'Fully relaxed' });
    ik.sofa(x0 + 2.9, 4.4, 0.9, PI, { color: '#5a6a70', mat: 'leather', collide: true });
  } else if (nails && v !== 1) {
    // manicure tables in a row, pedicure thrones down the wall, a wall of polish
    for (let z = 3.2; z < zb - 0.4; z += 1.5) { ik.table(-0.2, z, 1.0, 0.5, { top: 'marble', h: 0.76 }); ik.boxC('glow', -0.2, 0.9, z, 0.2, 0.1, 0.2, { color: GLOW('#c9a0ff', 1.4) }); ik.chair(-0.2 - 0.0, z - 0.5, 0, { color: '#f6c9d8' }); ik.stool(-0.2, z + 0.5, { h: 0.5, color: '#2b2d30' }); if (r() < 0.6) { guest(ik, T, -0.2, z - 0.5, 0); ik.npc(-0.2, z + 0.55, { ry: PI, pose: 'sit' }); } }
    for (let z = 3.4; z < zb - 0.4; z += 1.3) { ik.boxC('leather', x0 + 0.6, 0.3, z, 0.9, 0.5, 0.8, { color: '#f4ead8', collide: [0, 1.2] }); ik.boxC('leather', x0 + 0.2, 0.8, z, 0.15, 0.7, 0.8, { color: '#f4ead8' }); ik.boxC('plastic', x0 + 1.3, 0, z, 0.5, 0.3, 0.6, { color: '#9cc4e4' }); }
    ik.text('', x1 - 0.04, 1.5, 4.4, { w: 1.8, h: 1.1, ry: -PI / 2, bg: '#f4f1ea', lines: [''], draw: (g, Wd, Hd) => { for (let i = 0; i < 60; i++) { g.fillStyle = `hsl(${(i * 37) % 360} ${55 + (i % 3) * 15}% ${45 + (i % 4) * 8}%)`; g.fillRect(Wd * (0.04 + (i % 12) * 0.078), Hd * (0.08 + Math.floor(i / 12) * 0.18), Wd * 0.05, Hd * 0.13); } } });
    F.quip(ik, 'polish', x1 - 0.9, 4.4, 'Pick a polish colour', ['"Illini Orange", with "Blue It" tips. Obviously.', '"Grainger at 3 a.m.": a deep, sleepless navy.', '"Morrow Plot": corn yellow with a subtle shimmer.', '"South Farms Sunset": pink, with notes of something else.', '"I Passed": a triumphant gold. Aspirational.'], { title: 'Wall of polish', first: 3, key: 'polish', why: 'Colour theory' });
  } else {
    // stations with mirrors down one wall (or both)
    for (const sd of both ? [-1, 1] : [-1]) for (let z = sd > 0 ? 3.6 : 3.0; z < zb; z += 1.8) {
      const xw = sd * W / 2, a = sd < 0 ? PI / 2 : -PI / 2;
      ik.text('', xw - sd * 0.04, 1.55, z, { w: 0.8, h: 1.1, ry: a, bg: '#b9c8d2', lines: [''] });          // mirror
      ik.boxC('wood', xw - sd * 0.25, 0, z, 0.4, 0.8, 0.9, { color: tattoo ? '#1c1c1f' : '#f4f1ea', collide: true });
      if (tattoo) ik.boxC('leather', xw - sd * 1.4, 0, z, 0.7, 0.7, 1.8, { color: '#1c1c1f', collide: true });
      else { ik.cyl('chrome', xw - sd * 1.15, 0, z, 0.25, 0.28, 0.06, { color: '#999' }); ik.cyl('chrome', xw - sd * 1.15, 0.06, z, 0.04, 0.04, 0.35); ik.officeChair(xw - sd * 1.15, z, -a, { color: '#1c1c1f' }); }
      if (!chair && !tattoo) chair = [xw - sd * 1.15, z];       // the first chair is kept free for you
      else if (r() < 0.6) { guest(ik, T, xw - sd * 1.15, z, -a); ik.npc(xw - sd * 1.75, z + 0.3, { ry: -a + 0.4 * sd, pose: 'serve', name: tk.who, say: tk.staff }); }
    }
    if (v === 1) { for (let x = x0 + 1.0; x < x1 - 2.0; x += 1.1) { ik.boxC('plastic', x, 0, z1 - 0.45, 0.6, 0.85, 0.6, { color: '#1c1c1f', collide: true }); ik.cyl('matte', x, 0.85, z1 - 0.45, 0.24, 0.18, 0.12, { color: '#f4f1ea', seg: 14 }); ik.chair(x, z1 - 1.15, 0, { color: '#2b2d30', mat: 'leather' }); } ik.text('SHAMPOO', x0 + 1.6, 2.4, z1 - 0.08, { w: 1.4, h: 0.3, ry: PI, bg: T.accent }); }
    if (tattoo) { for (let k = 0; k < 6; k++) ik.poster(x1 - 0.03, 1.4 + (k % 2) * 0.7, 3.6 + Math.floor(k / 2) * 0.8, 0.5, 0.6, -PI / 2, { colors: ['#f4ead8', ['#7a1f2b', '#13294b', '#2f5d3a'][k % 3], '#1c1c1f'] });
      F.quip(ik, 'tattoo', x1 - 1.0, 4.4, 'Get a temporary tattoo', ['A tiny squirrel holding an acorn, on your wrist. It washes off in a week. The memory will not.', '"MOM" in a heart, but the heart is a Block I.', 'An ear of corn, photorealistic, on your forearm. People will have questions.', 'The Alma Mater, arms out, across your shoulder. The artist is very proud of this one.', 'A barcode. It scans as "one (1) tired student".'], { title: 'Flash sheet', first: 5, key: 'tattoo', why: 'Inked (temporarily)', snd: ['blip', 220, 0.4, 'sawtooth', 0.03] }); }
  }
  if (chair) F.quip(ik, 'haircut', chair[0] + 0.7, chair[1], 'Sit down for a haircut', HAIRCUT.map(h => `Snip, snip, and... ${h}`), { title: 'The verdict', first: 5, key: 'haircut', why: 'Fresh cut', snd: ['chirp'], r: 1.1 });
  restroom(ik, T, x1 - 0.85, z1 - 0.06, PI); if (v === 1 || spa) backroom(ik, T, x1, z1 - 1.2, -PI / 2, x1 - 0.6, z1 - 1.7); else backroom(ik, T, x0 + 0.85, z1 - 0.06, PI);
  ik.plant(x1 - 0.45, 0.6);
}

// ---------------------------------------------------------------------------------------------- services
// Every service place has a front desk and a waiting corner; what is behind them depends on the kind of business.
const MAGS = ['"Illinois Corn Quarterly", winter issue. Riveting.', 'A news magazine from four years ago. The predictions did not age well.', 'The crossword is half done, in pen. Wrong, in pen.', 'A brochure: "So You Have Decided To Wait". You have.'];
function service(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  if (fl === 'laundry') return laundry(ik, T);
  const bank = fl === 'bank', zb = Math.min(4.2, z1 - 3.2);          // where the back zone starts
  // front desk on the left, waiting chairs on the right
  if (bank || fl === 'postal') {
    const lz = zb + 0.3;
    ik.counter(0, lz, W - 2.2, 0, { body: bank ? 'wood' : 'plastic', bodyColor: bank ? '#5b3a24' : '#e3e1dc', top: bank ? 'marble' : 'wood', topColor: '#c9b79a', register: false });
    ik.box('glass', -(W - 2.2) / 2, 1.05, lz - 0.02, (W - 2.2) / 2, 1.9, lz + 0.02, {});
    for (let x = -(W - 3.4) / 2; x <= (W - 3.4) / 2 + 0.01; x += 1.5) ik.npc(x, lz + 0.7, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
    for (const sx of [-1.2, 1.2]) for (const sz of [1.6, 2.9]) { if (Math.abs(sx) > W / 2 - 0.8) continue; ik.cyl('chrome', sx, 0, sz, 0.03, 0.03, 0.95, { color: '#c9a04a', seg: 8 }); ik.cyl('chrome', sx, 0, sz, 0.14, 0.15, 0.03, { color: '#c9a04a', seg: 10 }); }
    for (const sx of [-1.2, 1.2]) if (Math.abs(sx) <= W / 2 - 0.8) ik.tube('fabric', [sx, 0.9, 1.6], [sx, 0.9, 2.9], 0.02, 6, { color: '#7a1f2b' });
    F.bell(ik, 0.9, 1.05, lz - 0.15, { sx: 0.9, sz: lz - 0.8 });
  } else {
    ik.counter(x1 - 1.3, 2.1, 1.8, PI / 2, { body: 'wood', bodyColor: fl === 'law' || fl === 'finance' ? '#5b3a24' : '#e3e1dc', top: 'wood', topColor: '#c9b79a', register: false });
    ik.npc(x1 - 0.6, 2.1, { ry: -PI / 2, pose: 'type', name: tk.who, say: tk.staff });
    ik.boxC('plastic', x1 - 1.25, 1.05, 2.5, 0.04, 0.3, 0.5, { color: '#1c1c1f' });
    F.bell(ik, x1 - 1.35, 1.05, 1.5, { sx: x1 - 2.1, sz: 1.5 });
  }
  for (let z = 0.9; z < Math.min(3.0, zb - 0.6); z += 0.62) { ik.chair(x0 + 0.42, z, PI / 2, { color: '#4a4f57', mat: 'fabric' }); if (r() < 0.3) guest(ik, T, x0 + 0.42, z, PI / 2, 'read'); }
  ik.roundTable(Math.min(x0 + 1.25, -0.85), 1.9, 0.28, { h: 0.45, top: 'wood', topColor: '#5b3a24' }); for (let i = 0; i < 3; i++) ik.boxC('matte', Math.min(x0 + 1.25, -0.85) + (i - 1) * 0.1, 0.45 + i * 0.012, 1.9, 0.22, 0.012, 0.3, { ry: i * 0.5, color: ['#c62828', '#13294b', '#f2c94c'][i] });
  F.quip(ik, 'mags', Math.min(x0 + 1.25, -0.85) + 0.3, 2.4, 'Flip through a waiting-room magazine', MAGS, { title: 'Magazines', r: 0.9 });
  ik.plant(x1 - 0.45, 0.6);
  const sub = { bank: vault, clinic, dentist, vet, law: counsel, insurance: counsel, finance: counsel, leasing, print, travel, tailor, tutor, postal, auto, funeral }[fl] || [officeDesks, officeCubes, officeLounge][v];
  sub(ik, T, bank || fl === 'postal' ? zb + 1.4 : zb);
  if (!['bank', 'postal', 'funeral'].includes(fl)) { restroom(ik, T, x0, zb - 0.1 > 3.4 ? 3.5 : zb + 0.6, PI / 2); }
}
// partitions used by several: a glass wall across at z with a gap on the right
function glassWall(ik, T, z, gapAt = null) {
  const { x0, x1, W, H } = T, g = gapAt ?? W - 1.6;
  ik.wall('glass', x0, z, x1, z, 0, 2.4, { thick: 0.06, openings: [{ at: g, w: 1.1, y0: 0, y1: 2.4 }] }); ik.box('metal', x0, 2.4, z - 0.04, x1, 2.5, z + 0.04, { color: '#2b2d30' });
}
function bigDesk(ik, x, z, ry, c = '#5b3a24') { ik.desk(x, z, ry, { w: 1.8, d: 0.85, topColor: c, monitors: 1 }); }
function officeDesks(ik, T, zb) {
  const { x0, x1, z1, W, r } = T;
  for (let z = zb + 1.0; z < z1 - 1.0; z += 2.0) for (let x = x0 + 1.2; x < x1 - 1.0; x += 1.9) { ik.desk(x, z, PI, { monitors: 1 + (r() < 0.4 ? 1 : 0) }); if (r() < 0.5) ik.npc(x, z + 0.2, { ry: PI, pose: 'type' }); }
  waterCooler(ik, T, x1 - 0.4, zb + 0.4); backroom(ik, T, x1 - 0.9, z1 - 0.06, PI, undefined, undefined, 'SUPPLIES');
}
function officeCubes(ik, T, zb) {
  const { x0, x1, z1, W, r } = T;
  for (let z = zb + 1.1; z < z1 - 1.2; z += 2.2) for (let x = x0 + 1.1; x < x1 - 1.6; x += 2.0) {
    ik.box('fabric', x - 0.95, 0, z + 0.5, x + 0.95, 1.35, z + 0.56, { color: '#8a94a0', collide: true }); ik.box('fabric', x - 0.98, 0, z - 0.9, x - 0.92, 1.35, z + 0.5, { color: '#8a94a0', collide: true });
    ik.desk(x, z, 0, { monitors: 2 }); if (r() < 0.55) ik.npc(x, z - 0.2, { ry: 0, pose: 'type' });
  }
  waterCooler(ik, T, x1 - 0.4, zb + 0.4); backroom(ik, T, x1 - 0.9, z1 - 0.06, PI, undefined, undefined, 'SERVER ROOM');
  F.quip(ik, 'spin', x1 - 1.3, z1 - 1.6, 'Spin in the empty office chair', ['Wheee. Three full rotations. Nobody saw. Somebody saw.', 'You spin until the cubicles blur. Productivity: zero. Joy: considerable.', 'The chair squeaks on every turn, announcing you to the whole office.'], { title: 'Office chair', first: 2, key: 'spin', why: 'Wheee' }); ik.officeChair(x1 - 1.3, z1 - 1.1, PI * 0.8, {});
}
function officeLounge(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  ik.sofa(x0 + 0.55, zb + 1.6, 1.8, PI / 2, { color: T.accent }); ik.sofa(x0 + 2.1, zb + 3.0, 1.6, PI, { color: '#5b6470' }); ik.roundTable(x0 + 1.7, zb + 1.6, 0.4, { h: 0.42, top: 'wood', topColor: '#c9b79a' });
  if (r() < 0.7) ik.npc(x0 + 0.6, zb + 1.3, { ry: PI / 2, pose: 'type' });
  for (let z = zb + 1.0; z < z1 - 1.4; z += 1.9) { ik.table(x1 - 1.0, z, 1.4, 0.7, { top: 'wood', topColor: '#e8e3d8' }); ik.chair(x1 - 1.0, z - 0.55, 0, { color: T.accent }); if (r() < 0.6) { ik.npc(x1 - 1.0, z - 0.55, { ry: 0, pose: 'type' }); ik.boxC('metal', x1 - 1.0, 0.74, z - 0.1, 0.34, 0.015, 0.24, { color: '#9aa0a6' }); ik.screen('code', x1 - 1.0, 0.86, z + 0.02, 0.32, 0.2, { ry: PI }); } }
  ik.whiteboard(0, 1.6, z1 - 0.1, Math.min(2.6, W - 2.6), 1.2, PI, { lines: ['Q3 GOALS', '1. synergy', '2. more synergy', '3. pizza friday??'] });
  F.quip(ik, 'brainstorm', 0, z1 - 1.0, 'Add an idea to the whiteboard', ['You write "what if the app, but for squirrels?" Someone has already circled it.', 'You draw a graph that goes up. Everyone loves a graph that goes up.', 'You add "pizza Friday" a second time. Democracy.', 'You erase "synergy". A hush falls over the room.'], { title: 'Brainstorm', first: 3, key: 'brainstorm', why: 'Big ideas' });
  waterCooler(ik, T, x1 - 0.4, zb + 0.2);
}
function waterCooler(ik, T, x, z) {
  ik.boxC('plastic', x, 0, z, 0.34, 1.0, 0.34, { color: '#f1f1ef', collide: true }); ik.cyl('glass', x, 1.0, z, 0.14, 0.14, 0.4, { color: '#9fd8ff', seg: 12 });
  F.quip(ik, 'cooler', x - 0.7, z + 0.3, 'Hang around the water cooler', ['"Did you hear? They are replacing the good coffee with the bad coffee."', '"Apparently the printer on two has been jammed since the spring semester."', '"I heard somebody microwaved fish. In THIS economy."', '"The new intern is nineteen and already runs the place."'], { title: 'Water cooler gossip', first: 2, key: 'cooler', why: 'In the loop', r: 1.0 });
}
function vault(ik, T, zb) {
  const { x0, x1, z1, W, H } = T;
  // the vault door on the back wall: the wheel turns
  ik.cyl('steel', 0, 1.3, z1 - 0.2, 1.05, 1.05, 0.2, { color: '#8a8f94', seg: 28, rx: PI / 2 });
  const g = new THREE.Group(); g.position.set(0, 1.4, z1 - 0.32); ik.root.add(g);
  const mm = new THREE.MeshStandardMaterial({ color: '#c9c9c9', metalness: 0.9, roughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), mm)); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.05), mm); s.rotation.z = i * PI / 3; g.add(s); }
  let vv = 0, n = 0; ik.onUpdate((dt) => { vv *= Math.max(0, 1 - dt * 1.2); g.rotation.z += vv * dt; });
  F.quip(ik, 'vault', 0, z1 - 1.2, 'Spin the vault wheel', ['It spins! It clunks! It does not open. There are rules about this.', 'Clunk. Somewhere inside, a million acorns sleep soundly.', 'A teller clears their throat. You are "just looking".', 'You hear the tumblers. You do not know what tumblers are.'], { title: 'The vault', first: 5, key: 'vault', why: 'Safe cracker (not really)', snd: ['thud'], then: () => { vv = (n++ % 2 ? -1 : 1) * 9; } });
  for (let x = x0 + 1.2; x < x1 - 1.0; x += 2.2) if (Math.abs(x) > 1.6) ik.desk(x, zb + 0.6, PI, { monitors: 1 });
  F.atm(ik, x0 + 0.45, 0.4, 0, { color: T.accent });
}
function exam(ik, T, zb, o) {     // a treatment room behind a partition: the bed or chair at (bx, bz)
  const { x0, x1, z1, W } = T; glassWall(ik, T, zb, 0.4);
  ik.box('plastic', x0 + 0.1, 0, z1 - 0.55, x0 + 1.9, 0.9, z1 - 0.08, { color: '#f4f1ea', collide: true }); ik.cyl('matte', x0 + 0.5, 0.9, z1 - 0.3, 0.07, 0.07, 0.18, { color: '#9cc4e4', seg: 8 }); ik.boxC('steel', x0 + 1.3, 0.9, z1 - 0.3, 0.4, 0.02, 0.3, {});
}
function clinic(ik, T, zb) {
  const { x0, x1, z1, W, H } = T; exam(ik, T, zb);
  const bx = Math.min(x1 - 1.0, 1.4), bz = (zb + z1) / 2 + 0.3;
  ik.boxC('metal', bx, 0, bz, 0.7, 0.6, 1.9, { color: '#d5d8dc', collide: [0, 0.8] }); ik.boxC('leather', bx, 0.6, bz, 0.68, 0.12, 1.85, { color: '#2f5d6a' }); ik.boxC('fabric', bx, 0.72, bz + 0.7, 0.5, 0.08, 0.3, { color: '#f4f1ea' });
  ik.text('', x1 - 0.04, 1.6, bz, { w: 0.6, h: 0.9, ry: -PI / 2, bg: '#ffffff', lines: [''], draw: (g, Wd, Hd) => { g.fillStyle = '#111'; g.textAlign = 'center'; ['I', 'L L', 'I N I', 'C O R N', 'S Q U I R R E L', 'd o   n o t   s h a d e'].forEach((t, i) => { g.font = `800 ${Hd * (0.16 - i * 0.022)}px Georgia, serif`; g.fillText(t, Wd / 2, Hd * (0.16 + i * 0.145)); }); } });
  F.quip(ik, 'eyechart', x1 - 1.3, bz, 'Read the eye chart', ['"I... L L... I N I..." You are either seeing perfectly or just guessing from context.', 'The bottom line says "do not shade". 20/20, and culturally literate.', 'You squint. The chart squints back.'], { title: 'Eye chart', first: 3, key: 'eyechart', why: '20/20' });
  ik.boxC('metal', x0 + 2.5, 0, z1 - 0.5, 0.45, 0.08, 0.5, { color: '#3b3f46' }); ik.tube('metal', [x0 + 2.5, 0.08, z1 - 0.3], [x0 + 2.5, 1.5, z1 - 0.3], 0.015, 6);
  F.quip(ik, 'scale', x0 + 2.5, z1 - 1.1, 'Step on the scale', ['The scale says you are carrying about nine pounds of backpack.', 'Height: taller than this morning? You are standing up straight for once.', 'The nurse writes something down and says "hm". Just "hm".'], { title: 'The scale', r: 0.9 });
  ik.npc(bx - 1.0, bz - 0.4, { ry: PI / 2, pose: 'stand', name: 'Nurse', say: ['Any allergies? Besides Monday mornings?', 'Sleep, water, vegetables. I know. I know you know.'] });
}
function dentist(ik, T, zb) {
  const { x0, x1, z1, W, H } = T; exam(ik, T, zb);
  const bx = Math.min(x1 - 1.3, 1.2), bz = (zb + z1) / 2 + 0.3;
  ik.boxC('metal', bx, 0, bz, 0.5, 0.45, 0.6, { color: '#8a8f94', collide: [0, 0.9] }); ik.boxC('leather', bx, 0.45, bz, 0.6, 0.12, 1.2, { color: '#7fc6c0' }); ik.boxC('leather', bx, 0.52, bz + 0.85, 0.55, 0.1, 0.75, { color: '#7fc6c0' }); ik.boxC('leather', bx, 0.62, bz + 1.2, 0.3, 0.1, 0.25, { color: '#7fc6c0' });
  ik.tube('chrome', [bx + 0.5, 0, bz + 0.6], [bx + 0.5, 1.9, bz + 0.6], 0.025, 6); ik.tube('chrome', [bx + 0.5, 1.9, bz + 0.6], [bx, 1.75, bz + 0.5], 0.02, 6); ik.cyl('glow', bx, 1.68, bz + 0.5, 0.14, 0.1, 0.06, { color: GLOW('#fffbe8', 3), seg: 14 });
  ik.boxC('steel', bx - 0.6, 0.85, bz + 0.3, 0.4, 0.02, 0.3, {}); ik.stool(bx - 0.75, bz + 0.9, { h: 0.5, color: '#2b2d30' });
  ik.npc(bx - 0.75, bz + 0.2, { ry: PI / 2, pose: 'stand', name: 'Dentist', say: ['Open wide. Wider. That is not wide.', 'So, how are classes? (You cannot answer. My hands are in your mouth.)'] });
  F.quip(ik, 'dentchair', bx + 0.9, bz, 'Sit in the dentist\'s chair', ['"Have you been flossing?" You say yes. The dentist says "mm-hm" in a way that means no.', 'No cavities! You get a sticker. You are an adult and you take the sticker.', 'The chair reclines forever. You briefly see the ceiling poster: a kitten that says "Hang in there".', 'You leave with a tiny tube of toothpaste and a new resolve that will last four days.'], { title: 'The verdict', first: 5, key: 'dentist', why: 'Brave patient' });
}
function vet(ik, T, zb) {
  const { x0, x1, z1, W, H } = T; exam(ik, T, zb);
  const bx = Math.min(x1 - 1.3, 1.2), bz = (zb + z1) / 2 + 0.4;
  ik.table(bx, bz, 1.2, 0.6, { top: 'steel', topColor: '#d5d8dc', h: 0.9 }); F.dog(ik, bx - 1.2, bz - 0.9, PI * 0.8, {});
  ik.npc(bx, bz + 0.7, { ry: PI, pose: 'stand', name: 'Vet', say: ['He ate a whole sock. He is fine. The sock is not.', 'Yes, you can pet him. He insists.'] });
  ik.cyl('fabric', x1 - 0.6, 0, z1 - 0.7, 0.07, 0.07, 1.5, { color: '#c9a36d', seg: 8 }); ik.cyl('fabric', x1 - 0.6, 0.7, z1 - 0.7, 0.3, 0.3, 0.05, { color: '#8a6a48', seg: 12 }); ik.cyl('fabric', x1 - 0.6, 1.5, z1 - 0.7, 0.26, 0.26, 0.05, { color: '#8a6a48', seg: 12 });
  ik.geo('matte', new THREE.SphereGeometry(0.16, 10, 8), x1 - 0.6, 1.66, z1 - 0.7, { color: '#3a3a3c', scale: [1.3, 0.8, 1] }); ik.geo('matte', new THREE.SphereGeometry(0.09, 8, 6), x1 - 0.78, 1.76, z1 - 0.7, { color: '#3a3a3c' });
  F.quip(ik, 'cat', x1 - 1.2, z1 - 1.3, 'Say hello to the clinic cat', ['The cat opens one eye, judges your GPA, and closes it again.', 'A slow blink. In cat, that is a standing ovation.', 'The cat permits exactly two pets, then becomes a liquid and pours off the perch.'], { title: 'Clinic cat', first: 3, key: 'cat', why: 'Cat approved' });
}
function counsel(ik, T, zb) {
  const { x0, x1, z1, W, H, fl, r } = T; glassWall(ik, T, zb, 0.4);
  const dz = z1 - 1.5;
  bigDesk(ik, 0.2, dz, PI); ik.npc(0.2, dz + 0.2, { ry: PI, pose: 'type', name: fl === 'law' ? 'Attorney' : fl === 'insurance' ? 'Agent' : 'Advisor', say: talk(T).staff });
  for (const sx of [-0.4, 0.8]) ik.chair(sx, dz - 1.0, 0, { color: '#5b3a24', mat: 'leather' });
  for (let z = zb + 0.9; z + 1.8 < z1 - 0.2; z += 1.9) ik.shelf(x1 - 0.25, z + 0.9, 1.8, -PI / 2, { kind: fl === 'law' ? 'books' : 'boxes', h: 2.1, frame: '#5b3a24' });
  for (let i = 0; i < 3; i++) ik.poster(x0 + 0.03, 1.7, zb + 1.2 + i * 0.9, 0.55, 0.45, PI / 2, { colors: ['#f4ead8', '#c9a35c', '#13294b'], title: ['J.D.', 'LICENSED', 'AWARD'][i] });
  const L = fl === 'law' ? ['"Your landlord kept the deposit for \'normal wear\'? Let us talk about what normal means."', '"Can you sue a squirrel? No. I checked. Twice."', '"Technically the group project contract you signed on a napkin is... a napkin."', '"My advice is free today. My parking is not. Validate at the desk."']
    : fl === 'insurance' ? ['Quote: renters insurance, twelve acorns a month. Bike theft included. Squirrel theft, sadly, not.', 'Quote: "full coverage" for a ten-year-old car worth less than its tyres. The agent is very polite about it.', '"Does it cover laptops dropped in the Boneyard Creek?" "It does now. That will be extra."', 'You are quoted a discount for good grades. You mumble something about a curve.']
      : ['"Step one: a budget. Step two: stick to it. Nobody gets to step two."', '"Compound interest is the eighth wonder of the world. Your savings account is not."', '"Have you considered buying fewer boba? ...I see. Then have you considered a second job?"', '"Diversify: some acorns in the ATM, some in the tip jar, some in the claw machine."'];
  F.quip(ik, 'consult', 0.2, dz - 1.2, fl === 'law' ? 'Get a free consultation' : fl === 'insurance' ? 'Ask for a quote' : 'Ask for financial advice', L, { title: T.name, first: 4, key: 'consult.' + fl, why: 'Sound advice' });
}
function leasing(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  // a model living room and the site plan on the wall
  ik.box('carpet', x0 + 0.2, 0.005, zb + 0.4, x0 + 3.4, 0.012, z1 - 0.4, { color: '#c9b79a' });
  ik.sofa(x0 + 0.6, (zb + z1) / 2, 1.8, PI / 2, { color: T.accent }); ik.roundTable(x0 + 1.7, (zb + z1) / 2, 0.38, { h: 0.42, top: 'wood', topColor: '#5b3a24' }); ik.screen('scores', x0 + 3.2, 1.3, (zb + z1) / 2, 1.2, 0.68, { ry: -PI / 2 }); ik.boxC('wood', x0 + 3.3, 0, (zb + z1) / 2, 0.35, 0.6, 1.5, { color: '#3b2416', collide: true });
  ik.text('MODEL UNIT', x0 + 0.04, 2.5, (zb + z1) / 2, { w: 1.6, h: 0.28, ry: PI / 2, bg: T.accent });
  ik.text('', 0.6, 1.7, z1 - 0.08, { w: 1.8, h: 1.3, ry: PI, bg: '#f4f1ea', lines: [''], draw: (g, Wd, Hd) => { g.fillStyle = '#13294b'; g.font = `800 ${Hd * 0.09}px system-ui`; g.textAlign = 'center'; g.fillText('NOW LEASING FALL', Wd / 2, Hd * 0.11); for (let f = 0; f < 5; f++) for (let u = 0; u < 6; u++) { const taken = (f * 7 + u * 3) % 5 !== 0; g.fillStyle = taken ? '#c9c9c9' : '#ff5f05'; g.fillRect(Wd * (0.08 + u * 0.14), Hd * (0.2 + f * 0.14), Wd * 0.12, Hd * 0.11); g.fillStyle = '#333'; g.font = `600 ${Hd * 0.04}px system-ui`; g.fillText(taken ? 'LEASED' : `${5 - f}0${u + 1}`, Wd * (0.14 + u * 0.14), Hd * (0.27 + f * 0.14)); } } });
  bigDesk(ik, x1 - 1.4, z1 - 1.5, PI, '#e8e3d8'); ik.npc(x1 - 1.4, z1 - 1.3, { ry: PI, pose: 'type', name: 'Leasing agent', say: talk(T).staff }); ik.chair(x1 - 1.4, z1 - 2.5, 0, { color: T.accent });
  F.quip(ik, 'rent', x1 - 1.4, z1 - 2.7, 'Ask about rent', ['"The four-bedroom is 900 a person. The fourth bedroom is technically a closet with a window."', '"Utilities included!* (*Utilities not included.)"', '"It is a five-minute walk to the Quad. For an Olympic sprinter. Downhill."', '"We have a rooftop pool. It is open two weeks a year. Those two weeks are in July."', '"Sign today and we waive the fee for signing today."'], { title: 'Leasing office', first: 4, key: 'rent', why: 'House hunter' });
  F.quip(ik, 'model', x0 + 1.9, (zb + z1) / 2 + 0.9, 'Test the model unit couch', ['It is nicer than any couch that will actually be in the unit. That is the point of a model unit.', 'The TV is showing the Illini winning. It is always showing the Illini winning.', 'A fake plant, a bowl of fake lemons, and a real sense of longing.'], { title: 'Model unit', first: 2, key: 'model', why: 'Open house' });
  backroom(ik, T, x1, zb + 1.0, -PI / 2, undefined, undefined, 'KEYS');
}
function laundry(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T), n = Math.max(3, Math.min(9, Math.floor((D - 3.2) / 0.76)));
  F.washers(ik, x0 + 0.42, 2.2, n, PI / 2, 0, 0.76, {});
  // stacked dryers down the left wall
  for (let i = 0; i < n; i++) { const z = 2.2 + i * 0.76; ik.box('steel', x1 - 0.75, 0, z - 0.36, x1 - 0.04, 1.95, z + 0.36, { color: '#d5d8dc', collide: true }); for (const y of [0.55, 1.45]) { ik.geo('glass', new THREE.CircleGeometry(0.24, 20).rotateY(-PI / 2), x1 - 0.76, y, z, {}); ik.geo('glow', new THREE.CircleGeometry(0.2, 16).rotateY(-PI / 2), x1 - 0.755, y, z, { color: GLOW(i % 2 ? '#ffb46a' : '#39424d', i % 2 ? 0.9 : 0.6) }); } }
  const tz = clamp(D / 2, 3.2, z1 - 3);
  if (W >= 4.6) { ik.table(0.1, tz, 0.9, 2.0, { top: 'plastic', topColor: '#f4f1ea', h: 0.9 }); for (let i = 0; i < 4; i++) ik.boxC('fabric', 0.1 + (i % 2 - 0.5) * 0.35, 0.9, tz - 0.6 + i * 0.4, 0.32, 0.05 + i * 0.03, 0.3, { color: ['#ff5f05', '#13294b', '#f4f1ea', '#9cc4e4'][i] }); guest(ik, T, 0.1 + 0.75, tz, -PI / 2, 'stand'); }
  ik.fridge(x0 + 0.5, z1 - 0.5, 0.9, PI); ik.boxC('plastic', x0 + 1.6, 0, z1 - 0.45, 0.8, 1.8, 0.6, { color: '#2f5d6a', collide: true }); ik.text('SOAP', x0 + 1.6, 1.5, z1 - 0.76, { w: 0.6, h: 0.2, ry: PI, bg: '#f4f1ea', fg: '#2f5d6a' });
  ik.text('WASH  •  DRY  •  FOLD', 0, H - 1.2, z1 - 0.08, { w: Math.min(3.4, W - 1), h: 0.35, ry: PI, bg: T.accent });
  ik.npc(x1 - 1.4, z1 - 1.0, { ry: PI, pose: 'stand', name: tk.who, say: tk.staff });
  F.quip(ik, 'vend', x0 + 1.6, z1 - 1.3, 'Buy detergent from the machine', ['You pay for one tiny box. Two fall out. The laundromat gods smile.', 'The machine eats your coin, thinks about it, and gives you fabric softener instead.', 'A box of soap the size of a matchbox. It will do exactly one sock.'], { title: 'Soap machine', r: 1.0, snd: ['thud'] });
  F.quip(ik, 'lost', x1 - 1.3, 1.2, 'Dig through the lost sock bin', ['Forty-one socks. No two match. This is where they all went.', 'You find your own sock from last semester. An emotional reunion.', 'A single mitten, a scrunchie, and a student ID from 2011.'], { title: 'Lost and found', first: 3, key: 'socks', why: 'Sock detective' }); ik.boxC('plastic', x1 - 0.5, 0, 1.2, 0.5, 0.5, 0.6, { color: '#3b7dd8', collide: true });
  restroom(ik, T, x1 - 1.1 > 1.6 ? x1 - 1.0 : 0.9, z1 - 0.06, PI);
}
const POSTERS = ['SQUIRREL FOR STUDENT SENATE', 'LOST: MY MOTIVATION. REWARD.', 'RESEARCH SYMPOSIUM: THE CORN KNOWS', 'ROOMMATE WANTED (QUIET) (PLEASE)', 'I-L-L / I-N-I: A DIALOGUE', 'FREE PIZZA. ALSO A MEETING.'];
function print(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T, photo = /photograph/i.test(T.name);
  for (let i = 0; i < 2; i++) { const x = x0 + 0.9 + i * 1.6; if (x > x1 - 2.2) break; ik.boxC('plastic', x, 0, z1 - 0.55, 1.3, 1.1, 0.8, { color: '#e3e1dc', collide: true }); ik.boxC('plastic', x, 1.1, z1 - 0.6, 1.1, 0.25, 0.5, { color: '#2b2d30' }); ik.boxC('matte', x, 0.5, z1 - 1.0, 0.9, 0.01, 0.5, { color: ['#ff5f05', '#9cc4e4'][i] }); ik.boxC('glow', x + 0.4, 1.36, z1 - 0.75, 0.2, 0.02, 0.12, { color: GLOW('#3fd16a', 1.4) }); }
  const pn = { g: null }; const cv = ik.text('', x1 - 0.04, 1.6, zb + 1.6, { w: 1.1, h: 1.5, ry: -PI / 2, bg: '#f4f1ea', fg: '#13294b', lines: ['YOUR', 'POSTER', 'HERE'] });
  let i = Math.floor(r() * POSTERS.length);
  F.quip(ik, 'poster', x1 - 1.0, zb + 1.6, 'Print a poster', POSTERS.map(p => `The big printer hums and out rolls: "${p}". It is three feet wide and slightly crooked.`), { title: 'Large format', first: 4, key: 'poster', why: 'In print', snd: ['blip', 700, 0.6, 'sawtooth', 0.02], then: () => { const tx = cv.material.map, c = tx.image, g = c.getContext('2d'), p = POSTERS[i++ % POSTERS.length].split(' '); g.fillStyle = ['#13294b', '#ff5f05', '#2f5d3a', '#7a1f2b'][i % 4]; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `900 ${c.height * 0.1}px system-ui`; const rows = []; let ln = ''; for (const w of p) { if ((ln + ' ' + w).length > 10 && ln) { rows.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } rows.push(ln); rows.forEach((t, k) => g.fillText(t, c.width / 2, c.height * (0.5 + (k - (rows.length - 1) / 2) * 0.13))); tx.needsUpdate = true; } });
  ik.table(0, zb + 1.2, 1.6, 0.8, { top: 'plastic', topColor: '#3b3f46', h: 0.9 }); for (let k = 0; k < 3; k++) ik.boxC('matte', -0.5 + k * 0.5, 0.9, zb + 1.2, 0.4, 0.04 + k * 0.03, 0.55, { color: ['#f4f1ea', '#f2c94c', '#9cc4e4'][k] });
  if (photo && W >= 5) { F.photoBooth(ik, x0 + 0.85, zb + 1.2, PI / 2, { color: '#2b2d30' }); ik.box('fabric', x0 + 2.2, 0, z1 - 0.12, x0 + 4.2, 2.6, z1 - 0.08, { color: '#9cc4e4' }); }
  backroom(ik, T, x1 - 0.9, z1 - 0.06, PI, undefined, undefined, 'DARKROOM');
}
function travel(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T, mtd = /\b(mtd|taxi)\b/i.test(T.name);
  bigDesk(ik, 0, z1 - 1.6, PI, '#e8e3d8'); ik.npc(0, z1 - 1.4, { ry: PI, pose: 'type', name: mtd ? 'Dispatcher' : 'Travel agent', say: mtd ? ['The 22 Illini is running every ten minutes. Allegedly.', 'Lost something on the bus? Umbrella? It is always an umbrella.'] : talk(T).staff });
  for (const sx of [-0.5, 0.5]) ik.chair(sx, z1 - 2.6, 0, { color: T.accent });
  ik.roundTable(x0 + 1.0, zb + 1.3, 0.4, { h: 0.8, top: 'wood', topColor: '#5b3a24' }); F.globe(ik, x0 + 1.0, 0.8, zb + 1.3, { sx: x0 + 1.8, sz: zb + 1.3 });
  ['PARIS', 'TOKYO', 'CANCUN', 'RANTOUL'].forEach((p, i) => ik.poster(x1 - 0.03, 1.7, zb + 0.8 + i * 0.85, 0.6, 0.85, -PI / 2, { title: p, sub: i === 3 ? 'so close!' : 'from $$$', colors: [['#1f6f78', '#f2c94c', '#ffffff'], ['#7a1f2b', '#f6c9d8', '#ffffff'], ['#3b7dd8', '#ff8a3a', '#ffffff'], ['#2f5d3a', '#f2c94c', '#ffffff']][i] }));
  F.quip(ik, 'trip', 0, z1 - 2.8, mtd ? 'Ask when the next bus comes' : 'Plan a spring break trip', mtd ? ['"Two minutes." (It has said two minutes for eleven minutes.)', '"It just left." It is always "it just left".', '"The 13 Silver comes sooner, goes somewhere else, and is somehow faster."'] : ['Flights to anywhere warm: 600 acorns. Bus to Chicago: 4. You know what you are doing.', '"All-inclusive" turns out to include everything except the things you want.', 'You book a road trip to the Indiana Dunes. Budget: gas money and a bag of chips.'], { title: T.name, first: 4, key: 'trip', why: 'Bon voyage' });
}
function tailor(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  ik.cyl('wood', 0, 0, z1 - 1.5, 0.6, 0.6, 0.2, { color: '#5b3a24', seg: 20 }); ik.floorZone(Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * PI * 2) * 0.6, z1 - 1.5 + Math.sin(i / 10 * PI * 2) * 0.6]), 0.2);
  for (const a of [-0.5, 0, 0.5]) ik.text('', Math.sin(a) * 1.3, 1.25, z1 - 0.12 - Math.abs(a) * 0.5, { w: 0.75, h: 1.9, ry: PI - a, bg: '#b9c8d2', lines: [''] });
  ik.table(x0 + 0.8, zb + 1.4, 0.7, 1.4, { top: 'wood', topColor: '#c9b79a' }); ik.boxC('plastic', x0 + 0.8, 0.74, zb + 1.4, 0.2, 0.3, 0.45, { color: '#f4f1ea' }); ik.boxC('plastic', x0 + 0.8, 0.95, zb + 1.25, 0.16, 0.1, 0.25, { color: '#f4f1ea' }); ik.npc(x0 + 1.5, zb + 1.4, { ry: -PI / 2, pose: 'stand', name: 'Tailor', say: talk(T).staff });
  for (let i = 0; i < 3; i++) mannequin(ik, x1 - 0.5, zb + 0.9 + i * 0.9, ['#13294b', '#7a1f2b', '#2b2d30'][i]);
  for (let k = 0; k < 14; k++) ik.cyl('fabric', x0 + 0.3, 1.2 + (k % 2) * 0.35, zb + 2.6 + Math.floor(k / 2) * 0.22, 0.09, 0.09, 0.3, { color: ['#c62828', '#13294b', '#f2c94c', '#2f5d3a', '#f4f1ea', '#7a3fa0', '#ff5f05'][k % 7], seg: 8, rz: PI / 2 });
  F.quip(ik, 'measure', 0, z1 - 1.5, 'Step up and get measured', ['"Arms out. Like the Alma Mater. Perfect."', 'The tailor measures your inseam and says "hm" in a way that will haunt you.', '"One shoulder is higher. It is the backpack. It is always the backpack."', 'Pins everywhere. You are now a very well-dressed hedgehog.', '"Come back Thursday." It will fit like it was made for you, because it was.'], { title: 'The fitting', first: 5, key: 'measure', why: 'Made to measure', r: 1.0 });
  backroom(ik, T, x0 + 0.85, z1 - 0.06, PI, x0 + 0.9, z1 - 0.9, 'WORKROOM');
}
function tutor(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  ik.whiteboard(0, 1.6, z1 - 0.1, Math.min(3, W - 1.6), 1.2, PI, { lines: ['d/dx (corn) = more corn', 'F = ma, m = backpack', 'exam: FRIDAY!!', 'office hrs 2-4'] });
  ik.npc(-0.8, z1 - 0.9, { ry: PI, pose: 'stand', name: 'Tutor', say: talk(T).staff });
  for (let z = zb + 1.0; z < z1 - 2.2; z += 1.7) for (let x = x0 + 1.2; x < x1 - 0.8; x += 2.0) { ik.table(x, z, 1.5, 0.7, { top: 'wood', topColor: '#e8e3d8' }); for (const sx of [-0.4, 0.4]) { ik.chair(x + sx, z - 0.55, 0, { color: T.accent }); if (r() < 0.45) guest(ik, T, x + sx, z - 0.55, 0, r() < 0.5 ? 'read' : 'type'); } }
  F.quiz(ik, 0.6, z1 - 1.1, { label: 'Take the pop quiz' });
  backroom(ik, T, x1, zb + 1.0, -PI / 2, undefined, undefined, 'ANSWER KEYS');
}
function postal(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  ik.text('', x0 + 0.04, 1.3, 2.2, { w: 2.4, h: 1.8, ry: PI / 2, bg: '#c9a04a', lines: [''], draw: (g, Wd, Hd) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { g.fillStyle = '#8a6a2a'; g.fillRect(Wd * (0.01 + i * 0.0825), Hd * (0.01 + j * 0.11), Wd * 0.075, Hd * 0.1); g.fillStyle = '#e8c46a'; g.fillRect(Wd * (0.018 + i * 0.0825), Hd * (0.018 + j * 0.11), Wd * 0.06, Hd * 0.085); g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(Wd * (0.048 + i * 0.0825), Hd * (0.075 + j * 0.11), Hd * 0.012, 0, 7); g.fill(); } } });
  F.quip(ik, 'pobox', x0 + 0.9, 2.2, 'Check your PO box', ['A pizza coupon, a credit card offer, and a postcard from Grandma. A good day.', 'Empty, except for a note: "Sorry we missed you." You were RIGHT HERE.', 'A package slip! The package is at the other post office. It is always at the other post office.', 'A letter addressed to "Current Resident". That is you. You are current.'], { title: 'PO box 217', first: 3, key: 'pobox', why: 'You have mail' });
  for (let x = x0 + 1.0; x < x1 - 0.8; x += 1.9) ik.shelf(x, z1 - 0.3, 1.8, PI, { kind: 'boxes', h: 2.0 });
  ik.boxC('metal', x1 - 0.5, 0, 1.3, 0.5, 1.15, 0.5, { color: '#13294b', collide: true }); ik.boxC('matte', x1 - 0.77, 0.85, 1.3, 0.02, 0.06, 0.34, { color: '#0b1322' });
  F.quip(ik, 'postcard', x1 - 1.3, 1.3, 'Mail a postcard home', ['"Dear Mom, campus is great. Please send snacks." Stamped and sent.', '"Dear future me: go to office hours." You drop it in the slot.', '"Wish you were here. The wind is incredible." The mailbox goes clunk.'], { title: 'Mailbox', first: 4, key: 'postcard', why: 'Wrote home', snd: ['thud'] });
}
function auto(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  // through the big window: the service bay, with a car on a lift
  ik.wall('plaster', x0, zb + 2.0, x1, zb + 2.0, 0, H, { thick: 0.15, color: '#dfe6ea', openings: [{ at: 0.5, w: Math.max(1.5, W - 2.6), y0: 0.9, y1: 2.3 }, { at: W - 1.5, w: 1.0, y0: 0, y1: 2.2 }], window: 'glass' });
  const cz = (zb + 2.0 + z1) / 2 + 0.2, cx = -0.4, cl = Math.min(3.6, W - 1.6);
  if (z1 - zb > 5.5) { for (const sx of [-1, 1]) { ik.boxC('metal', cx + sx * (cl / 2 + 0.1), 0, cz, 0.18, 2.3, 0.3, { color: '#f2b134', collide: true }); }
    ik.boxC('metal', cx, 1.15, cz, cl, 0.5, 1.5, { color: ['#c62828', '#13294b', '#8a8f94', '#2f5d3a'][Math.floor(r() * 4)] }); ik.boxC('metal', cx - 0.1, 1.65, cz, cl * 0.55, 0.42, 1.36, { color: '#39424d' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ik.geo('matte', new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14).rotateX(PI / 2), cx + sx * cl * 0.32, 1.1, cz + sz * 0.7, { color: '#151515' });
    ik.npc(cx + cl / 2 + 0.7 < x1 - 0.4 ? cx + cl / 2 + 0.7 : cx, cz - 1.2, { ry: -PI / 2, pose: 'stand', name: 'Mechanic', say: ['Found your problem. It is all of it.', 'You have been driving on this? Impressive, honestly.'] }); }
  for (let k = 0; k < 4; k++) ik.geo('matte', new THREE.TorusGeometry(0.26, 0.11, 8, 16).rotateX(PI / 2), x0 + 0.5, 0.11 + k * 0.22, zb + 1.2, { color: '#151515' }); ik.solidCircle(x0 + 0.5, zb + 1.2, 0.4, 0, 0.9);
  ik.boxC('plastic', x1 - 0.4, 0, zb + 1.3, 0.5, 0.9, 0.5, { color: '#3b3f46', collide: true }); ik.cyl('glass', x1 - 0.4, 0.9, zb + 1.3, 0.09, 0.08, 0.22, { color: '#3b2416', seg: 10 });
  F.quip(ik, 'wcoffee', x1 - 1.1, zb + 1.3, 'Try the waiting-room coffee', ['It has been on the burner since the Cubs last won. Bold. Chewy.', 'Powdered creamer and a wooden stir stick. The full experience.', 'You pour a cup, take one sip, and understand why the plant in the corner is thriving.'], { title: 'Free coffee', first: 3, key: 'wcoffee', why: 'Brave' });
  F.quip(ik, 'noise', -0.2, zb + 1.2, 'Describe the noise your car makes', ['"It goes kunk-kunk-wheee when I turn left." The mechanic nods gravely. "The kunk-kunk-wheee."', '"Like a goose in a dryer." "Oh. That is the serpentine belt."', '"It only does it when you are not here." "They always say that."', 'The estimate has a comma in it. You sit back down.'], { title: 'Service desk', first: 4, key: 'noise', why: 'Car talk' });
}
function funeral(ik, T, zb) {
  const { x0, x1, z1, W, H, r } = T;
  for (let z = zb + 0.6; z < z1 - 3.0; z += 1.0) for (let x = x0 + 0.9; x < x1 - 0.7; x += 0.65) { if (Math.abs(x) < 0.6) continue; ik.chair(x, z, 0, { color: '#5b3a24', mat: 'fabric' }); }
  for (const sx of [-1.4, 0, 1.4]) if (Math.abs(sx) < W / 2 - 0.6) { ik.cyl('matte', sx, 0, z1 - 0.9, 0.22, 0.18, 0.7, { color: '#e8e4dc', seg: 12 }); for (let f = 0; f < 9; f++) ik.geo('matte', new THREE.SphereGeometry(0.11, 7, 5), sx + (r() - 0.5) * 0.5, 0.85 + r() * 0.45, z1 - 0.9 + (r() - 0.5) * 0.3, { color: ['#f4f1ea', '#f6c9d8', '#e8c46a', '#f4f1ea'][f % 4] }); }
  ik.boxC('wood', x1 - 0.7, 0, zb - 0.4, 0.5, 1.05, 0.4, { color: '#5b3a24', collide: true }); ik.boxC('matte', x1 - 0.7, 1.05, zb - 0.4, 0.4, 0.03, 0.3, { color: '#f4f1ea' });
  F.quip(ik, 'guestbook', x1 - 0.7, zb - 1.1, 'Sign the guest book', ['You sign your name and write a kind word. It is a small thing, and it matters.', 'You add your name under a long list of others. People showed up.'], { title: 'Guest book', r: 1.0 });
}

// ---------------------------------------------------------------------------------------------- venues
function venue(ik, T) {
  const { x0, x1, z1, W, D, H, r, v, fl } = T, tk = talk(T);
  const sub = { hotel, gym, library, arcade: arcadeHall, gallery, church }[fl];
  if (sub) return sub(ik, T);
  // a stage at the back; rows of seats, cabaret tables, or a standing floor with a merch table
  ik.box('wood', x0 + 0.3, 0, z1 - 3, x1 - 0.3, 0.6, z1 - 0.1, { color: '#3b2416', collide: [0, 0.6] });
  ik.floorZone([[x0 + 0.3, z1 - 3], [x1 - 0.3, z1 - 3], [x1 - 0.3, z1 - 0.1], [x0 + 0.3, z1 - 0.1]], 0.6);
  ik.stairs(x1 - 1.3, z1 - 3.9, x1 - 0.4, z1 - 3.0, 0, 0.6, '+z', { mat: 'wood', color: '#3b2416', rail: false });
  for (const sx of [-1, 1]) ik.box('fabric', sx * (W / 2 - 0.3) - 0.25, 0.6, z1 - 0.5, sx * (W / 2 - 0.3) + 0.25, H - 0.2, z1 - 0.2, { color: '#7a1f2b' });
  ik.tube('metal', [0, 0.6, z1 - 1.6], [0, 1.95, z1 - 1.6], 0.012, 6); ik.geo('matte', new THREE.SphereGeometry(0.04, 8, 6), 0, 1.98, z1 - 1.6, { color: '#c9c9c9' });
  if (v === 1 && W >= 6) { for (let z = 2.4; z < z1 - 4.4; z += 2.1) for (let x = x0 + 1.3; x < x1 - 1.0; x += 2.2) { if (Math.abs(x) < 0.9 && z < 3) continue; ik.roundTable(x, z, 0.4, { top: 'fabric', topColor: '#f4f1ea' }); ik.cyl('glow', x, 0.75, z, 0.03, 0.03, 0.09, { color: GLOW('#ffcf8a', 2.5), seg: 6 }); for (const a of [0.6, 2.5]) { const cx = x + Math.cos(a) * 0.7, cz = z - Math.sin(a) * 0.7; ik.chair(cx, cz, 0.3 - a * 0.2, { color: '#1c1c1f' }); if (r() < 0.5) guest(ik, T, cx, cz, 0.3 - a * 0.2); } } }
  else if (v === 2 && W >= 5.5) { ik.table(x0 + 0.8, 2.6, 0.7, 1.6, { top: 'fabric', topColor: '#1c1c1f', h: 0.8 }); for (let k = 0; k < 4; k++) ik.boxC('fabric', x0 + 0.8, 0.8, 2.0 + k * 0.4, 0.4, 0.04, 0.3, { color: ['#13294b', '#ff5f05', '#f4ead8', '#1c1c1f'][k] }); ik.npc(x0 + 0.35, 2.6, { ry: PI / 2, pose: 'stand', name: 'Merch table', say: ['Shirts are 20. The tour was three shows long.', 'Stickers are free if you sign up for the mailing list.'] }); for (let i = 0; i < 6; i++) ik.npc(x0 + 1.8 + r() * (W - 3), z1 - 4 - r() * Math.max(0.5, z1 - 8), { ry: (r() - 0.5) * 0.5, pose: 'stand' }); }
  else for (let z = 1.8; z < z1 - 4; z += 1.0) for (let x = x0 + 0.8; x < x1 - 0.6; x += 0.6) { if (Math.abs(x) < 0.7) continue; ik.chair(x, z, 0, { color: '#7a1f2b', mat: 'fabric' }); if (r() < 0.25) guest(ik, T, x, z, 0); }
  ik.light(0, H - 0.3, z1 - 1.5, { color: '#ffd9a0', k: 10, dist: 8 });
  ik.text(T.name, 0, H - 0.6, z1 - 0.12, { w: Math.min(W - 1, 5), h: 0.6, ry: PI, bg: '#1c1c1f', fg: '#ffcf8a', glow: 1.6 });
  ik.npc(x1 - 0.6, 1.4, { ry: PI, pose: 'stand', name: tk.who, say: tk.staff });
  F.quip(ik, 'mic', 0, z1 - 1.7, 'Take the microphone', ['"Is this thing on?" It is. Very. Feedback squeals across the room.', 'You do four minutes of stand-up about the bus. It kills. The bus material always kills.', '"Thank you, Champaign!" (You are in Urbana.) (Or are you?) The crowd is forgiving.', 'You announce that someone\'s car is being towed. Six people sprint for the door.', 'You take a bow. Somebody throws a single flower. It is a dandelion, but still.'], { title: 'On stage', first: 8, key: 'mic', why: 'Stage presence', y: 0.6, then: (g) => F.tune(g, [523, 659, 784, 1047], 110) });
  ik.spots[ik.spots.length - 1].y = 0.6;
  backroom(ik, T, x0, z1 - 4.0, PI / 2, undefined, undefined, 'GREEN ROOM'); restroom(ik, T, x1, 2.6, -PI / 2);
}
function hotel(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T);
  const dw = Math.min(3.6, W - 2.4);
  ik.counter(x1 - 0.9 - dw / 2 + 0.3, z1 - 1.7, dw, 0, { body: 'wood', bodyColor: '#3b2416', top: 'marble', register: false }); ik.box('wood', x1 - 0.6 - dw, 0.2, z1 - 0.12, x1 - 0.6, 2.6, z1 - 0.07, { color: '#5b3a24' });
  const dx = x1 - 0.6 - dw / 2;
  for (let k = 0; k < 15; k++) ik.boxC('chrome', dx - 0.6 + (k % 5) * 0.3, 1.5 + Math.floor(k / 5) * 0.3, z1 - 0.16, 0.05, 0.12, 0.02, { color: '#c9a04a' });
  ik.npc(dx, z1 - 0.95, { ry: PI, pose: 'serve', name: tk.who, say: tk.staff });
  F.bell(ik, dx - 0.5, 1.05, z1 - 1.85, { sx: dx - 0.5, sz: z1 - 2.6 });
  F.quip(ik, 'checkin', dx + 0.5, z1 - 2.6, 'Check in', ['"Room 217. The ice machine is on your floor. So is a youth hockey team."', '"You are in the room with the view." The view is the parking deck. It is a nice parking deck.', '"Your key card will work on the third try. That is how you know it is real."', '"Checkout is at eleven." It is said with love, and also as a threat.'], { title: T.name, first: 5, key: 'checkin', why: 'Checked in' });
  // elevators on the right wall
  for (const ez of [z1 - 2.4, z1 - 3.9]) { ik.box('chrome', x0 + 0.02, 0, ez - 0.55, x0 + 0.06, 2.2, ez + 0.55, { color: '#b9bdc2' }); ik.box('matte', x0 + 0.06, 0, ez - 0.01, x0 + 0.07, 2.2, ez + 0.01, { color: '#333' }); ik.boxC('glow', x0 + 0.07, 2.35, ez, 0.02, 0.1, 0.3, { color: GLOW('#ffb347', 1.6) }); }
  F.quip(ik, 'lift', x0 + 0.8, z1 - 3.15, 'Call the elevator', ['Ding. The doors open. It is full of a wedding party. You wave it on.', 'It is going up. You wanted up. It stops at 2. You are on 1. Wait.', 'The button lights, thinks about it, and goes dark again.', 'Ding! Someone gets out with a luggage cart the size of a car.'], { title: 'Elevator', snd: ['bell', 1047, 0.3], first: 2, key: 'lift', why: 'Going up' });
  // lobby seating and the breakfast nook
  ik.box('carpet', -1.9, 0.005, 2.4, 1.9, 0.012, 5.6, { color: '#7a1f2b' });
  ik.sofa(-1.2, 4.0, 1.8, PI / 2, { color: '#5b6470' }); ik.sofa(1.2, 4.0, 1.8, -PI / 2, { color: '#5b6470' }); ik.roundTable(0, 4.0, 0.45, { h: 0.42, top: 'marble' }); if (r() < 0.8) guest(ik, T, -1.25, 3.7, PI / 2, 'read');
  if (W >= 7) { const bx = x1 - 0.5; ik.box('wood', bx - 0.3, 0, 2.4, bx + 0.3, 0.9, 5.2, { color: '#5b3a24', collide: true }); ik.boxC('metal', bx, 0.9, 3.0, 0.36, 0.14, 0.36, { color: '#2b2d30' }); ik.cyl('chrome', bx, 0.9, 4.0, 0.12, 0.12, 0.4, { seg: 12 }); for (let k = 0; k < 3; k++) ik.cyl('glass', bx, 0.9, 4.5 + k * 0.22, 0.07, 0.07, 0.3, { color: ['#f2b134', '#e8d3b0', '#c98a45'][k], seg: 10 });
    ik.text('BREAKFAST 6 - 10', bx + 0.26, 2.2, 3.8, { w: 1.8, h: 0.28, ry: -PI / 2, bg: T.accent });
    F.quip(ik, 'waffle', bx - 1.0, 3.0, 'Make a waffle', ['You pour, flip, wait for the beep... golden. A perfect Block I is pressed into it.', 'You overfill it. Batter escapes down the side like slow lava. Everyone pretends not to see.', 'Beep! You forgot the spray. The waffle is now part of the machine.', 'A flawless waffle. You carry it past the youth hockey team like a trophy.'], { title: 'Waffle maker', first: 5, key: 'waffle', why: 'Continental breakfast', snd: ['blip', 1200, 0.15] }); }
  ik.boxC('chrome', x0 + 1.0, 0.25, 1.6, 0.6, 0.04, 1.0, { color: '#c9a04a' }); for (const sz of [-0.45, 0.45]) ik.tube('chrome', [x0 + 1.0, 0.25, 1.6 + sz], [x0 + 1.0, 1.6, 1.6 + sz], 0.015, 6, { color: '#c9a04a' }); ik.tube('chrome', [x0 + 1.0, 1.6, 1.15], [x0 + 1.0, 1.6, 2.05], 0.015, 6, { color: '#c9a04a' });
  for (let k = 0; k < 3; k++) ik.boxC('leather', x0 + 1.0, 0.29 + k * 0.24, 1.6, 0.5, 0.22, 0.7 - k * 0.1, { color: ['#3b2416', '#13294b', '#7a1f2b'][k] }); ik.solidBox(x0 + 0.7, 1.1, x0 + 1.3, 2.1, 0, 1.6);
  restroom(ik, T, x1, 1.3, -PI / 2); ik.plant(x0 + 0.45, 0.55, { s: 1.3 });
}
function gym(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T), yoga = /yoga|pilates/i.test(T.name), climb = /boulder/i.test(T.name);
  ik.box('matte', x0 + 0.05, 0.004, 2.6, x1 - 0.05, 0.012, z1 - 0.3, { color: yoga ? '#c9a36d' : '#26282b' });
  ik.text('', x0 + 0.04, 1.4, D / 2 + 1, { w: Math.min(6, D - 4), h: 2.2, ry: PI / 2, bg: '#b9c8d2', lines: [''] });
  ik.counter(x1 - 1.2, 1.7, 1.4, PI / 2, { body: 'wood', bodyColor: '#2b2d30', top: 'wood', topColor: '#c9b79a', register: false }); ik.npc(x1 - 0.55, 1.7, { ry: -PI / 2, pose: 'stand', name: tk.who, say: tk.staff });
  if (yoga) {
    for (let z = 3.4; z < z1 - 2.2; z += 1.4) for (let x = x0 + 1.2; x < x1 - 0.8; x += 1.3) { ik.boxC('fabric', x, 0.012, z, 0.62, 0.012, 1.75, { color: ['#7a3fa0', '#1f6f78', '#ff8a3a', '#2f5d3a'][Math.floor(r() * 4)] }); if (r() < 0.4) guest(ik, T, x, z, PI, 'stand'); }
    ik.npc(0, z1 - 1.2, { ry: PI, pose: 'stand', name: 'Instructor', say: ['Breathe in... and let go of your midterm.', 'Find your balance. No, do not look at your neighbour. They are also wobbling.'] });
    F.quip(ik, 'pose', 0, z1 - 2.4, 'Hold a tree pose', ['One breath. Two. You are a tree. A tree in a strong wind, but a tree.', 'You wobble, hop twice, and recover with dignity. Namaste.', 'Perfectly still for ten seconds. The instructor nods. You have peaked.', 'You fall over sideways in slow motion. The mat forgives you.'], { title: 'Tree pose', first: 5, key: 'pose', why: 'Inner peace' });
  } else {
    for (let i = 0; i < Math.min(4, Math.floor((W - 2) / 1.1)); i++) { const x = x0 + 1.0 + i * 1.1, z = z1 - 1.3; ik.boxC('metal', x, 0, z, 0.7, 0.22, 1.7, { color: '#2b2d30', collide: [0, 0.3] }); ik.boxC('matte', x, 0.22, z, 0.5, 0.01, 1.4, { color: '#111' }); for (const sx of [-0.3, 0.3]) ik.tube('metal', [x + sx, 0.2, z + 0.7], [x + sx, 1.25, z + 0.6], 0.02, 6); ik.boxC('plastic', x, 1.2, z + 0.62, 0.66, 0.3, 0.06, { color: '#1c1c1f' }); ik.screen('scores', x, 1.36, z + 0.585, 0.4, 0.2, { ry: PI }); if (i % 2 === 0 && r() < 0.8) ik.npc(x, z - 0.1, { ry: 0, pose: 'stand', y: 0.22 }); }
    for (let k = 0; k < 6; k++) { const z = 3.2 + k * 0.32; ik.boxC('metal', x1 - 0.35, 0.5 + (k % 2) * 0.45, z, 0.4, 0.03, 0.3, { color: '#3b3f46' }); for (const s of [-1, 1]) ik.cyl('matte', x1 - 0.35 + s * 0.12, 0.53 + (k % 2) * 0.45, z, 0.07 + k * 0.006, 0.07 + k * 0.006, 0.07, { color: '#151515', seg: 8, rz: PI / 2 }); } ik.solidBox(x1 - 0.6, 3.0, x1 - 0.1, 5.1, 0, 1.2);
    F.punchBag(ik, Math.min(-0.6, x0 + 2.0), Math.min(z1 - 3.6, 5.2), H, { color: T.accent });
    F.quip(ik, 'lift', x1 - 1.2, 4.0, 'Pick up a dumbbell', [(g, n) => `Rep ${n}. Easy.`, (g, n) => `Rep ${n}. You make eye contact with yourself in the mirror. Mistake.`, (g, n) => `Rep ${n}. A stranger says "nice". Your whole week is made.`, (g, n) => `Rep ${n}. Tomorrow you will not be able to lift a backpack.`], { title: 'Free weights', first: 4, key: 'lift', why: 'Gains', snd: ['thud'] });
    if (climb) { ik.box('wood', -1.6, 0, z1 - 0.3, 1.6, H - 0.3, z1 - 0.1, { color: '#c9b79a' }); for (let k = 0; k < 40; k++) ik.geo('plastic', new THREE.SphereGeometry(0.06, 6, 5), -1.5 + r() * 3, 0.3 + r() * (H - 0.9), z1 - 0.32, { color: ['#c62828', '#3b7dd8', '#f2c94c', '#3d9a4a', '#ff5f05', '#b06bd6'][k % 6], scale: [1.3, 1, 0.7] }); }
  }
  backroom(ik, T, x0, 1.6, PI / 2, undefined, undefined, 'LOCKERS'); restroom(ik, T, x1, 3.0 > z1 ? 2 : (yoga ? 3.2 : 5.9), -PI / 2);
}
function library(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T);
  ik.counter(x1 - 1.3, 2.0, 1.8, PI / 2, { body: 'wood', bodyColor: '#5b3a24', top: 'wood', topColor: '#c9b79a', register: false }); ik.npc(x1 - 0.6, 2.0, { ry: -PI / 2, pose: 'read', name: tk.who, say: tk.staff });
  for (let x = x0 + 1.3; x < x1 - 1.0; x += 2.0) for (let z = Math.max(5.2, D * 0.5); z + 1.9 < z1 - 0.6; z += 2.0) { ik.shelf(x - 0.24, z + 0.95, 1.9, -PI / 2, { kind: 'books', h: 2.1, frame: '#6b4a2f' }); ik.shelf(x + 0.24, z + 0.95, 1.9, PI / 2, { kind: 'books', h: 2.1, frame: '#6b4a2f', collide: false }); }
  for (let x = x0 + 1.5; x < x1 - 2.4; x += 2.6) { ik.table(x, 3.4, 1.8, 0.9, { top: 'wood', topColor: '#8a6a48' }); for (const sx of [-0.5, 0.5]) for (const sz of [-0.7, 0.7]) { ik.chair(x + sx, 3.4 + sz, sz < 0 ? 0 : PI, { mat: 'wood', color: '#5b3a24' }); if (r() < 0.4) guest(ik, T, x + sx, 3.4 + sz, sz < 0 ? 0 : PI, 'read'); } ik.boxC('metal', x, 0.74, 3.4, 0.08, 0.35, 0.08, { color: '#2f5d3a' }); ik.boxC('glow', x, 1.05, 3.4, 0.5, 0.03, 0.12, { color: GLOW('#bfe8c0', 1.4) }); }
  ik.roundTable(x0 + 0.8, 1.6, 0.35, { h: 0.8, top: 'wood', topColor: '#5b3a24' }); F.globe(ik, x0 + 0.8, 0.8, 1.6, { sx: x0 + 1.5, sz: 1.9 });
  F.quip(ik, 'borrow', x1 - 2.2, 2.2, 'Check out a book', ['"A Field Guide to the Squirrels of the Main Quad" (3rd ed.). Due in three weeks.', '"How to Finish a Thesis" - it has been checked out since 2014. Still not back.', '"Corn: A Love Story". The librarian whispers, "good choice."', '"Parking in Champaign-Urbana: A Horror Anthology".', 'The self-checkout says "please see librarian". The librarian says "it always says that".'], { title: 'Circulation desk', first: 4, key: 'borrow', why: 'Card-carrying reader' });
  F.quiz(ik, x0 + 1.2, Math.min(z1 - 1.0, 4.6), { label: 'Try the trivia shelf' });
  restroom(ik, T, x1, 4.2, -PI / 2); backroom(ik, T, x0 + 0.85, z1 - 0.06, PI, undefined, undefined, 'ARCHIVES');
}
function arcadeHall(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T);
  const cols = ['#7a1f2b', '#13294b', '#2f5d3a', '#5b3a7a', '#b5562a'];
  let k = 0; for (let z = 2.6; z < z1 - 2.4 && k < 3; z += 1.5) F.arcade(ik, x0 + 0.5, z, PI / 2, { color: cols[k++ % 5], id: 'arcade' + k });
  F.claw(ik, x1 - 0.62, 3.0, -PI / 2, {}); if (z1 > 9) F.photoBooth(ik, x1 - 0.8, 5.4, -PI / 2, {});
  F.darts(ik, Math.min(1.0, x1 - 1.6), 1.7, z1 - 0.07, PI, {});
  ik.counter(-0.6 - Math.max(0, (W - 6) / 4), z1 - 1.5, Math.min(2.2, W - 3.6), 0, { body: 'plastic', bodyColor: '#1c1c1f', top: 'glass' }); ik.npc(-0.6 - Math.max(0, (W - 6) / 4), z1 - 0.8, { ry: PI, pose: 'stand', name: tk.who, say: tk.staff });
  for (let i = 0; i < 6; i++) ik.geo('matte', new THREE.SphereGeometry(0.11, 8, 6), -1.3 - Math.max(0, (W - 6) / 4) + i * 0.28, 2.1, z1 - 0.3, { color: ['#c0703a', '#f2c94c', '#ff5f05', '#7a9a8a', '#3d7d3a', '#f6c9d8'][i] }); ik.box('wood', -1.6 - Math.max(0, (W - 6) / 4), 1.95, z1 - 0.45, 0.4 - Math.max(0, (W - 6) / 4), 1.99, z1 - 0.1, { color: '#2b2d30' });
  for (let i = 0; i < 5; i++) ik.box('glow', x0 + 0.02, H - 0.5, 1.5 + i * 2, x0 + 0.05, H - 0.44, 2.9 + i * 2, { color: GLOW(['#ff5fa2', '#7fd0ff', '#ffd24a'][i % 3], 2.2) });
  F.quip(ik, 'prize', -0.6 - Math.max(0, (W - 6) / 4), z1 - 2.4, 'Trade tickets at the prize counter', ['4,000 tickets gets you a pencil topper. The big plush is 900,000. You do the maths and laugh.', 'You trade everything for a sticky hand. It sticks to the ceiling immediately. Worth it.', 'Two finger traps and a plastic spider ring. You are rich in the ways that matter.'], { title: 'Prize counter', first: 3, key: 'prize', why: 'Big winner' });
  restroom(ik, T, x1, 1.4, -PI / 2); backroom(ik, T, x1 - 0.85, z1 - 0.06, PI, x1 - 0.85, z1 - 0.8);
}
function gallery(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T);
  for (const sd of [-1, 1]) for (let z = 2.4; z < z1 - 1.2; z += 2.2) campusPrint(ik, sd * (W / 2 - 0.03), 1.6, z, sd < 0 ? PI / 2 : -PI / 2, Math.floor(r() * 6), T.accent);
  for (let z = 3.4; z < z1 - 2; z += 2.6) { ik.boxC('paint', 0, 0, z, 0.5, 1.0, 0.5, { color: '#f4f1ea', collide: true }); ik.geo(['chrome', 'matte', 'wood'][Math.floor(r() * 3)], [new THREE.TorusKnotGeometry(0.16, 0.05, 48, 8), new THREE.IcosahedronGeometry(0.22, 0), new THREE.ConeGeometry(0.2, 0.5, 5)][Math.floor(r() * 3)], 0, 1.3, z, { color: ['#ff5f05', '#13294b', '#c9a04a'][Math.floor(r() * 3)] }); }
  ik.sofa(0, z1 - 1.2, 1.6, PI, { color: '#1c1c1f', mat: 'leather' });
  ik.npc(x1 - 0.7, 1.6, { ry: -PI / 2, pose: 'stand', name: tk.who, say: tk.staff }); guest(ik, T, x0 + 1.0, 4.6, -PI / 2, 'stand');
  F.quip(ik, 'art', 0.9, 3.4, 'Contemplate the sculpture', ['You tilt your head. It helps. It now looks like a different thing you do not understand.', 'The plaque says "Untitled (Corn, Memory, Wi-Fi)". You nod slowly.', 'You think it is about the passage of time. The docent says it is a coat rack. You still think it is about time.', 'It moves you. Slightly to the left, for a better view.'], { title: 'The exhibit', first: 4, key: 'art', why: 'Cultured' });
  F.quip(ik, 'guestbk', x1 - 1.4, 1.2, 'Sign the visitor book', ['You write: "Loved it. Did not understand it. 10/10."', 'The last entry reads: "my kid could do this". Below it, in crayon: "no I couldn\'t".'], { title: 'Visitor book', r: 0.9 });
  restroom(ik, T, x1 - 0.85, z1 - 0.06, PI); backroom(ik, T, x0 + 0.85, z1 - 0.06, PI, undefined, undefined, 'STUDIO');
}
function church(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T, tk = talk(T);
  for (let z = 2.4; z < z1 - 3.6; z += 1.2) for (const sd of [-1, 1]) { const w = W / 2 - 1.0, x = sd * (0.6 + w / 2); if (w < 0.9) continue; ik.boxC('wood', x, 0.38, z, w, 0.06, 0.4, { color: '#6b4a2f' }); ik.boxC('wood', x, 0, z + 0.2, w, 0.9, 0.05, { color: '#6b4a2f' }); ik.solidBox(x - w / 2, z - 0.2, x + w / 2, z + 0.25, 0, 0.9); if (r() < 0.4) ik.npc(x, z - 0.02, { ry: 0, pose: 'sit' }); }
  ik.box('wood', x0 + 0.4, 0, z1 - 2.6, x1 - 0.4, 0.2, z1 - 0.1, { color: '#5b3a24' }); ik.floorZone([[x0 + 0.4, z1 - 2.6], [x1 - 0.4, z1 - 2.6], [x1 - 0.4, z1 - 0.1], [x0 + 0.4, z1 - 0.1]], 0.2);
  ik.boxC('wood', 0, 0.2, z1 - 1.6, 0.6, 1.1, 0.45, { color: '#3b2416' });
  ik.text('', 0, H - 1.3, z1 - 0.08, { w: 1.2, h: 1.8, ry: PI, bg: '#13294b', lines: [''], draw: (g, Wd, Hd) => { const c = ['#f2c94c', '#c62828', '#3b7dd8', '#3d9a4a', '#ff8a3a', '#b06bd6']; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.fillStyle = c[(i * 5 + j * 3) % 6]; g.beginPath(); g.moveTo(Wd * (i + 0.5) / 6, Hd * j / 9 + 3); g.lineTo(Wd * (i + 1) / 6 - 3, Hd * (j + 0.5) / 9); g.lineTo(Wd * (i + 0.5) / 6, Hd * (j + 1) / 9 - 3); g.lineTo(Wd * i / 6 + 3, Hd * (j + 0.5) / 9); g.fill(); } } });
  ik.npc(x1 - 0.7, 1.5, { ry: PI, pose: 'stand', name: tk.who, say: tk.staff });
  // an upright piano you can play, a note at a time
  const px = x0 + 1.0, pz = z1 - 1.2; ik.boxC('wood', px, 0.2, pz, 1.4, 1.15, 0.55, { color: '#2b1b12' }); ik.boxC('matte', px, 0.92, pz - 0.36, 1.25, 0.04, 0.2, { color: '#f4f1ea' }); ik.solidBox(px - 0.7, pz - 0.5, px + 0.7, pz + 0.3, 0.2, 1.4);
  const SONG = [392, 392, 440, 392, 523, 494, 392, 392, 440, 392, 587, 523]; let n = 0;
  ik.spot('piano', px, pz - 0.9, 'Play the piano', (game, spot, I) => { F.snd(game, 'bell', SONG[n % SONG.length], 0.35); n++; if (n === SONG.length) { F.say(game, 'Piano', 'You plink out a whole tune, one careful note at a time. Someone in a pew claps.'); if (F.first(I, 'shop.piano')) F.give(game, 8, 'Pianist'); } }, { r: 1.1, y: 0.2 });
  ik.table(x1 - 0.8, 3.2, 0.6, 1.4, { top: 'fabric', topColor: '#f4f1ea', h: 0.8 }); ik.cyl('chrome', x1 - 0.8, 0.8, 2.8, 0.12, 0.12, 0.35, { seg: 12 }); for (let k = 0; k < 6; k++) ik.cyl('matte', x1 - 0.9 + (k % 2) * 0.2, 0.8, 3.2 + Math.floor(k / 2) * 0.16, 0.035, 0.03, 0.08, { color: '#f4f1ea', seg: 8 });
  F.quip(ik, 'coffeehr', x1 - 1.5, 3.2, 'Have a cup at coffee hour', ['Weak coffee, strong opinions about the potluck. You feel at home.', 'Someone hands you a cookie and asks your major. Then, kindly, "and what do you do with that?"', 'You are invited to three dinners and a volleyball league before you finish the cup.'], { title: 'Coffee hour', first: 3, key: 'coffeehr', why: 'Good company' });
  restroom(ik, T, x0, 1.4, PI / 2);
}

// ---------------------------------------------------------------------------------------------- shared details
// The first signature places (signature.js: KAMS, Murphy's, Legends ...) were fitted out before shops had anything to
// do in them. Each gets an order at its own counter (in front of whoever is serving), a bit of house lore in the
// middle of the room and a seat by the window. Prompts only: nothing is added to the room itself.
const SIG_LORE = [
  [/^kams/, 'Read the wall of class photos', ['Decades of graduating classes grin back at you. Every one of them swears their year was the best year.', 'You find a booth carved with initials from before your parents were born. The booth has seen things.', 'The floor is a little sticky. It is always a little sticky. That is part of the charm.']],
  [/murphy/, 'Read the carved tabletops', ['Every table is carved with decades of names. You find a heart from 1987 and wonder if they made it.', 'Somebody carved "CS 225 broke me". Right under it, in other handwriting: "ECE 110 fixed me".', 'The booth creaks like it remembers every finals week since the seventies.']],
  [/^legends/, 'Check the game on the screens', ['Twelve screens, one game, and a table of alumni with firm opinions about the defence.', 'A regular leans over: the trophies are nice, but the burger is the real trophy.', 'Somebody yells I-L-L. The whole room answers I-N-I without looking up from the fries.']],
  [/joe'?s brew/, 'Step onto the dance floor', ['The booth is quiet but the floor remembers. You do a small shuffle. Respectable.', 'A flyer by the door: "Homecoming. The line starts early." It always does.', 'The beer garden heaters tick away outside, waiting for football weather.']],
  [/red lion/, 'Feel the bass', ['The speakers hum even when nothing is playing. Probably.', 'The neon paints everyone red. You look like a very cool tomato.', 'A stool stands guard by the door. It seems to nod. You nod back.']],
  [/fat sandwich/, 'Study the challenge board', ['The board lists sandwiches with an entire appetiser menu inside them. Science has not caught up.', 'A photo wall of people who finished the big one. They look proud and slightly haunted.', 'You read the ingredients out loud. A passing student whispers: "Respect."']],
  [/insomnia/, 'Smell the warm cookies', ['Warm chocolate chunk air. It is the afternoon and it smells like two in the morning.', 'The oven dings. Six students look up at once.', 'A sign: "Open late, because problem sets are too."']],
  [/chipotle/, 'Watch the burrito line', ['The line moves with the rhythm of a well-run lab section.', 'Someone asks for double everything. The foil strains. The foil holds.', 'You count eleven laptops and one actual textbook.']],
  [/cocomero/, 'Admire the topping bar', ['So many toppings. You are told there is such a thing as too many. You do not believe it.', 'A tiny army of spoons stands ready by the frozen yogurt.', 'Someone has built a tower of mochi on theirs. Engineering major, clearly.']],
  [/raising cane/, 'Read the menu board', ['The menu is chicken fingers. The other menu is also chicken fingers. Decision fatigue: solved.', 'Two friends are negotiating a trade: one toast for two fries. Talks are tense.', 'A whole table is ranking dipping technique. The scoring is rigorous.']],
  [/^target/, 'Check the dorm aisle', ['Mini fridges, hooks, shower caddies: the freshman starter pack, stacked to the ceiling.', 'You came in for one thing. You are holding nine things. This is how it works.', 'The orange and blue shelf is nearly cleared out. Game day must be close.']],
  [/^cracked/, 'Read the menu puns', ['Every sandwich has an egg pun for a name. You groan. You order anyway.', 'The smell of hash browns has stopped three people mid-sentence.', 'A sticker on the till: "Morning people welcome. Everyone else, coffee is on the left."']],
  [/sushi ichiban/, 'Watch the sushi chef', ['Knife, rice, roll, slice. It takes eight seconds and looks like a magic trick.', 'A lucky cat waves from the shelf. You wave back. It is only polite.', 'The lunch special board has been studied harder than most syllabi.']],
  [/kung fu tea/, 'Watch the boba sealer', ['Thunk. Another lid sealed. The machine has never once missed.', 'Sugar level, ice level, topping: three decisions is a lot before a midterm.', 'The line is all study groups pretending this is a quick break.']],
  [/mcdonald/, 'Look over the late-night crowd', ['The kiosk screens glow. Somewhere in the back, an ice cream machine is thinking about working.', 'After midnight this is the unofficial second student union.', 'A table of friends splits fries with the precision of a treaty.']],
  [/mia za/, 'Read the build-your-own board', ['Pick a pasta, a sauce and a pile of toppings. The combinations outnumber the students.', 'Pizza, pasta, panini or salad: a group of four has never agreed faster.', 'The garlic bread smell has its own gravitational pull.']],
  [/potbelly/, 'Look for the little stage', ['A corner waits for somebody with a guitar. The sandwiches get toasted either way.', 'The oven conveyor rolls on like a tiny, delicious assembly line.', 'Somebody orders a shake just for the tiny cookie on the straw.']],
];
const SIG_WINDOW = ['A bus sighs to a stop. Twelve people get off, fourteen get on. Green Street maths.', 'Someone on a scooter threads the gap between two delivery bikes. Nobody blinks.', 'A tour group goes by behind a guide walking backwards. It is the only way guides walk.', 'You count three orange hoodies, two blue ones and a squirrel carrying a whole bagel.', 'Somebody sprints past with a poster tube. Somewhere, a deadline is very close.'];
function sigFun(ik, T, S) {
  const nm = S.name.toLowerCase(), st = ik.npcs.find(n => n.pose === 'serve');
  const bar = T.fl === 'bar' || /kams|murphy|legends|joe'?s brew|red lion/.test(nm), store = /^target/.test(nm);
  if (st) {
    const fx = Math.sin(st.ry), fz = Math.cos(st.ry), px = fz, pz = -fx;
    const ok = (k) => { const x = st.x + fx * 1.25 + px * k, z = st.z + fz * 1.25 + pz * k; return x > T.x0 + 0.5 && x < T.x1 - 0.5 && z > 0.6 && z < T.z1 - 0.5; };
    const k = ok(0.9) ? 0.9 : ok(-0.9) ? -0.9 : 0;
    F.order(ik, st.x + fx * 1.25 + px * k, st.z + fz * 1.25 + pz * k, store ? (GOODS[T.fl] || GOODS.grocery) : bar ? BAR_ORDER : items(T), {
      at: [st.x + fx * 0.55 + px * k, 1.1, st.z + fz * 0.55 + pz * k], title: S.name, lines: store ? WIT.store : bar ? WIT.bar : WIT.quick, fl: T.fl, goods: store,
      label: store ? 'Buy something at the register' : bar ? 'Order at the bar' : 'Order at the counter', r: 1.2 });
  }
  const lore = SIG_LORE.find(([re]) => re.test(nm));
  if (lore) F.quip(ik, 'lore', 0, T.D * 0.5, lore[1], lore[2], { title: S.name, first: 5, key: 'lore.' + nm.replace(/[^a-z]+/g, ''), why: 'Local colour', r: 1.4 });
  F.quip(ik, 'window', T.x0 + 1.3, 1.1, 'People-watch out the window', SIG_WINDOW, { title: 'Green Street', r: 1.2 });
}
// the open ceiling: a big round supply duct down the room with branches and diffusers, a cable tray, track lights
function exposedCeiling(ik, x0, x1, z1, H, ceilC, r) {
  const W = x1 - x0, dx = (r() < 0.5 ? -1 : 1) * W * 0.34, dc = r() < 0.5 ? '#6f747a' : ceilC;
  ik.geo('paint', new THREE.CylinderGeometry(0.22, 0.22, z1 - 0.6, 18, 1, true).rotateX(Math.PI / 2), dx, H - 0.42, z1 / 2, { color: dc });
  for (let z = 1.2; z < z1 - 1; z += 3.2) {
    ik.tube('paint', [dx, H - 0.42, z], [dx * -0.9, H - 0.42, z], 0.1, 10, { color: dc });
    ik.cyl('paint', dx * -0.9, H - 0.72, z, 0.16, 0.16, 0.22, { color: dc, seg: 14 });
  }
  for (let k = 0; k < Math.ceil(z1 / 1.5); k++) ik.boxC('metal', dx, H - 0.2, 0.4 + k * 1.5, 0.03, 0.22, 0.03, { color: '#5a5e63' });   // hangers
  // a black track down the other side with spots aimed at the tables
  const tx = -dx * 0.6;
  ik.boxC('matte', tx, H - 0.06, z1 / 2, 0.05, 0.04, z1 - 1, { color: '#151515' });
  for (let z = 1.4; z < z1 - 0.8; z += 1.6) { ik.cyl('matte', tx, H - 0.26, z, 0.06, 0.05, 0.18, { color: '#151515', seg: 10 }); ik.cyl('glow', tx, H - 0.27, z, 0.04, 0.04, 0.01, { color: new THREE.Color('#ffe2b0').multiplyScalar(5), seg: 10 }); }
}
// a framed flat-colour print of a campus scene (drawn on a canvas)
function campusPrint(ik, x, y, z, ry, kind, accent) {
  const w = 0.75, h = 0.95, pal = [['#13294b', '#ff5f05', '#f4ead8'], ['#f4ead8', '#13294b', '#ff5f05'], ['#2f5d3a', '#f4ead8', '#c9a35c'], ['#7a1f2b', '#f4ead8', '#ff9a52']][kind % 4];
  const titles = ['ALMA MATER', 'THE QUAD', 'ALTGELD', 'GAME DAY', 'GREEN ST', 'ILLINI'];
  ik.box('wood', x - (Math.abs(Math.sin(ry)) > 0.5 ? 0.015 : w / 2 + 0.04), y - h / 2 - 0.04, z - (Math.abs(Math.sin(ry)) > 0.5 ? w / 2 + 0.04 : 0.015), x + (Math.abs(Math.sin(ry)) > 0.5 ? 0.015 : w / 2 + 0.04), y + h / 2 + 0.04, z + (Math.abs(Math.sin(ry)) > 0.5 ? w / 2 + 0.04 : 0.015), { color: '#1c1a18' });
  ik.text('', x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02, { w, h, ry, bg: pal[0], lines: [''], draw: (g, W, H) => {
    g.fillStyle = pal[1];
    const k = kind % 6;
    if (k === 0) {   // a seated figure with arms out on a plinth
      g.fillRect(W * 0.3, H * 0.62, W * 0.4, H * 0.08); g.beginPath(); g.arc(W * 0.5, H * 0.3, W * 0.06, 0, 7); g.fill();
      g.fillRect(W * 0.44, H * 0.36, W * 0.12, H * 0.26); g.fillRect(W * 0.2, H * 0.38, W * 0.6, H * 0.035);
    } else if (k === 1) {   // a dome over a long lawn with trees
      g.beginPath(); g.arc(W * 0.5, H * 0.42, W * 0.16, Math.PI, 0); g.fill(); g.fillRect(W * 0.3, H * 0.42, W * 0.4, H * 0.12);
      g.fillStyle = pal[2]; g.beginPath(); g.moveTo(W * 0.1, H * 0.85); g.lineTo(W * 0.42, H * 0.56); g.lineTo(W * 0.58, H * 0.56); g.lineTo(W * 0.9, H * 0.85); g.fill();
    } else if (k === 2) {   // a tower with a steep roof
      g.fillRect(W * 0.42, H * 0.3, W * 0.16, H * 0.5); g.beginPath(); g.moveTo(W * 0.4, H * 0.3); g.lineTo(W * 0.5, H * 0.12); g.lineTo(W * 0.6, H * 0.3); g.fill(); g.fillRect(W * 0.15, H * 0.55, W * 0.7, H * 0.25);
    } else if (k === 3) {   // stadium arches
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W * (0.18 + i * 0.16), H * 0.55, W * 0.06, Math.PI, 0); g.fill(); g.fillRect(W * (0.12 + i * 0.16), H * 0.55, W * 0.12, H * 0.2); }
    } else if (k === 4) {   // a street of storefronts
      for (let i = 0; i < 4; i++) g.fillRect(W * (0.1 + i * 0.21), H * (0.3 + (i % 2) * 0.12), W * 0.17, H * (0.48 - (i % 2) * 0.12));
    } else { g.font = `900 ${H * 0.38}px Georgia, serif`; g.textAlign = 'center'; g.fillText('I', W * 0.5, H * 0.58); }
    g.fillStyle = pal[2]; g.font = `800 ${H * 0.065}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(titles[k], W / 2, H * 0.9);
  } });
}
// what's on a table where people eat: plates with food, cups, a napkin holder
export function tableTop(ik, x, y, z, kind, r) {
  const food = { coffee: ['#c58a4a', '#e8c48a'], sweets: ['#8a4b26', '#c58a4a'], pizza: ['#e8b04a', '#c0392b'], sushi: ['#f4f1ea', '#e9765a'], asian: ['#f2d16b', '#b5562a'], mexican: ['#c9a36d', '#3c8d3a'], fastfood: ['#d9a441', '#c0392b'], restaurant: ['#8a5a36', '#3c8d3a'] }[kind] || ['#c9a36d', '#7a1f2b'];
  const n = 1 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * 0.32, pz = z + (r() - 0.5) * 0.15;
    if (kind === 'coffee' || kind === 'boba' || r() < 0.3) {
      const boba = kind === 'boba';
      ik.cyl(boba ? 'glass' : 'matte', px, y, pz, boba ? 0.045 : 0.04, boba ? 0.04 : 0.035, boba ? 0.16 : 0.11, { color: boba ? '#e8d3b0' : '#f4f1ea', seg: 12 });
      if (boba) { ik.cyl('matte', px, y + 0.005, pz, 0.038, 0.034, 0.05, { color: '#2a1a10', seg: 10 }); ik.tube('plastic', [px + 0.01, y + 0.1, pz], [px + 0.02, y + 0.24, pz], 0.006, 5); }
      else ik.cyl('matte', px, y + 0.11, pz, 0.042, 0.042, 0.012, { color: kind === 'coffee' ? '#3b2416' : '#f4f1ea', seg: 12 });
    } else {
      ik.cyl('matte', px, y, pz, 0.13, 0.12, 0.015, { color: '#f4f1ea', seg: 18 });
      const g = new THREE.SphereGeometry(0.07, 10, 6); g.scale(1.2, 0.45, 1);
      ik.geo('matte', g, px, y + 0.03, pz, { color: food[0] });
      ik.geo('matte', new THREE.SphereGeometry(0.035, 8, 5), px + 0.05, y + 0.035, pz + 0.03, { color: food[1] });
    }
  }
  if (r() < 0.5) ik.boxC('chrome', x + 0.25, y, z - 0.18, 0.1, 0.1, 0.05, { color: '#c8ccd0' });
}
