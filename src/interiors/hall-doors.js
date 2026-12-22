// Which campus buildings (beyond the hand-built ones) get a door, where it is, and what each one is (for hall.js).
//
// Every named university building that is not a residence, a parking deck, a plant or a shed, and the institutions
// beside campus (churches, museums, libraries, clinics, schools, city buildings), gets ONE door at its main entrance.
// Each door carries a description of its building for the generated interior:
//   hall = { type: 'classroom' | 'lab' | 'research' | 'library' | 'museum' | 'dining' | 'admin' | 'arts' | 'health' |
//            'gym' | 'chapel', name, bi, osm, floors, height (m), width (frontage, m), depth (m), area (m2), seed,
//            dept (the discipline or unit, for signs), rooms: [famous rooms to sign], facts: [true one-liners] }
//
// HALLS is the whole list, one row per building, keyed by its id in the map data (world.b[i][7]):
//   [osm, type, name, dept, [x, z] (the entrance, world metres; snapped onto the footprint), { rooms, facts, floors,
//    ifFree (a note: a house with a public life, which the homes provider may claim first),
//    door: [x, z, nx, nz] (the exact spot and outward normal, for an entrance the footprint does not show: a porch, the
//    foot of a modelled stair, a link; it is not snapped), step: false (no doorstep: modelled steps are there already),
//    leaf: a doorway drawn on the wall there, where the model has none of its own: 'pointed' (a church's pointed arch), or a
//    style of SETS below ('steel'), shop: the name the map's shop list has the building under, where it is another }]
// A row is skipped when its building has a hand-built interior, a storefront, or a door from another provider.
// The entrance points were set from the landmark modules (porticos, door bays, steps: src/landmarks/*.js), from the
// street each building is addressed on, or, for the rest, the wall facing the nearest street or walk; then checked
// in the game with outside screenshots. A building the game draws itself (not a landmark model) already shows a door:
// there the hall door goes to that drawn door. Facts are only ones we are sure of; leave the list empty rather than guess.
// Every hall door also gets a stone doorstep with a navy and orange mat outdoors (one instanced mesh), so the way in
// can be seen on walls that have no modelled doorway.
// The table was first written out by a script (rows in map-data order); from here on edit rows by hand.
//
// doors() runs once at load (a few ms): a snap per row and a small grid of the doors that already exist.

// hand-built interiors that are still being finished: never give these a generated door
const HERO_NAMES = new Set(['State Farm Center', 'Armory', 'Illini Union Bookstore', 'Krannert Center for the Performing Arts',
  'Business Instructional Facility', 'Ice Arena', 'Memorial Stadium']);
const CLEAR = 4;          // m: no door this close to an existing one
const SLIDE = [0, 5, -5, 9, -9, 14, -14, 20, -20];   // m along the wall, tried in turn when the spot is taken

const HALLS = [
  ["w49898797", "classroom", "Gregory Hall", "Journalism and History", [-77.0, 200.7], {"rooms": ["Gregory 112", "Gregory 100", "Gregory 223"], "facts": ["Named for John Milton Gregory, the first regent of the university.", "Home of the College of Media."], "step": false}],
  ["w49898804", "classroom", "Literatures, Cultures & Linguistics Building", "Languages and Linguistics", [51.9, 118.2], {"rooms": ["Lucy Ellis Lounge", "LCLB G46"], "facts": ["Opened in 1971 as the Foreign Languages Building.", "Campus legend says it was built to shelter a supercomputer. It was not."]}],
  ["w52158204", "lab", "Mechanical Engineering Laboratory", "Mechanical Science and Engineering", [56.1, -482.4], {"rooms": ["MEL 1001", "Innovation Studio"], "facts": ["The shops here have trained Illinois engineers since 1905."], "step": false}],
  ["w52158246", "admin", "Turner Student Services Building", "Student Affairs", [-229.6, -212.0], {"rooms": ["Office of the Dean of Students"], "facts": ["Named for Fred H. Turner, dean of students for decades."], "step": false}],
  ["w52158249", "lab", "Everitt Laboratory", "Bioengineering", [-90.0, -370.6], {"rooms": ["Everitt 2310", "Everitt 1306"], "facts": ["Named for William L. Everitt, dean of engineering.", "Home of electrical engineering until ECEB opened in 2014."], "step": false}],
  ["w60921443", "admin", "Harker Hall", "University of Illinois Foundation", [45.1, -184.6], {"door": [45.55, -175.5, 0, 1], "step": false, "facts": ["Built in the 1870s as the Chemistry Laboratory, designed by Nathan Ricker.", "One of the oldest buildings on campus."]}],
  ["w60961625", "classroom", "Wohlers Hall", "Gies College of Business", [-236.4, 414.4], {"rooms": ["Wohlers 141", "Wohlers 245"], "facts": ["Opened as Commerce West; renamed for alumnus Albert Wohlers."]}],
  ["w83023679", "library", "Funk ACES Library", "Agricultural, Consumer and Environmental Sciences", [176.2, 519.5], {"rooms": ["Heritage Room", "Reading Room"], "facts": ["The ACES Library, Information and Alumni Center opened in 2001."], "floors": 5, "shop": "Funk Library"}],
  ["w83023683", "classroom", "Education Building", "Education", [-207.7, 538.8], {"rooms": ["Education 22", "Education 2"], "facts": ["Designed by A. Richard Williams and opened in 1964."], "step": false}],
  ["w104338289", "classroom", "College of Law", "Law", [-343.9, 729.5], {"rooms": ["Max L. Rowe Auditorium", "Albert E. Jenner Jr. Law Library", "Courtroom"], "door": [-343.9, 729.5, 0, 1]}],
  ["w104433868", "museum", "Krannert Art Museum", "Art and Design", [-345.0, 613.0], {"rooms": ["Kinkead Pavilion", "Link Gallery"], "facts": ["Krannert Art Museum opened in 1961, a gift of Herman and Ellnora Krannert.", "It is the second largest fine art museum in Illinois."]}],
  ["w126563307", "health", "McKinley Health Center", "Student Health", [647.4, 505.6], {"rooms": ["Pharmacy", "Health Resource Center"], "facts": ["Named for Senator William B. McKinley, who paid for the first student hospital."], "step": false}],
  ["w128248718", "lab", "Edward R. Madigan Laboratory", "Agricultural Sciences", [286.9, 378.9], {"rooms": ["Madigan B102"], "facts": ["Named for Edward R. Madigan, U.S. Secretary of Agriculture and Illinois congressman."], "door": [286.94, 378.9, 0, -1], "step": false}],
  ["w137367398", "gym", "Irwin Indoor Football Facility", "Illinois Football", [-594.2, 683.5], {"rooms": ["Indoor Field"]}],
  ["w137367409", "classroom", "David Kinley Hall", "Economics and Political Science", [-87.3, 413.2], {"rooms": ["DKH 114", "DKH 119"], "facts": ["Named for David Kinley, university president from 1920 to 1930."], "step": false}],
  ["w137367429", "gym", "Activities and Recreation Center", "Recreation", [-789.2, 713.9]],
  ["w137367434", "gym", "Huff Hall", "Illinois Volleyball and Applied Health Sciences", [-502.5, 418.2], {"rooms": ["George Huff Gym", "Huff 112"], "facts": ["Home court of Illinois volleyball, wrestling and gymnastics.", "Named for George Huff, the athletic director who built Illinois sports."], "step": false}],
  ["w137367444", "arts", "Temple Hoyne Buell Hall", "Architecture, Landscape Architecture and Urban Planning", [-72.45, 582.05], {"rooms": ["Buell Atrium", "Buell 134"], "facts": ["Named for architect and alumnus Temple Hoyne Buell."], "door": [-72.45, 582.05, -0.983, 0.185]}],
  ["w137475332", "classroom", "Irwin Doctoral Study Hall", "Gies College of Business", [-184.6, 371.8], {"door": [-184.6, 371.79, 1, -0.011], "step": false}],
  ["w137475347", "classroom", "Natural History Building", "Geology and Integrative Biology", [77.3, -263.6], {"rooms": ["NHB 2079", "NHB 4024"], "facts": ["Designed by Nathan Ricker, the first graduate of an American architecture program.", "Opened in 1892; it is on the National Register of Historic Places."], "step": false}],
  ["w137475356", "museum", "Astronomical Observatory", "Astronomy", [91.8, 227.1], {"rooms": ["12-inch Refractor Dome"], "facts": ["Built in 1896; a National Historic Landmark.", "Joel Stebbins pioneered measuring starlight with electric photometers here."], "step": false}],
  ["w137475359", "lab", "Animal Sciences Laboratory", "Animal Sciences", [175.7, 409.9], {"rooms": ["ASL 150"]}],
  ["w137475368", "research", "Natural Resources Building", "Prairie Research Institute", [-159.9, 670.3], {"rooms": ["State Geological Survey", "Natural History Survey"], "facts": ["The state scientific surveys have worked from here since 1940."]}],
  ["w137475372", "classroom", "Mumford Hall", "Agricultural and Consumer Economics", [89.8, 411.5], {"rooms": ["Mumford 103"], "facts": ["Named for Herbert W. Mumford, dean of agriculture."], "step": false}],
  ["w137475373", "lab", "Agricultural Engineering Sciences Building", "Agricultural and Biological Engineering", [69.1, 540.0], {"rooms": ["AESB 208"]}],
  ["w137475379", "arts", "Architecture Building", "Architecture", [-160.5, 460.7], {"rooms": ["Plym Auditorium", "Ricker Library", "Temple Buell Gallery"], "facts": ["Designed by Charles A. Platt and finished in 1928.", "Ricker Library is named for Nathan Ricker."], "step": false}],
  ["w137475383", "gym", "Stock Pavilion", "Animal Sciences", [2.6, 717.5], {"rooms": ["Show Arena"], "facts": ["Built for livestock judging; students still show cattle on its dirt floor."], "floors": 2, "door": [2.61, 717.51, 0.007, 1]}],
  ["w137480084", "research", "National Soybean Research Center", "Crop Sciences", [388.4, 661.2], {"rooms": ["Soybean Innovation Lab"], "step": false}],
  ["w137480094", "classroom", "Turner Hall", "Crop Sciences", [222.7, 493.2], {"rooms": ["Turner W-109", "Turner Hall Greenhouse"], "facts": ["Named for Jonathan Baldwin Turner, who campaigned for the land-grant colleges."], "door": [222.7, 493.2, -1, 0.0075], "step": false}],
  ["w137480102", "arts", "Art Annex Studio 1", "Art and Design", [156.6, 629.2], {"rooms": ["Sculpture Studio"]}],
  ["w137480108", "lab", "Agricultural Bioprocess Laboratory", "Food Science", [140.8, 669.5], {"rooms": ["Pilot Plant"]}],
  ["w137490801", "arts", "Smith Memorial Hall", "Music", [126.0, 180.8], {"rooms": ["Smith Recital Hall", "Smith Memorial Room"], "facts": ["Named for trustee Thomas J. Smith, whose gift paid for a music building.", "Opened in 1920."], "step": false}],
  ["w137490808", "classroom", "Davenport Hall", "Anthropology and Geography", [54.7, 16.8], {"rooms": ["Davenport 109A"], "facts": ["Built as the Agriculture Building; named for Dean Eugene Davenport.", "The carving over the Quad doors praises the soil of Illinois."], "door": [54.74, 16.82, -1, 0.01], "step": false}],
  ["w137490830", "lab", "Noyes Laboratory", "Chemistry", [63.7, -120.0], {"rooms": ["Noyes 100", "Noyes 217", "Noyes 163"], "facts": ["Opened in 1902 and later named for chemist William A. Noyes.", "A National Historic Chemical Landmark."], "step": false}],
  ["w137624122", "admin", "Engineering Hall", "Grainger College of Engineering", [18.7, -371.4], {"rooms": ["Engineering Hall 106B1"], "facts": ["Opened in 1894; the deans of engineering have their offices here."], "step": false}],
  ["w137624124", "classroom", "Materials Science and Engineering Building", "Materials Science and Engineering", [93.3, -371.7], {"rooms": ["MSEB 100", "MSEB 119"], "facts": ["Built as the Metallurgy and Mining Building."], "step": false}],
  ["w137624127", "lab", "Talbot Laboratory", "Aerospace Engineering", [-59.3, -500.7], {"rooms": ["Talbot 103", "Talbot 104"], "facts": ["Named for Arthur Newell Talbot, a pioneer of reinforced concrete.", "A three-million-pound testing machine once stood in its crane bay."], "step": false}],
  ["w137624140", "library", "Grainger Engineering Library", "Public Library", [5.2, -548.9]],
  ["w137759336", "classroom", "Medical Sciences Building", "Medicine", [158.3, -127.0], {"rooms": ["MSB 274 Auditorium"], "facts": ["Home of the Carle Illinois College of Medicine, the first engineering-based medical school."], "step": false}],
  ["w137759337", "lab", "Roger Adams Laboratory", "Chemistry and Biochemistry", [159.1, -47.0], {"rooms": ["RAL 116", "RAL 432"], "facts": ["Named for organic chemist Roger Adams, who led the department for 28 years."]}],
  ["w137759340", "lab", "Chemical and Life Sciences Laboratory B and C", "Chemical and Life Sciences", [261.9, -80.8], {"rooms": ["CLSL B102", "The Landing"], "door": [261.9, -80.75, 0, 1]}],
  ["w137759341", "lab", "Chemical and Life Sciences Laboratory A", "Chemistry", [261.5, -64.7], {"door": [255.6, 18.25, 0, 1], "rooms": ["CLSL A118"]}],
  ["w137759342", "lab", "Morrill Hall", "Molecular and Cellular Biology", [262.3, -155.7], {"rooms": ["Morrill 150"], "facts": ["Named for Justin Morrill, whose 1862 act created the land-grant universities."], "step": false}],
  ["w137759344", "lab", "Burrill Hall", "Molecular and Integrative Physiology", [175.6, -191.8], {"rooms": ["Burrill 124", "Burrill 140"], "facts": ["Named for Thomas J. Burrill, who showed that bacteria can cause plant disease."], "step": false}],
  ["w137918148", "gym", "Freer Hall", "Kinesiology and Community Health", [353.3, 287.9], {"rooms": ["Freer Pool", "Freer Gym"], "facts": ["Opened in 1931 as the Women's Gymnasium; named for Louise Freer."], "step": false}],
  ["w137918154", "classroom", "Sidney Lu Mechanical Engineering Building", "Mechanical Science and Engineering", [206.3, -372.7], {"rooms": ["LuMEB 1043", "LuMEB 2005"], "facts": ["Named for alumnus Sidney Lu."], "door": [206.31, -372.7, 0.017, 1]}],
  ["w137918159", "classroom", "Bevier Hall", "Food Science and Human Nutrition", [259.3, 283.0], {"rooms": ["Bevier Cafe", "Spice Box", "Bevier 180"], "facts": ["Named for Isabel Bevier, who built the home economics program.", "Students run the Bevier Cafe and the Spice Box restaurant."], "step": false}],
  ["w137918165", "lab", "Ceramics Kiln House", "Materials Science and Engineering", [236.5, -460.5], {"door": [239.35, -453.8, 0, 1], "step": false, "rooms": ["Kiln Room"]}],
  ["w137918168", "gym", "Campus Recreation Center East", "Recreation", [475.0, 327.5]],
  ["w137918171", "research", "Carl R. Woese Institute for Genomic Biology", "Genomic Biology", [188.8, 286.1], {"rooms": ["Array Cafe", "IGB 612"], "facts": ["Named for Carl Woese, the Illinois microbiologist who discovered the archaea."], "door": [188.82, 286.07, -1, 0.008]}],
  ["w137918172", "lab", "Ceramics Building", "Materials Science and Engineering", [261.3, -459.5], {"rooms": ["Ceramics 218"], "facts": ["Dedicated in 1916 for the ceramic engineering department."], "step": false}],
  ["w137918177", "lab", "Nuclear Radiation Laboratory", "Nuclear, Plasma and Radiological Engineering", [261.6, -427.0], {"step": false}],
  ["w137918183", "classroom", "Transportation Building", "Industrial and Enterprise Systems Engineering", [160.6, -480.0], {"rooms": ["Transportation 101", "Transportation 114"], "facts": ["Built for railway engineering, when Illinois had its own test cars and track."], "door": [160.6, -480.03, -1, 0.03], "step": false}],
  ["w137918184", "chapel", "Wesley United Methodist Church", "Wesley Foundation", [188.0, -294.8], {"rooms": ["Great Hall", "Etc. Coffeehouse"]}],
  ["w138048550", "admin", "Bielfeldt Athletic Administration Building", "Illinois Athletics", [-407.5, 1206.7], {"rooms": ["Hall of Fame Lobby"], "door": [-407.54, 1206.72, 0.432, -0.902], "step": false}],
  ["w138048568", "gym", "Ubben Basketball Complex", "Illinois Basketball", [-352.9, 1256.0], {"rooms": ["Practice Courts"]}],
  ["w138183408", "admin", "Coble Hall", "Graduate College", [-164.1, -155.2], {"step": false}],
  ["w138183424", "admin", "Swanlund Administration Building", "University Administration", [-238.6, -175.7], {"facts": ["Named for Maybelle Leland Swanlund, one of the university's great benefactors."], "step": false}],
  ["w138183446", "arts", "Harding Band Building", "Illinois Bands", [-284.6, 285.4], {"rooms": ["Band Rehearsal Hall"], "facts": ["Home of the Marching Illini.", "It houses the Sousa Archives and Center for American Music."], "step": false}],
  ["w138260130", "arts", "Japan House", "Japanese Arts and Culture", [782.0, 1596.7], {"rooms": ["Tea Rooms", "Tea Garden"], "facts": ["Tea ceremony has been taught at Illinois since the 1960s."], "ifFree": 1, "step": false}],
  ["w138260136", "research", "NCSA Petascale Computing Facility", "Supercomputing", [-1241.5, 1296.8], {"rooms": ["Machine Room"], "facts": ["Built for the Blue Waters supercomputer."], "door": [-1241.55, 1296.8, 1, -0.008]}],
  ["w138260142", "research", "Illinois Simulator Laboratory", "Beckman Institute", [342.7, 1837.9], {"rooms": ["Driving Simulator", "Flight Simulator"]}],
  ["w138260144", "research", "Caterpillar Building", "Research Park", [-963.7, 1648.8], {"door": [-963.7, 1648.8, 1, -0.002]}],
  ["w138260147", "research", "I Building", "Research Park", [-1102.8, 1618.8], {"door": [-1102.79, 1618.8, -0.022, 1]}],
  ["w138260156", "research", "Atkins Building", "Research Park", [-1080.8, 1484.9]],
  ["w138260157", "classroom", "Veterinary Medicine Basic Sciences Building", "Veterinary Medicine", [520.9, 1654.0], {"rooms": ["Anatomy Lab", "Vet Med Library"]}],
  ["w138260166", "lab", "Horticulture Field Laboratory", "Crop Sciences", [1081.8, 1188.3], {"step": false}],
  ["w138383863", "admin", "State Regional Office Building", "State of Illinois", [-1040.9, 2174.8], {"door": [-1040.9, 2174.8, -0.006, 1]}],
  ["w138383869", "research", "Z-2 Building", "Research Park", [-1052.3, 1909.1], {"door": [-1052.3, 1909.1, 0.004, -1]}],
  ["w138383881", "research", "Info Tech Center", "Research Park", [-1020.2, 2042.6], {"door": [-1020.2, 2042.6, 0.969, 0.246]}],
  ["w138383888", "classroom", "Illinois Fire Service Institute", "Fire Service Institute", [-1403.2, 2295.7], {"rooms": ["Training Classroom"], "door": [-1403.25, 2295.7, 0, -1]}],
  ["w138484186", "admin", "University YMCA", "University YMCA", [-158.5, 85.6], {"rooms": ["Latzer Hall", "Murphy Lounge"], "facts": ["The University YMCA has served students since 1873."]}],
  ["w138484201", "chapel", "The Chapel of Saint John the Divine", "Episcopal Campus Ministry", [-155.3, 188.3], {"door": [-157.55, 185.3, 1, 0], "leaf": "pointed", "rooms": ["Nave"]}],
  ["w138484204", "classroom", "Psychology Building", "Psychology", [-230.7, -36.6], {"rooms": ["Psychology 100", "Psychology 23"], "floors": 8, "door": [-230.68, -36.63, -0.02, -1]}],
  ["w138484220", "chapel", "Community United Church of Christ", "Campus Ministry", [-281.7, -86.0], {"door": [-281.7, -85.95, 1, -0.025], "step": false}],
  ["w138484221", "admin", "Student Services Arcade Building", "Student Financial Aid", [-155.7, -266.3], {"rooms": ["Career Center"], "door": [-155.65, -266.34, 1, -0.011]}],
  ["w138484236", "chapel", "University Lutheran Church", "Campus Ministry", [-223.9, 43.2], {"door": [-223.9, 43.2, 0.014, 1]}],
  ["w138519992", "classroom", "University Laboratory High School", "Uni High", [165.1, -609.3], {"rooms": ["Uni 106"], "facts": ["Several Nobel laureates went to Uni High."]}],
  ["w138519996", "research", "Coordinated Science Laboratory", "Coordinated Science Laboratory", [52.3, -838.5], {"rooms": ["CSL B02", "CSL 141"], "facts": ["Founded in 1951 as the Control Systems Laboratory."]}],
  ["w138520002", "gym", "Kenney Gym", "Campus Recreation", [-100.8, -611.9], {"rooms": ["Kenney Gym"], "facts": ["The Men's Old Gym: Illinois basketball played here before Huff Hall opened in 1925."], "door": [-100.82, -611.94, 0.007, 1], "step": false}],
  ["w138520004", "gym", "Kenney Gym Annex", "Naval ROTC and Campus Recreation", [-34.2, -616.2], {"rooms": ["Kenney Gym Annex"], "facts": ["Designed by Nathan Ricker as a drill hall."]}],
  ["w138520010", "lab", "Newmark Civil Engineering Laboratory", "Civil and Environmental Engineering", [7.7, -735.1], {"rooms": ["Newmark 1311", "Crane Bay", "Newmark 2311"], "facts": ["Named for Nathan M. Newmark, who made tall buildings safer in earthquakes."]}],
  ["w138520011", "research", "Digital Computer Laboratory", "Technology Services", [111.6, -631.7], {"rooms": ["DCL 1320", "DCL 1310"], "facts": ["Built in 1958 for the ILLIAC computers.", "PLATO, the first computer-based teaching system, grew up at Illinois."]}],
  ["w138520016", "research", "National Center for Supercomputing Applications", "Supercomputing", [204.5, -848.2], {"rooms": ["NCSA Auditorium (1122)", "NCSA 1030"], "facts": ["NCSA Mosaic, the browser that opened the web to everyone, was written at NCSA in 1993."]}],
  ["w138520017", "chapel", "Wesley Campus Ministries", "Campus Ministry", [265.8, -320.0]],
  ["w138520025", "research", "Beckman Institute for Advanced Science and Technology", "Advanced Science and Technology", [-12.0, -905.4], {"rooms": ["Beckman Auditorium (1025)", "Beckman 1005", "Beckman Cafe"], "facts": ["Founded with a gift from Arnold and Mabel Beckman; opened in 1989."], "door": [-12.0, -905.4, 0.0168, 1]}],
  ["w138520030", "gym", "University High School Gymnasium", "Uni High", [211.7, -667.9], {"rooms": ["Uni Gym"], "step": false}],
  ["w139208787", "admin", "City Building", "Public Service", [-1379.0, -1006.3], {"door": [-1378.95, -1006.3, -1, 0]}],
  ["w139208788", "library", "Champaign Public Library", "Public Library", [-1605.8, -463.9]],
  ["w142439009", "research", "Advanced Computation Building", "Computing Research", [431.6, -585.0], {"facts": ["Built for the ILLIAC IV supercomputer project."]}],
  ["w142439013", "research", "Engineering Sciences Building", "Physics and Materials Research", [343.1, -581.6], {"rooms": ["ESB 190"], "door": [343.05, -581.6, 0.007, -1]}],
  ["w142439014", "classroom", "Astronomy Building", "Astronomy", [538.3, -377.0], {"rooms": ["Astronomy 134"]}],
  ["w142439016", "research", "Frederick Seitz Materials Research Laboratory", "Materials Research", [322.9, -465.5], {"rooms": ["MRL 190", "Central Research Facilities"], "facts": ["Named for physicist Frederick Seitz."], "door": [322.95, -465.5, -1, 0.007], "step": false}],
  ["w142439017", "lab", "Loomis Laboratory of Physics", "Physics", [294.9, -380.9], {"rooms": ["Loomis 141", "Loomis 151", "Loomis 144"], "facts": ["Named for Wheeler Loomis, who built the physics department.", "John Bardeen, the only person with two Nobel Prizes in Physics, taught here."]}],
  ["w142439023", "research", "Superconductivity Center", "Physics", [322.2, -519.7], {"door": [322.25, -519.7, -1, 0.006]}],
  ["w144480164", "gym", "Henry Dale and Betty Smith Football Center", "Illinois Football", [-542.2, 853.0], {"rooms": ["Weight Room"]}],
  ["w151319469", "gym", "Orchard Downs Community Center", "Recreation", [1161.6, 1804.9], {"step": false}],
  ["w175621724", "arts", "Canopy Club", "Live Music", [297.4, 94.3], {"door": [297.35, 94.32, -1, 0], "step": false}],
  ["w175621683", "admin", "Asian American Cultural Center", "Student Affairs", [198.5, 120.5], {"rooms": ["Lounge"], "ifFree": 1, "door": [198.46, 120.5, 0.022, 1]}],  ["w175621701", "chapel", "Channing-Murray Foundation", "Channing-Murray Foundation", [170.2, 56.5], {"rooms": ["Red Herring Restaurant"], "ifFree": 1}],
  ["w175621718", "admin", "Bruce D. Nesbitt African American Cultural Center", "Student Affairs", [172.4, 140.7], {"rooms": ["Lounge"], "ifFree": 1, "door": [172.43, 140.7, 0.013, 1]}],
  ["w175628227", "classroom", "Early Child Development Laboratory", "Human Development and Family Studies", [529.2, 167.9]],
  ["w175628230", "classroom", "Child Development Laboratory", "Human Development and Family Studies", [440.0, 175.7], {"rooms": ["Observation Booths"], "step": false}],
  ["w175628240", "admin", "Institute of Government and Public Affairs", "Government and Public Affairs", [502.2, 170.0], {"door": [502.25, 169.96, 0, -1], "step": false}],
  ["w175637436", "museum", "Spurlock Museum of World Cultures", "World Cultures", [552.0, -21.5], {"rooms": ["Knight Auditorium", "Central Core Gallery"], "facts": ["The collections began in 1911 as museums on the fourth floor of Lincoln Hall.", "Opened in this building in 2002."], "door": [552.0, -21.5, 0.012, 1]}],
  ["w175637438", "admin", "Admissions and Records Building", "Undergraduate Admissions", [555.5, -137.9], {"rooms": ["Visitor Center"], "step": false}],
  ["w175637443", "admin", "Levis Faculty Center", "Faculty Center", [517.4, -164.1], {"rooms": ["Levis Music Room", "Reading Room"], "step": false}],
  ["w175637445", "admin", "Alice Campbell Alumni Center", "Alumni Association", [619.6, -96.3], {"rooms": ["Alumni Welcome Gallery"], "facts": ["Named for alumna Alice Campbell."], "door": [619.64, -96.3, -0.0137, -1], "step": false}],
  ["w207769698", "chapel", "Cohen Center for Jewish Life", "Illini Hillel", [-393.1, -163.6], {"rooms": ["Sanctuary", "Library"]}],
  ["w220347990", "admin", "Henry Administration Building", "University Administration", [-58.8, -121.5], {"rooms": ["Office of the Registrar"], "facts": ["Named for David Dodds Henry, university president from 1955 to 1971."], "door": [-58.8, -121.5, 1, -0.02], "step": false}],
  ["w220347992", "lab", "Chemistry Annex", "Chemistry", [126.3, -40.8], {"rooms": ["Chem Annex 1024"], "facts": ["General chemistry labs: most Illinois students titrate here at least once."], "door": [126.3, -40.75, 1, 0], "step": false}],
  ["w225864307", "classroom", "School of Information Sciences", "Information Sciences", [-388.2, -52.9], {"rooms": ["iSchool 126"], "facts": ["The library school here dates back to 1893."], "door": [-388.2, -52.9, 0, -1], "step": false}],
  ["w229692444", "admin", "Irwin Academic Center", "Illinois Athletics", [-497.8, 185.8], {"rooms": ["Study Hall"], "door": [-497.8, 185.8, -0.007, 1]}],
  ["w229945850", "classroom", "Speech and Hearing Science Building", "Speech and Hearing Science", [-284.0, -33.0], {"rooms": ["Audiology Clinic"], "step": false}],
  ["w233198327", "classroom", "Holy Cross School", "School", [-1907.9, -789.1], {"step": false}],
  ["w233198353", "chapel", "Holy Cross Church", "Congregation", [-1841.2, -869.4], {"step": false}],
  ["w236353762", "chapel", "Stonecreek Church", "Congregation", [1579.3, 2451.6], {"step": false}],
  ["w236355203", "classroom", "Urbana High School", "School", [1741.3, 388.0]],
  ["w236498117", "admin", "Champaign County Courthouse", "Public Service", [1785.5, -489.1], {"step": false}],
  ["w236498127", "library", "Urbana Free Library", "Public Library", [1507.3, -453.6]],
  ["w236498128", "chapel", "Urbana First United Methodist Church", "Congregation", [1571.7, -330.7], {"step": false}],
  ["w236498254", "admin", "US District Court Clerk", "Public Service", [1844.8, -457.0], {"step": false}],
  ["w243732569", "admin", "Public Safety Building", "University Police", [316.3, -612.5]],
  ["w244908521", "gym", "The Salvation Army Corps Community Center", "Recreation", [-2535.9, -1437.8]],
  ["w245340104", "admin", "Champaign Police Department", "Public Service", [-1031.8, -1006.4], {"step": false}],
  ["w245914458", "admin", "Urbana City Hall", "Public Service", [1906.7, -315.7], {"step": false}],
  ["w259492705", "arts", "Campbell Hall for Public Telecommunication", "Illinois Public Media", [295.3, -839.2], {"rooms": ["WILL Studio A"], "facts": ["Home of WILL radio and television."]}],
  ["w259492706", "research", "Computing Applications Building", "Computing", [-228.0, -572.9]],
  ["w260125649", "chapel", "St. John's Chapel", "St. John's Catholic Newman Center", [-241.6, 194.8], {"rooms": ["Nave"], "door": [-241.61, 194.85, 0.013, 1], "step": false}],
  ["w265726375", "dining", "Ikenberry Dining Center", "University Housing Dining", [-682.3, 445.2], {"rooms": ["Ikenberry Dining Center", "57 North", "Caffeinator"], "facts": ["Students call it the Ike."]}],
  ["w274712210", "admin", "Environmental Health and Safety Building", "Division of Research Safety", [547.8, -521.7], {"door": [547.8, -521.7, 1, -0.003], "step": false}],
  ["w275614094", "chapel", "Canaan Baptist Church", "Congregation", [1328.3, -659.8], {"step": false}],
  ["w275860063", "arts", "Virginia Theater", "Performing Arts", [-1540.8, -1066.8]],
  ["w275864977", "admin", "Printing and Photographic Services", "Document Services", [-1102.0, 282.1], {"step": false}],
  ["w275864982", "research", "Geological Survey Laboratory", "Illinois State Geological Survey", [-1187.9, 341.3], {"rooms": ["Core Library"], "step": false}],
  ["w275864983", "admin", "Personal Services Building", "Human Resources", [-1142.8, 300.2], {"step": false}],
  ["w275865025", "admin", "Police Training Institute", "Police Training Institute", [-515.8, 102.3], {"door": [-515.83, 102.3, -1, 0], "step": false}],
  ["w284332667", "chapel", "Bethel African Methodist Episcopal Church", "Congregation", [-525.8, -1091.9], {"door": [-525.75, -1091.9, -0.009, -1], "step": false}],
  ["w284332669", "health", "Carle Neuroscience Institute", "Health Care", [691.8, -1190.0]],
  ["w284332673", "chapel", "Emmanuel Memorial Episcopal Church", "Congregation", [-1612.3, -1008.3], {"door": [-1612.35, -1008.3, 0, 1]}],
  ["w284332679", "chapel", "Champaign Park Avenue Seventh-Day Adventist Church", "Congregation", [-721.2, -1122.2], {"door": [-721.2, -1122.2, 0, 1]}],
  ["w284332681", "chapel", "Salem Baptist Church", "Congregation", [-401.2, -1120.3], {"door": [-401.21, -1120.3, 0.022, 1]}],
  ["w286198559", "health", "Medical Office Building", "Health Care", [-53.8, -1093.3], {"door": [-53.84, -1093.3, 0.002, -1]}],
  ["w332088964", "admin", "Physical Plant Service Building", "Facilities and Services", [-1237.3, 942.4], {"door": [-1237.3, 942.4, 1, -0.002], "leaf": "steel"}],
  ["w358727577", "chapel", "St. Patrick Catholic Church", "Congregation", [844.1, -811.6]],
  ["w361073577", "chapel", "Stone Creek Church", "Campus Ministry", [566.1, -628.6]],
  ["w402039737", "arts", "The Station Theatre", "Performing Arts", [1609.4, -826.5]],
  ["w402079643", "museum", "Round Barn", "Animal Sciences", [233.6, 1512.3], {"rooms": ["Hay Loft"], "facts": ["The three round dairy barns were built between 1907 and 1913.", "They are on the National Register of Historic Places."]}],
  ["w402079644", "museum", "Round Barn", "Animal Sciences", [269.1, 1504.6], {"rooms": ["Hay Loft"], "facts": ["The three round dairy barns were built between 1907 and 1913.", "They are on the National Register of Historic Places."]}],
  ["w402079645", "museum", "Round Barn", "Animal Sciences", [321.8, 1474.1], {"rooms": ["Hay Loft"], "facts": ["The three round dairy barns were built between 1907 and 1913.", "They are on the National Register of Historic Places."]}],
  ["w402079646", "museum", "Round Barn", "Animal Sciences", [210.9, 1477.2], {"rooms": ["Hay Loft"], "facts": ["The three round dairy barns were built between 1907 and 1913.", "They are on the National Register of Historic Places."]}],
  ["w450124288", "chapel", "Faith United Methodist Church", "Congregation", [-2627.9, 1385.8], {"step": false}],
  ["w450124302", "chapel", "Good Shepherd Lutheran Church", "Congregation", [-2636.5, 2013.5], {"step": false}],
  ["w450180110", "chapel", "Grace Lutheran Church", "Congregation", [-2678.2, -664.5], {"step": false}],
  ["w450294793", "admin", "Champaign Unit 4 School District Administrative Center", "Public Service", [-1945.4, 2574.0]],
  ["w450294794", "chapel", "The Church of Jesus Christ of Latter-day Saints", "Congregation", [-2183.1, 2529.2], {"step": false}],
  ["w450294805", "classroom", "Academy High", "School", [-2072.9, 1734.8]],
  ["w450294812", "classroom", "Hidaya Academy", "School", [-1844.8, 1729.4]],
  ["w477622561", "lab", "Civil and Environmental Engineering Building", "Civil and Environmental Engineering", [118.6, -819.5], {"rooms": ["Hydrosystems Laboratory"], "facts": ["The Ven Te Chow Hydrosystems Laboratory models rivers indoors."], "door": [118.6, -819.51, 1, -0.008]}],
  ["w507635518", "chapel", "First Mennonite Church", "Campus Ministry", [638.4, -615.3], {"door": [638.36, -615.3, 0.011, 1]}],
  ["w523946030", "classroom", "Wolfe School", "School", [-508.5, -438.7], {"step": false}],
  ["w552131065", "classroom", "Yeh Student Center", "Civil and Environmental Engineering", [95.8, -765.2], {"rooms": ["Yeh 1310", "Yeh 2310"], "facts": ["A gift of alumnus M.T. Geoffrey Yeh."]}],
  ["w559791914", "research", "Nuclear Physics Lab", "Physics", [-1310.2, 592.9], {"step": false}],
  ["w559791915", "research", "Nuclear Physics Laboratory", "Physics", [-1250.0, 568.5], {"step": false}],
  ["w559791920", "admin", "University Press Building", "University of Illinois Press", [-1349.2, 770.6], {"facts": ["The University of Illinois Press was founded in 1918."], "step": false}],
  ["w562404765", "chapel", "University Baptist Church", "Campus Ministry", [-560.1, -80.5], {"door": [-560.1, -80.5, 0.011, 1], "step": false}],
  ["w562607689", "classroom", "School of Labor and Employment Relations", "Labor and Employment Relations", [-352.5, 201.4], {"rooms": ["LER 47"], "step": false}],
  ["w562609204", "lab", "Optical Physics Engineering Building", "Engineering", [-195.0, -450.5], {"step": false}],
  ["w573357335", "chapel", "St. Mary Catholic Church", "Congregation", [-200.4, -1128.4], {"step": false}],
  ["w585465867", "chapel", "New Covenant Fellowship", "Congregation", [-1518.5, -806.5], {"step": false}],
  ["w585465887", "health", "Christie Clinic", "Health Care", [-1426.6, -892.0], {"leaf": "steel"}],
  ["w585465888", "health", "Christie Clinic Radiation Oncology", "Health Care", [-1503.1, -975.6]],
  ["w593415958", "health", "Promise Healthcare", "Health Care", [-1392.9, 140.4]],
  ["w605445344", "museum", "University of Illinois Pollinatarium", "Entomology", [1073.1, 2219.5], {"rooms": ["Observation Hive"], "facts": ["A science centre all about bees and other pollinators."], "step": false}],
  ["w609564422", "chapel", "Dublin Street Church of Christ", "Congregation", [-19.4, -1543.5], {"step": false}],
  ["w609564431", "chapel", "Greater Holy Temple Church", "Congregation", [-125.8, -1502.7], {"step": false}],
  ["w609564433", "chapel", "GHTC Fellowship Hall", "Congregation", [-59.4, -1518.6], {"step": false}],
  ["w613892707", "chapel", "First United Methodist Church", "Congregation", [-1604.2, -1222.1], {"door": [-1604.23, -1222.1, 0, 1]}],
  ["w613892708", "arts", "Springer Cultural Center", "Performing Arts", [-1545.6, -1235.3], {"door": [-1545.6, -1235.35, 1, 0.014], "step": false}],
  ["w614481860", "chapel", "First Presbyterian Church", "Congregation", [-1711.9, -1219.9], {"step": false}],
  ["w614573863", "health", "Christie Clinic Leadership Center", "Health Care", [-1604.5, -790.5]],
  ["w615956996", "gym", "Phillips Recreation Center", "Recreation", [1157.5, -564.9]],
  ["w616176642", "classroom", "Cooperative Nursery School", "School", [1062.3, -422.1]],
  ["w616176643", "chapel", "First Presbyterian Church of Urbana", "Congregation", [1027.6, -377.8], {"step": false}],
  ["w616176649", "chapel", "Unitarian Universalist Church of Urbana-Champaign", "Congregation", [1323.4, -332.6], {"step": false}],
  ["w617097406", "chapel", "Three Hierarchs Greek Orthodox Church", "Congregation", [-1888.9, 1895.0], {"step": false}],
  ["w620401486", "health", "Zarbuck Chiropractic Clinic", "Health Care", [831.8, -587.5], {"door": [831.75, -587.45, -1, 0]}],
  ["w620963181", "library", "Oak Street Library Facility", "University Library", [-1237.8, -111.6], {"rooms": ["High-Density Stacks"], "facts": ["Millions of volumes wait here on shelves about forty feet high."], "step": false}],
  ["w623506584", "admin", "Chez Veterans Center", "Center for Wounded Veterans in Higher Education", [579.5, 141.2], {"step": false}],
  ["w626446443", "lab", "Meat Science Laboratory", "Animal Sciences", [360.9, 879.5], {"rooms": ["Meat Salesroom"], "facts": ["The student-staffed salesroom sells meat cut right here."], "shop": "Meat Science Lab"}],
  ["w643246733", "arts", "Busey's Hall / Princess Theater", "Performing Arts", [1604.0, -577.0]],
  ["w650908947", "health", "Carle Foundation Hospital Research", "Health Care", [1667.6, -799.0]],
  ["w651220072", "classroom", "Canaan Academy", "School", [1325.6, -700.0], {"step": false}],
  ["w651220216", "health", "Carle Center for Quality Excellence", "Health Care", [881.0, -989.7]],
  ["w724636543", "health", "Carle Addiction Recovery Center", "Health Care", [1153.8, -1154.8]],
  ["w724636544", "health", "Carle Foundation Hospital South Clinic", "Health Care", [1141.5, -965.4]],
  ["w742732549", "chapel", "The Church of Jesus Christ of Latter-day Saints Institute of Religion", "Campus Ministry", [691.9, -256.5]],
  ["w772527863", "chapel", "Korean Church of Champaign-Urbana", "Congregation", [1000.0, -383.2]],
  ["w846265155", "health", "Carle Orthopedics and Sports Medicine", "Health Care", [-887.2, 2551.9]],
  ["w850641100", "chapel", "Hessel Park Church", "Congregation", [-2288.9, 983.2], {"step": false}],
  ["w899247176", "classroom", "International Studies Building", "Global Studies", [-394.8, 15.4], {"rooms": ["ISB 101"], "door": [-394.8, 15.4, -1, 0.009], "step": false}],
  ["w899305029", "dining", "Illinois Street Dining Center", "University Housing Dining", [484.7, -326.0], {"rooms": ["ISR Dining Room", "Grillworks"], "door": [484.69, -326.0, -0.011, -1]}],
  ["w900185291", "arts", "Siebel Center for Design", "Design", [-489.5, 506.7], {"rooms": ["Sunken Garden", "Shop", "Starlight Gallery"], "facts": ["A gift of alumnus Thomas M. Siebel."]}],
  ["w903201299", "admin", "Champaign County Sheriff's Office", "Public Service", [1790.3, -642.4], {"step": false}],
  ["w904628673", "chapel", "First Church of Christ Scientist", "Congregation", [1187.8, 17.0], {"step": false}],
  ["w905651138", "chapel", "Koinonia House", "Campus Ministry", [-616.8, -80.6]],
  ["w910533657", "chapel", "McKinley Memorial Presbyterian Church", "Campus Ministry", [-430.8, -143.0], {"door": [-430.75, -143.03, 1, -0.007], "step": false}],
  ["w1127856717", "gym", "Susan and Clint Atkins Baseball Training Center", "Illinois Baseball", [-316.4, 1098.05], {"rooms": ["Batting Cages"]}],
  ["w1127856718", "gym", "Rex and Alice A. Martin Softball Training Center", "Illinois Softball", [77.5, 1093.6], {"rooms": ["Batting Cages"]}],
  ["w1264844582", "classroom", "Steven S. Wymer Hall", "Gies College of Business", [-394.5, 393.9], {"rooms": ["Wymer Auditorium"]}],
  ["w1264844586", "admin", "University of Illinois Foundation", "University of Illinois Foundation", [-644.4, 1462.8]],
  ["w1284914876", "health", "Gibson Health of Urbana", "Health Care", [1986.3, -1130.3]],
  ["w1314950064", "lab", "Nuclear Engineering Laboratory", "Nuclear, Plasma and Radiological Engineering", [219.1, -496.9], {"facts": ["A TRIGA research reactor ran here from 1960 to 1998."], "step": false}],
  ["w1315120803", "gym", "Douglass Community Center", "Recreation", [-317.2, -1801.9]],
  ["w1323094257", "chapel", "Morning Star Free Will Baptist Church", "Congregation", [-16.1, -1773.2], {"step": false}],
  ["w1356709622", "library", "Champaign Public Library - Douglass Branch", "Public Library", [-362.9, -1760.2]],
  ["w1370732651", "arts", "Music Building", "Music", [334.4, 130.6], {"rooms": ["Music Building Auditorium", "Practice Rooms"]}],
  ["w1374194691", "dining", "Lincoln Avenue Dining Hall", "University Housing Dining", [590.5, 380.0], {"rooms": ["LAR Dining Room", "Field of Greens"], "shop": "Lincoln/Allen Dining Hall"}],
  ["w1374253572", "library", "Music and Performing Arts Library", "Music", [372.2, 61.5], {"rooms": ["Listening Room"]}],
  ["w1374550510", "health", "Carle Foundation Hospital North Building", "Health Care", [953.6, -1119.8]],
  ["w1418486738", "admin", "Bennett Administrative Center", "Public Service", [1693.6, -633.8]],
  ["w1476904811", "chapel", "Apostolic Faith Church", "Congregation", [-2648.1, -1913.7], {"step": false}],
  ["w1498328146", "chapel", "All Souls Presbyterian Church", "Congregation", [1529.9, -215.1], {"step": false}],
  ["r7997384", "admin", "Disability Resources and Educational Services", "Disability Resources and Educational Services", [-1239.8, 435.8], {"rooms": ["Wheelchair Basketball Gym"], "facts": ["Illinois began the first full program for college students with disabilities in 1948, led by Tim Nugent."], "step": false}],
  ["r8096057", "classroom", "Urbana Middle School", "School", [1757.5, 416.3], {"step": false}],
  ["r8128904", "research", "Children's Research Center", "Children and Family Research", [-1141.1, 2293.9], {"door": [-1141.1, 2293.9, 1, 0.004]}],
  ["r8636142", "classroom", "Doris Kelley Christopher Hall", "Human Development and Family Studies", [650.7, 130.4], {"rooms": ["Family Resiliency Center"], "facts": ["Named for alumna Doris Kelley Christopher, founder of The Pampered Chef."]}],
  ["r8728230", "gym", "Atkins Tennis Center", "Illinois Tennis", [20.25, 1232.0], {"rooms": ["Indoor Courts"], "shop": "Outdoor Tennis Courts"}],
  ["r8840903", "research", "Nick Holonyak, Jr. Micro and Nanotechnology Laboratory", "Electrical and Computer Engineering", [-40.7, -771.7], {"rooms": ["MNTL 1000", "Cleanroom Viewing Gallery"], "facts": ["Named for Nick Holonyak Jr., the Illinois professor who made the first visible-light LED."], "door": [-40.7, -771.7, 0, -1]}],
  ["r14696445", "health", "Hospital Building", "Health Care", [-45.2, -1125.2], {"step": false}],
  ["r18885570", "chapel", "Twin City Bible Church", "Campus Ministry", [722.9, 588.1]],
];

// shops at the back or the side of a hand-built block, where its wall has no door: a painted steel one is drawn there.
// [name, x, z (the middle of its front), metres to the right of it as you face it]. npm run doors finds such walls.
const BLANK = [
  ['Illini Land Fellowship of Christian Athletes', -1418.2, -1046.5, 1.2], ['Walgreens', -1427.0, -929.9, -1.2], ['Signature Grill', -347.2, -303.7, 0],
  ['Campus Mobile Solutions', -400.8, -375.6, -0.6], ['BrewLab Coffee', -404.2, -361.4, 0.1], ['Illini Inn', -549.6, -38.1, 0], ['Moge Tee', -355.1, -308.1, 0],
  ['Sushi Ichiban', -162.6, -390.6, 0], ["Cao's Hot Pot", -262.8, -384.6, -0.2], ['Cowboy Monkey', -1360.7, -1113.8, -1.5], ['Dandy Hound', -1349.4, -1097.7, 0],
  ["Watson's Shack and Rail", -1421.6, -1151.9, 2.7], ['Speed Lube', -644.5, -951.3, 0], ['Golden Wok', -477.9, -957.9, 0],
];
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 1000003 + 1; }

const blankShops = (doors) => BLANK.flatMap(([n, x, z, u]) => doors.filter(d => d.kind === 'shop' && d.name === n && Math.hypot(d.x - x, d.z - z) < 3)
  .map(d => ({ x: d.x + d.nz * u, z: d.z - d.nx * u, nx: d.nx, nz: d.nz, leaf: 'steel', y: 0 })));

// The map's list of shops also holds whole buildings (a health center, a library, a gym), at the middle of whichever wall
// it liked. Where one of them is a hall here, the hall's door is its door: is this shop such a building's own entry?
// (The Virginia has its fitted-out shop interior: that one stays a shop.)
let OWN = null;
export function isHallsOwnShop(osm, name) {
  if (!OWN) { OWN = new Set(); for (const [id, , n, , , o = {}] of HALLS) if (n !== 'Virginia Theater') { OWN.add(id + n); if (o.shop) OWN.add(id + o.shop); } }
  return OWN.has(osm + name);
}

export function doors(world, ctx) {
  const out = [];
  // buildings that already have a door of their own (homes; halls added by anyone else)
  const taken = new Set();
  const G = new Map(), C = 16, gk = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C);
  const put = (d) => { const k = gk(d.x, d.z); let a = G.get(k); if (!a) G.set(k, a = []); a.push(d); };
  for (const d of ctx.doors || []) { const bi = d.home?.bi ?? d.hall?.bi; if (bi !== undefined) taken.add(bi); put(d); }
  const clear = (x, z) => {
    const gx = Math.floor(x / C), gz = Math.floor(z / C);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const d of G.get((gx + i) * 65536 + gz + j) || []) if (Math.hypot(d.x - x, d.z - z) < CLEAR) return false;
    return true;
  };
  const recs = ctx.game && ctx.game.buildings && ctx.game.buildings.records;
  // a building mapped in several parts shares one id: use the part the entrance is on
  const want = new Set(HALLS.map(r => r[0])), parts = new Map();
  world.b.forEach((b, i) => { if (want.has(b[7])) { const a = parts.get(b[7]); if (a) a.push(i); else parts.set(b[7], [i]); } });
  for (const row of HALLS) {
    const [osm, type, name, dept, at, o = {}] = row;
    let bi, R, s0 = null, bd = 1e9;
    for (const i of parts.get(osm) || []) {
      const r = ctx.ring(i), c = ctx.snapToRing(r, at[0], at[1]); if (!c) continue;
      const dd = Math.hypot(c.x - at[0], c.z - at[1]); if (dd < bd) { bd = dd; bi = i; R = r; s0 = c; }
    }
    if (!s0) continue;
    if (ctx.heroB.has(bi) || (ctx.shopB.has(bi) && !(ctx.selfB && ctx.selfB.has(bi))) || taken.has(bi) || (ctx.gone && ctx.gone.has(bi))) continue;
    const b = world.b[bi]; if (HERO_NAMES.has(world.names[b[6]])) continue;
    // a plain (not hand-modelled) building already draws a door with its steps or canopy: that is the entrance
    const own = recs && recs[bi] && recs[bi].door;
    if (own) { const c = ctx.snapToRing(R, own[0], own[1]); if (c && Math.hypot(c.x - own[0], c.z - own[1]) < 1.5) s0 = c; }
    // the entrance, slid along its wall if another door is already there (or exactly where the row pins it)
    let s = null;
    if (o.door) s = { x: o.door[0], z: o.door[1], nx: o.door[2], nz: o.door[3] };
    else for (const u of SLIDE) {
      const c = u ? ctx.snapToRing(R, s0.x - s0.nz * u, s0.z + s0.nx * u) : s0;
      if (!c || (u && c.nx * s0.nx + c.nz * s0.nz < 0.9)) continue;      // stay on the same wall
      if (clear(c.x, c.z)) { s = c; break; }
    }
    if (!s) continue;
    // size: frontage along the door wall, depth behind it, footprint area
    let u0 = 1e9, u1 = -1e9, dep = 0, A = 0;
    for (let i = 0; i < R.length; i++) {
      const p = R[i], q = R[(i + 1) % R.length], u = (p[0] - s.x) * -s.nz + (p[1] - s.z) * s.nx, v = -((p[0] - s.x) * s.nx + (p[1] - s.z) * s.nz);
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v > dep) dep = v; A += p[0] * q[1] - q[0] * p[1];
    }
    const height = b[2] / 10, fh = (world.arch[b[5]] && world.arch[b[5]].floor) || 4.2;
    const floors = o.floors || Math.max(1, Math.min(8, Math.round(height / fh)));
    const hall = { type, name, bi, osm, floors, height, width: Math.round((u1 - u0) * 10) / 10, depth: Math.round(dep * 10) / 10, area: Math.round(Math.abs(A) / 2),
      seed: hash(osm), dept, rooms: o.rooms || [], facts: o.facts || [] };
    const d = { x: s.x, z: s.z, nx: s.nx, nz: s.nz, half: 1.3, label: `Enter ${name}`, name, kind: 'hall', key: 'hall:' + bi, hall };
    if (o.step === false) d.noStep = true;
    if (o.leaf) d.leaf = o.leaf;
    out.push(d); put(d); taken.add(bi);
  }
  try { drawSteps(ctx.game, out.filter(d => !d.noStep)); } catch (e) { console.warn('hall doors: doorsteps not drawn', e); }
  try { drawLeaves(ctx.game, out.filter(d => d.leaf === 'pointed')); drawSets(ctx.game, [...out.filter(d => SETS[d.leaf]), ...blankShops(ctx.doors || [])]); } catch (e) { console.warn('hall doors: door leaves not drawn', e); }
  return out;
}

// ---------------------------------------------------------------- drawn pieces of a door that goes
// (a landmark built after the start took its building away: interiors/index.js)
const DRAWN = new WeakMap();   // door -> [[mesh, index, count]] (its doorstep, its door leaf; a doorway of drawSets: its vertices)
const ZERO = (THREE) => new THREE.Matrix4().makeScale(0, 0, 0);
export function hideHallDoor(d) {
  for (const [m, i, n] of DRAWN.get(d) || []) {
    if (m.isInstancedMesh) { m.setMatrixAt(i, new m.matrix.constructor().makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; }
    else { const p = m.geometry.attributes.position; p.array.fill(0, i * 3, (i + n) * 3); p.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- a doorstep at every hall door
// Not every one of these buildings has a doorway modelled where its entrance is, so each hall door gets a stone
// doorstep with a welcome mat (Illini navy, orange border) on the ground in front of it: the sign that you can walk
// in here. One instanced mesh for all of them; under a flight of modelled steps it simply does not show.
function drawSteps(game, list) {
  const THREE = game && game.THREE; if (!THREE || !game.scene || !list.length) return;
  import('../env.js').then(({ fogify }) => {
    // local frame: x along the wall, y up, z out of the wall
    const parts = [[0, 0.07, 0.68, 2.7, 0.14, 1.36, '#c9c2b2'], [0, 0.15, 0.7, 2.1, 0.02, 0.96, '#e8632b'], [0, 0.156, 0.7, 1.86, 0.02, 0.72, '#13294b']];
    const P = [], N = [], C = [], I = [], col = new THREE.Color(); let base = 0;
    for (const [cx, cy, cz, sx, sy, sz, c] of parts) {
      const bg = new THREE.BoxGeometry(sx, sy, sz), p = bg.attributes.position, n = bg.attributes.normal; col.set(c);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) + cz); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); }
      for (let i = 0; i < bg.index.count; i++) I.push(bg.index.getX(i) + base);
      base += p.count; bg.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    const mesh = new THREE.InstancedMesh(geo, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })), list.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    list.forEach((d, i) => { Q.setFromAxisAngle(Y, Math.atan2(d.nx, d.nz)); M.compose(T.set(d.x, 0, d.z), Q, S); mesh.setMatrixAt(i, d.gone ? ZERO(THREE) : M); DRAWN.set(d, [...(DRAWN.get(d) || []), [mesh, i]]); });
    mesh.instanceMatrix.needsUpdate = true; mesh.name = 'hall-doorsteps'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    game.scene.add(mesh);
  }).catch(e => console.warn('hall doors: doorsteps not drawn', e));
}

// ---------------------------------------------------------------- a closed door where the model shows none
// leaf: 'pointed' -- a Gothic doorway on the wall face: a limestone surround round a pointed (drop) arch, an oak door
// in two leaves with a centre joint, black strap hinges and ring pulls. One merged mesh for all of them.
function drawLeaves(game, list) {
  const THREE = game && game.THREE; if (!THREE || !game.scene || !list.length) return;
  import('../env.js').then(({ fogify }) => {
    // the outline of a drop arch: half-width a, sides up to y0, arcs of radius 1.2a meeting at the apex
    const arch = (a, y0, n = 10) => {
      const r = 1.2 * a, c = 0.2 * a, t1 = Math.acos(-c / r), pts = [[-a, 0], [-a, y0]];
      for (let i = 1; i <= n; i++) { const t = Math.PI + (t1 - Math.PI) * i / n; pts.push([c + r * Math.cos(t), y0 + r * Math.sin(t)]); }
      for (let i = n - 1; i >= 1; i--) { const t = Math.PI + (t1 - Math.PI) * i / n; pts.push([-(c + r * Math.cos(t)), y0 + r * Math.sin(t)]); }
      pts.push([a, y0], [a, 0]); return pts;
    };
    const P = [], N = [], C = [], col = new THREE.Color();
    const add = (g, c, dz = 0) => {
      const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals();
      const p = ng.attributes.position, n = ng.attributes.normal; col.set(c);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i) + dz); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); }
      if (ng !== g) ng.dispose(); g.dispose();
    };
    const shape = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const outer = shape(arch(1.18, 2.45)), inner = arch(0.92, 2.3);
    outer.holes.push(new THREE.Path(inner.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
    add(new THREE.ExtrudeGeometry(outer, { depth: 0.12, bevelEnabled: false, curveSegments: 1 }), '#ddd5c2');
    add(new THREE.ExtrudeGeometry(shape(inner), { depth: 0.04, bevelEnabled: false, curveSegments: 1 }), '#6a4426');
    const box = (x0, x1, y0, y1, z0, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(g, c); };
    box(-0.015, 0.015, 0, 3.32, 0.04, 0.055, '#3a2614');                         // the joint between the leaves
    for (const y of [0.55, 1.75]) for (const s of [-1, 1]) box(s > 0 ? 0.3 : -0.86, s > 0 ? 0.86 : -0.3, y - 0.035, y + 0.035, 0.04, 0.06, '#1d1d1f');   // strap hinges
    for (const s of [-1, 1]) box(s * 0.16 - 0.05, s * 0.16 + 0.05, 1.02, 1.12, 0.04, 0.09, '#1d1d1f');   // ring pulls
    box(-1.3, 1.3, 0, 0.12, 0, 0.5, '#c9c2b2');                                   // the threshold stone
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const mesh = new THREE.InstancedMesh(geo, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 })), list.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    list.forEach((d, i) => { Q.setFromAxisAngle(Y, Math.atan2(d.nx, d.nz)); M.compose(T.set(d.x + d.nx * 0.01, 0, d.z + d.nz * 0.01), Q, S); mesh.setMatrixAt(i, d.gone ? ZERO(THREE) : M); DRAWN.set(d, [...(DRAWN.get(d) || []), [mesh, i]]); });
    mesh.instanceMatrix.needsUpdate = true; mesh.name = 'hall-door-leaves'; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.computeBoundingSphere(); game.scene.add(mesh);
  }).catch(e => console.warn('hall doors: door leaves not drawn', e));
}

// ---------------------------------------------------------------- a whole doorway where the model shows none
// leaf: a name below. A shallow surround on the wall (it covers what the wall has there: a band, a window) with the
// shared door set in it (landmarks/door-kit.js: frame, leaves, a light above, handles) and, on some, a thin canopy.
// w, h: the opening; surround: its paint and width; frame, door: the paints; hood: [paint, depth]; sill: false for no
// threshold. All of them are two merged meshes, paint and glass (the landmarks' own materials: the glass lights up after dark).
const SETS = {
  steel: { w: 1.9, h: 2.3, leaf: 2.23, frame: '#4d5356', door: '#5d6467', surround: ['#6d7376', 0.1], hood: ['#565c5f', 0.95], wood: true }, // painted steel: shops, stores and stations
};
function drawSets(game, list) {
  const THREE = game && game.THREE; if (!THREE || !game.scene || !list.length) return;
  Promise.all([import('../materials.js'), import('../landmarks/door-kit.js')]).then(([{ landmarkMaterial }, { doorParts }]) => {
    const B = [0, 1].map(() => ({ P: [], N: [], C: [] })), col = new THREE.Color(), at = new Map();
    for (const d of list) {
      const s = SETS[d.leaf], y0 = d.y ?? (d.noStep ? 0 : 0.14), a = s.w / 2, [sp, sw] = s.surround, n0 = B.map(b => b.P.length / 3);
      // a box in the door's frame: u to the right as you face it, y up, out of the wall
      const box = (k, c, u0, u1, ya, yb, w0, w1, back = false) => {
        const b = B[k]; col.set(c);
        const p = (u, y, w) => [d.x + d.nx * w + d.nz * u, y0 + y, d.z + d.nz * w - d.nx * u], f = (q, n) => { for (const i of [0, 1, 2, 0, 2, 3]) { b.P.push(...q[i]); b.N.push(...n); b.C.push(col.r, col.g, col.b); } };
        f([p(u0, ya, w1), p(u1, ya, w1), p(u1, yb, w1), p(u0, yb, w1)], [d.nx, 0, d.nz]);
        if (w1 - w0 < 1e-4) return;
        f([p(u1, ya, w1), p(u1, ya, w0), p(u1, yb, w0), p(u1, yb, w1)], [d.nz, 0, -d.nx]); f([p(u0, ya, w0), p(u0, ya, w1), p(u0, yb, w1), p(u0, yb, w0)], [-d.nz, 0, d.nx]);
        f([p(u0, yb, w1), p(u1, yb, w1), p(u1, yb, w0), p(u0, yb, w0)], [0, 1, 0]);
        if (back) f([p(u0, ya, w0), p(u1, ya, w0), p(u1, ya, w1), p(u0, ya, w1)], [0, -1, 0]);
      };
      // the surround stands 26 cm out and reaches back into the wall (the model's wall can lie a little behind the map's)
      const IN = -0.4, G = 0.12, F = 0.26, H = s.h;
      box(0, sp, -a - sw, -a, -y0, H, IN, F); box(0, sp, a, a + sw, -y0, H, IN, F); box(0, sp, -a - sw, a + sw, H, H + sw, IN, F, true);
      if (s.cap) box(0, sp, -a - sw - 0.1, a + sw + 0.1, H + sw, H + sw + 0.12, IN, F + 0.12, true);
      if (s.hood) box(0, s.hood[0], -a - sw - 0.25, a + sw + 0.25, H + sw, H + sw + 0.14, IN, F + s.hood[1], true);
      for (const [role, u0, u1, ya, yb, d0, d1] of doorParts({ w: s.w, h: H, leaf: s.leaf, wood: s.wood, pull: s.pull })) box(role === 'glass' ? 1 : 0, role === 'glass' ? '#1f2a30' : role === 'pull' ? (s.wood ? '#b08d4a' : '#d3d6d7') : role === 'leaf' ? s.door : s.frame, u0, u1, ya, yb, G - d1, G - d0, ya > 0.3);
      at.set(d, n0);
    }
    B.forEach((b, k) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
      const mesh = new THREE.Mesh(geo, k ? landmarkMaterial({ color: '#ffffff', kind: 4, vertexColors: true }) : landmarkMaterial({ color: '#ffffff', kind: 2, rough: 0.7, vertexColors: true }));
      mesh.name = k ? 'hall-door-glass' : 'hall-door-sets'; mesh.castShadow = false; mesh.receiveShadow = true; game.scene.add(mesh);
      list.forEach((d, i) => { const n0 = at.get(d)[k], n1 = i + 1 < list.length ? at.get(list[i + 1])[k] : b.P.length / 3; DRAWN.set(d, [...(DRAWN.get(d) || []), [mesh, n0, n1 - n0]]); });
    });
    for (const d of list) if (d.gone) hideHallDoor(d);
  }).catch(e => console.warn('hall doors: doorways not drawn', e));
}
