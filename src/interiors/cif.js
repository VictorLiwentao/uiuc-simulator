// Campus Instructional Facility (CIF, 1405 W Springfield Ave; SOM, opened 2021): the hero interior, every floor walkable.
// CIF stands on the south-east corner of Springfield Avenue and Wright Street. A long four-storey classroom block with a
// basement; the corridors run east-west through the middle (C?000), the big rooms sit along the north (Springfield)
// side and the restrooms, lifts, enclosed stairs and smaller classrooms along the south.
//
// How it is laid out: everything is written in WORLD metres (x east, z south, y up; floors 00 -4.4, 01 0, 02 4.3,
// 03 8.4, 04 12.4) and turned into the kit's local frame at the end of build(). The corridors, lounges and the walls,
// doors and glass along them come from the university's facility access floor plans (PLAN below: open areas as polygons
// and the wall runs around them with every door and how much of each run is glass, decoded and built by buildFloor()).
// The special spaces are built by hand on top:
//  - the west (Wright St) and east (Bardeen Quad) vestibules with their two pairs of glass doors each, and the
//    north-east doors straight into the 1039 lounge;
//  - the atrium: the C1027 lobby, double height, and the wide maple "learning stair" tiers (C2027) climbing west from
//    the first floor to the second, flanked by concrete stairs (STAIRA, STAIRB), the tall north curtain wall, black
//    steel columns with X-bracing, the white-baffle ceiling between black beams, big black-and-white portraits, and at
//    the top the second-floor landing 2023A with the orange-glass classroom 2025;
//  - the 500-seat auditorium 0027/1025: entered at the back from the west vestibule on the first floor, its raked rows
//    descend east to the flat front on the basement level (entered there from corridor C0001); maple side walls,
//    black ceiling and beams, two screens, long front tables;
//  - classroom 1035 behind glass (navy front wall), the in-the-round lecture room 2035 (rings of seats round a central
//    lectern, monitors hung over the middle), the glass-fronted south classrooms (x018, x036, x038) with their tables;
//  - the two open steel "scissor" stairs in the corridor (STAIR1, STAIR2) linking every floor, basement to fourth (the
//    enclosed fire stairs STAIR3/4/5 and the three lifts are drawn closed; you take the open stairs);
//  - study lounges (1039, 2000A-E, 3000A/D/E, 4000A-E) with tables and soft seats.
//
// Entrances (meta.doors, in this order; door k has exits {door: k} at its real doors inside):
//  0 west, Wright Street (main): two pairs of automatic glass doors in vestibule C1010, up the steps beside the
//    "UNIVERSITY OF ILLINOIS" concrete base; 1 east (Bardeen Quad / Grainger side): two pairs in vestibule C1050;
//  2 north-east: two pairs straight into the 1039 lounge under the east cantilever.
//  The building's OSM outline is the roof canopy, which overhangs the walls by 2-5 m, so the doors are pinned (pin: true)
//  at the real glass doorways as the exterior (src/landmarks/cif.js) draws them; that file also swaps the canopy
//  outline's collision for the real ground-floor walls, so you can walk under the cantilevers up to the doors.
//  The second-floor terrace door (2023A, reached by the outdoor stair) and the egress doors of the auditorium, the fire
//  stairs and 1018 are drawn but are not entrances.
//
// Sources (by page title):
//  - Plans: University of Illinois Facilities & Services, "Facility Access Maps", Campus Instructional Facility [1545],
//    floors 00-04: rooms, corridors, doors, glass, stairs, lifts, restroom numbers (all-gender x008/x032, women x010,
//    men x030), entrances (automatic doors east and west), classrooms with assistive listening.
//  - "Technology Enhanced Classrooms, Campus Instructional Facility 0027/1025, 0035, 1035, 2018, 2025, 2035, 3018,
//    3025, 4031, 4035" (Illinois Answers KB): room photos (auditorium, navy wall of 1035, orange glass of 2025,
//    in-the-round 2035, glass corridor walls of the south classrooms, polished concrete, black beams, white baffles).
//  - SOM project page "University of Illinois Urbana-Champaign - Campus Instructional Facility" (photos by Dave Burk):
//    the learning stair, X-braced steel, portraits, orange room, north curtain wall, open steel stairs, 2035.
//  - Irwin Seating case study "University of Illinois Campus Instructional Facility": auditorium and 2035 seating.
//  - Simpson Gumpertz & Heger project page "University of Illinois Campus Instructional Facility": exterior photos.
//  - Grainger Engineering "New facility encourages campus collaboration..." ("a 500-seat auditorium in the basement").
//
// Mission hooks (ik.spot ids, all visible): 'cif-atrium' (the learning stair), 'cif-auditorium' (lectern of 0027/1025),
// 'cif-2035' (the in-the-round room), 'cif-1035' (classroom 1035), 'cif-orange-room' (2025), 'cif-lounge' (1039),
// 'cif-west-lobby' (the Wright St vestibule). Missions listen for 'spot:<id>'.
import * as THREE from 'three';

export const meta = {
  id: 'cif', name: 'Campus Instructional Facility', osm: 'w886109954',
  doors: [
    { at: [-125.07, -561.18], half: 2.5, n: [-1, 0], pin: true },                              // west, Wright St (main)
    { at: [-57.88, -561.18], half: 2.5, n: [1, 0], pin: true, label: 'Enter CIF (east doors, Bardeen Quad)' },
    { at: [-61.18, -571.5], half: 2.5, n: [1, 0], pin: true, label: 'Enter CIF (north-east doors)' },
  ],
};

const PLAN = {
  '00': { open: 'C0001:283,229,283,265,452,265,452,268,470,268,470,265,472,265,472,287,487,287,487,280,490,280,490,266,487,266,487,265,522,265,522,229,466,229,466,205,339,205,339,229;C0020:92,205,92,275,108,275,108,271,220,271,220,275,235,275,235,265,243,265,243,269,257,269,257,265,258,265,258,288,274,288,274,280,277,280,277,266,274,266,274,265,283,265,283,229,145,229,145,205;C0030:522,229,522,265,542,265,542,271,660,271,660,265,688,265,688,205,639,205,639,229;C0002:361,265,361,349,392,349,392,265;C0025:115,109,115,130,125,130,125,203,147,203,147,109;C0019:63,205,63,263,90,263,90,205;C0039:662,160,662,203,682,203,682,160;STAIR1:238,205,331,205,331,239,238,239;STAIR2:420,204,522,204,522,239,420,239',
    rooms: '0018:109,273,109,276,92,276,92,341,235,341,235,276,218,276,218,273;0036:604,273,604,350,542,350,542,273',
    walls: '283,266,301,266,0,0008,C0001,6_11,0|303,266,327,266,0,0006,C0001,17_10,0|327,266,335,266,1,,C0001,,0|335,266,357,266,0,0004,C0001,,0|396,266,418,266,0,0005,C0001,,0|418,266,424,266,1,,C0001,,0|424,266,452,266,0,STAIR4,C0001,14_19,0|451,265,451,268,1,,C0001,,0|452,269,470,269,0,STAIR4,C0001,,0|471,268,471,265,1,,C0001,,0|471,267,471,287,0,STAIR4,C0001,,0|472,288,487,288,0,0030,C0001,10_10,0|488,287,488,280,0,0032,C0001,,0|487,281,490,281,0,0030,C0001,,0|491,280,491,266,0,0032,C0001,8_10,0|487,266,491,266,1,,C0001,,0|491,266,516,266,0,0032,C0001,6_11,0|518,266,522,266,0,0034,C0001,,0|466,204,423,204,0,0035,C0001,33_10,0|421,204,339,204,0,0027,C0001,15_19,0|339,228,331,228,0,0027,C0001,,0|91,265,91,275,0,STAIR3,C0020,,0|92,276,108,276,0,0018,C0020,6_10,50|109,275,109,271,0,0018,C0020,,0|108,272,220,272,0,0018,C0020,,100|219,271,219,275,0,0018,C0020,,0|220,276,235,276,0,0018,C0020,,50|236,273,236,265,1,,C0020,,0|235,266,238,266,1,,C0020,,0|238,266,243,266,0,0018A,C0020,,0|242,265,242,269,1,,C0020,,0|243,270,254,270,0,0018A,C0020,,0|258,265,258,273,1,,C0020,,0|258,273,258,288,0,0018A,C0020,,0|258,289,274,289,0,0010,C0020,6_10,0|275,288,275,280,0,0008,C0020,,0|274,281,277,281,0,0010,C0020,,0|278,280,278,266,0,0008,C0020,8_10,0|274,266,278,266,1,,C0020,,0|278,266,283,266,0,0008,C0020,,0|238,228,145,228,0,0001B,C0020,,0|146,229,146,205,0,0001B,C0020,18_11,0|123,204,92,204,0,0020,C0020,,0|522,266,539,266,0,0034,C0030,12_10,0|540,267,540,271,0,0034,C0030,,0|542,272,604,272,0,0036,C0030,6_10,88|606,272,660,272,0,0038,C0030,43_19,0|661,271,661,267,0,STAIR5,C0030,,0|662,265,688,265,0,STAIR5,C0030,16_19,0|689,265,689,205,0,0043,C0030,54_10,0|688,204,684,204,0,0041,C0030,,0|660,204,639,204,0,0035,C0030,10_19,0|638,205,638,229,0,0001C,C0030,6_11,0|639,228,522,228,0,0001C,C0030,,0|360,267,360,285,0,0004,C0002,10_10,0|360,287,360,317,0,ELEV3,C0002,,0|360,319,360,349,0,0002,C0002,12_13,0|361,350,392,350,1,,C0002,,0|393,347,393,317,0,ELEV1,C0002,,0|393,317,393,287,0,ELEV2,C0002,,0|393,285,393,267,0,0005,C0002,8_10,0|114,109,114,130,0,0025,C0025,10_19,0|115,131,122,131,0,0022,C0025,,0|124,132,124,150,0,0022,C0025,13_10,0|124,150,124,154,1,,C0025,,0|124,154,124,203,0,0020,C0025,,0|148,203,148,138,0,0021,C0025,8_10,0|148,138,148,109,0,0023,C0025,7_10,0|147,108,122,108,0,0024,C0025,6_10/19_12,0|120,108,115,108,0,0025,C0025,,0|62,205,62,263,0,0019,C0019,52_10,0|63,264,90,264,0,STAIR3,C0019,11_19,0|90,204,63,204,0,0020,C0019,8_10,0|661,160,661,203,0,0035,C0039,37_11,0|683,203,683,160,0,0041,C0039,6_11/33_10,0|682,159,662,159,0,0039,C0039,10_19,0|240,205,272,205,0,0023A,STAIR1,,0|272,205,278,205,1,,STAIR1,,0|278,205,331,205,0,0027,STAIR1,,0|237,228,237,205,0,0001B,STAIR1,,0|420,203,424,203,1,,STAIR2,,0|424,203,522,203,0,0035,STAIR2,9_10,0|523,204,523,228,0,0001C,STAIR2,,0' },
  '01': { open: 'C1030:421,167,421,204,522,204,522,239,516,269,526,269,526,265,541,265,541,275,557,275,557,272,645,272,645,275,660,275,660,264,683,263,683,191,559,191,559,167;C1000:332,206,332,239,238,239,238,265,258,265,258,290,274,290,274,280,277,280,277,267,274,267,274,265,426,265,426,275,470,275,470,265,472,265,472,287,487,287,487,280,490,280,490,267,487,267,487,265,516,265,522,239,418,239,418,204;C1027:347,56,347,204,421,204,421,56;C1020:113,206,113,265,153,265,153,281,173,281,173,265,223,265,223,269,233,269,233,265,238,265,238,206;C1010:52,202,54,265,111,265,111,206,99,206,99,202;C1029:421,73,421,56,591,56,591,74;C1001:361,265,361,352,392,352,392,265;C1050:686,205,686,264,707,264,707,272,717,272,717,205;1039:591,56,591,191,683,191,683,56;STAIR1:238,205,331,205,331,239,238,239;STAIR2:420,204,522,204,522,239,420,239',
    rooms: '1038:541,277,541,352,660,352,660,277,643,277,643,273,558,273,558,277',
    walls: '516,270,526,270,0,1034,C1030,,0|526,266,539,266,0,1034,C1030,8_10,0|540,267,540,275,0,1034,C1030,,0|541,276,557,276,0,1038,C1030,5_10,50|558,275,558,272,0,1038,C1030,,0|557,273,645,273,0,1038,C1030,,100|644,272,644,275,0,1038,C1030,,0|645,276,660,276,0,1038,C1030,10_10,50|661,275,661,266,0,STAIR5,C1030,,0|662,265,683,264,0,STAIR5,C1030,11_10,0|684,205,684,191,1,,C1030,,100|592,190,561,190,0,1037A,C1030,,0|560,191,560,167,0,1037A,C1030,19_10,0|557,166,423,166,0,1035,C1030,6_10/129_10,89|238,266,256,266,0,1014,C1000,12_11,0|257,267,257,290,0,1014,C1000,6_10,0|258,291,274,291,0,1010,C1000,6_10,0|275,290,275,280,0,1008,C1000,,0|274,281,277,281,0,1010,C1000,,0|278,280,278,267,0,1008,C1000,8_10,0|274,266,278,266,1,,C1000,,0|278,266,296,266,0,1008,C1000,6_11,0|296,266,302,266,1,,C1000,,0|302,266,326,266,0,1006,C1000,18_10,0|326,266,334,266,1,,C1000,,0|334,266,360,266,0,ELEV3,C1000,,0|394,266,418,266,0,ELEV2,C1000,,0|418,266,424,266,1,,C1000,,0|425,265,425,275,1,,C1000,,0|426,276,470,276,0,STAIR4,C1000,12_19/32_19,0|471,275,471,267,0,1032,C1000,,0|471,265,471,277,1,,C1000,,0|471,277,471,287,0,STAIR4,C1000,,0|472,288,487,288,0,1030,C1000,10_10,0|488,287,488,280,0,1032,C1000,,0|487,281,490,281,0,1030,C1000,,0|491,280,491,267,0,1032,C1000,8_10,0|487,266,491,266,1,,C1000,,0|491,266,510,266,0,1032,C1000,6_11,0|510,266,514,266,1,,C1000,,0|348,204,332,205,1,,C1000,,0|346,56,346,204,1,,C1027,,0|422,165,422,74,0,1035,C1027,,0|421,55,347,55,1,,C1027,,83|113,266,139,266,0,1020,C1020,,0|139,266,151,266,0,1020A,C1020,,0|152,267,152,281,0,1020A,C1020,,0|153,282,173,282,0,1020,C1020,10_19,0|174,281,174,267,0,1016,C1020,8_10,0|175,266,217,266,0,1016,C1020,6_11,0|219,266,223,266,0,1014,C1020,,0|223,270,233,270,0,1014,C1020,,0|233,266,238,266,0,1014,C1020,,0|238,205,113,205,0,1025,C1020,,0|51,202,53,265,1,,C1010,21_19_E0/52_19_E0,44|54,266,90,266,0,STAIR3,C1010,23_10,0|92,266,111,266,0,1020,C1010,12_12,0|111,205,99,205,0,1025,C1010,,0|100,206,100,202,1,,C1010,,0|99,201,52,201,0,1025,C1010,10_19/30_19,0|421,55,591,55,1,,C1029,,100|589,75,561,75,0,1037,C1029,16_10,0|561,75,557,75,1,,C1029,,100|557,75,423,74,0,1035,C1029,,100|360,265,360,287,1,,C1001,,0|360,287,360,318,0,ELEV3,C1001,,0|360,318,360,352,0,1002,C1001,15_13,8|361,353,392,353,1,,C1001,,100|393,352,393,318,0,ELEV1,C1001,,8|393,318,393,287,0,ELEV2,C1001,,0|393,287,393,265,1,,C1001,,0|686,265,707,265,0,STAIR5,C1050,6_12,0|706,266,706,272,0,STAIR5,C1050,,0|707,273,717,273,0,STAIR5,C1050,,25|718,272,718,205,1,,C1050,18_19_E1/49_19_E1,54|717,204,686,204,1,,C1050,,100|590,76,590,116,0,1037,1039,34_12,0|590,118,590,191,0,1037A,1039,,0|684,191,684,56,1,,1039,41_19_E2/71_19_E2,77|683,55,591,55,1,,1039,,100|238,205,293,205,0,1025,STAIR1,,0|293,205,331,205,1,,STAIR1,,0' },
  '02': { open: 'C2027:178,187,347,187,347,74,178,74;C2000:521,239,521,265,490,265,490,280,487,280,487,287,472,287,472,265,468,265,468,269,452,269,452,265,283,265,283,229,340,229,340,211,421,211,421,239;C2030:520,197,520,210,522,210,521,265,541,265,541,275,557,275,557,271,645,271,645,275,660,275,660,205,652,205,652,196,619,196,619,239,535,239,535,196;C2020:164,229,164,271,196,271,196,275,211,275,211,265,216,265,216,269,232,269,232,265,258,265,258,290,274,290,274,280,277,280,277,267,274,267,274,265,283,265,283,229;C2001:361,265,361,352,363,352,363,364,389,364,389,352,392,352,392,265;C2010:71,75,71,77,79,77,79,92,71,92,71,183,53,183,53,75;2000A:53,183,54,265,92,265,92,275,108,275,108,271,164,271,164,183;2000B:164,211,238,211,238,229,164,229;2000C:535,205,535,239,619,239,619,205;2000D:660,205,660,264,702,264,702,205;2000E:702,205,702,271,762,271,762,205,739,205,739,197,717,197,717,205;2023A:53,75,53,56,178,56,178,187,164,187,164,183,133,183,133,75;STAIR1:238,205,331,205,331,239,238,239;STAIR2:420,204,522,204,522,239,420,239;STAIRA:164,187,164,205,350,205,350,187;STAIRB:178,56,178,74,347,74,347,56;ATRV:347,56,413,56,413,211,347,211',
    rooms: '2036:541,277,541,352,660,352,660,277,643,277,643,273,558,273,558,277;2018:92,277,92,352,211,352,211,277,194,277,194,273,109,273,109,277',
    walls: '178,187,347,187,2,STAIRA,C2027,,0|347,187,347,74,2,ATRV,C2027,,0|347,74,178,74,2,STAIRB,C2027,,0|521,266,515,266,0,2034,C2000,,0|515,266,509,266,1,,C2000,,0|509,266,492,266,0,2032,C2000,11_11,0|491,267,491,280,0,2032,C2000,6_10,0|490,281,487,281,0,2030,C2000,,0|488,280,488,287,0,2032,C2000,,0|487,288,472,288,0,2030,C2000,6_10,0|471,287,471,267,0,STAIR4,C2000,,0|472,266,468,266,1,,C2000,,0|468,270,452,270,0,STAIR4,C2000,,0|452,266,424,266,0,STAIR4,C2000,15_19,0|424,266,418,266,1,,C2000,,0|418,266,393,266,0,ELEV2,C2000,,0|359,266,335,266,0,ELEV3,C2000,,0|335,266,325,266,1,,C2000,,0|325,266,301,266,0,2006,C2000,6_10,0|301,266,297,266,1,,C2000,,0|297,266,283,266,0,2008,C2000,8_11,0|332,229,340,229,2,STAIRA,C2000,,0|340,211,348,211,2,STAIRA,C2000,,0|348,211,412,211,2,ATRV,C2000,,0|412,210,421,210,0,2035,C2000,,0|519,197,519,204,0,2035,C2030,,0|521,266,539,266,0,2034,C2030,12_10,0|540,267,540,275,0,2034,C2030,,0|541,276,557,276,0,2036,C2030,6_10,50|558,275,558,271,0,2036,C2030,,0|557,272,645,272,0,2036,C2030,,100|644,271,644,275,0,2036,C2030,,0|645,276,660,276,0,2036,C2030,10_10,50|661,275,661,267,0,STAIR5,C2030,,0|661,267,661,263,1,,C2030,,0|660,204,652,204,0,2039,C2030,,0|653,203,653,196,0,2039,C2030,,0|652,195,637,195,0,2039,C2030,6_10,60|637,195,633,195,1,,C2030,,100|633,195,619,195,0,2035,C2030,9_10,60|618,196,618,203,0,2035,C2030,,0|536,203,536,196,0,2035,C2030,,0|535,195,520,196,0,2035,C2030,10_10,50|164,272,196,272,0,2018,C2020,,100|195,271,195,275,0,2018,C2020,,0|196,276,211,276,0,2018,C2020,10_10,50|212,275,212,267,0,2014,C2020,,0|215,265,215,269,1,,C2020,,0|216,270,232,270,0,2014,C2020,,0|232,266,256,266,0,2014,C2020,18_11,0|258,267,258,290,0,2014,C2020,6_10,0|258,291,274,291,0,2010,C2020,6_10,0|275,290,275,280,0,2008,C2020,,0|274,281,277,281,0,2010,C2020,,0|278,280,278,267,0,2008,C2020,8_10,0|274,266,278,266,1,,C2020,,0|278,266,283,266,0,2008,C2020,,0|360,265,360,287,1,,C2001,,0|360,287,360,318,0,ELEV3,C2001,,0|360,318,360,352,0,2002,C2001,15_13,0|362,352,362,364,1,,C2001,,75|363,365,389,365,1,,C2001,,100|390,364,390,352,1,,C2001,,100|393,352,393,318,0,ELEV1,C2001,,0|393,316,393,287,0,ELEV2,C2001,,0|393,287,393,265,1,,C2001,,0|80,77,80,92,0,2025,C2010,6_10,60|79,93,73,93,0,2025,C2010,,0|72,92,72,181,0,2025,C2010,,100|52,183,52,75,1,,C2010,,100|52,183,53,265,1,,2000A,,100|54,266,90,266,0,STAIR3,2000A,18_19,7|91,267,91,275,0,STAIR3,2000A,,0|92,276,108,276,0,2018,2000A,6_10,50|108,275,108,271,0,2018,2000A,,0|108,272,164,272,0,2018,2000A,,100|165,211,165,205,1,,2000A,,0|164,205,164,187,2,STAIRA,2000A,,0|132,182,73,182,0,2025,2000A,,0|164,211,238,211,2,STAIRA,2000B,,0|619,204,535,204,0,2035,2000C,,0|662,265,702,265,0,STAIR5,2000D,16_19,0|702,204,660,204,0,2039,2000D,,0|701,263,701,268,1,,2000E,,0|701,268,701,271,0,STAIR5,2000E,,0|702,272,717,272,0,STAIR5,2000E,,0|717,272,762,272,1,,2000E,,100|763,271,763,205,1,,2000E,,100|762,204,739,204,1,,2000E,,100|740,205,740,197,1,,2000E,,0|739,196,717,196,0,2039,2000E,12_19,11|716,197,716,203,0,2039,2000E,,0|717,204,702,204,0,2039,2000E,,0|52,75,52,56,1,,2023A,,100|53,55,178,55,1,,2023A,,96|178,56,178,74,2,STAIRB,2023A,,0|178,74,178,187,2,C2027,2023A,,0|178,187,164,187,2,STAIRA,2023A,,0|132,181,132,77,0,2025,2023A,,100|131,76,79,76,0,2025,2023A,,0|238,205,331,205,2,STAIRA,STAIR1,,0|331,205,331,212,2,ATRV,STAIR1,,0|237,212,237,205,1,,STAIR1,,0|420,203,520,203,0,2035,STAIR2,,0|420,210,420,204,2,ATRV,STAIR2,,0|346,205,350,205,2,ATRV,STAIRA,,0|350,205,350,187,2,ATRV,STAIRA,,0|350,187,346,187,2,ATRV,STAIRA,,0|346,187,178,187,2,C2027,STAIRA,,0|178,74,347,74,2,C2027,STAIRB,,0|347,74,347,56,2,ATRV,STAIRB,,0|347,55,178,55,1,,STAIRB,,100|347,55,413,55,1,,ATRV,,92|414,56,414,203,0,2035,ATRV,,0|347,205,347,187,2,STAIRA,ATRV,,0|347,187,347,74,2,C2027,ATRV,,0|347,74,347,56,2,STAIRB,ATRV,,0' },
  '03': { open: 'C3000:238,239,232,265,258,265,258,290,274,290,274,280,277,280,277,267,274,267,274,265,452,265,452,269,468,269,468,264,472,264,472,287,487,287,487,265,526,265,526,239,421,239,421,205,405,205,405,196,348,196,348,205,343,205,343,239;C3020:53,197,54,265,92,265,92,275,108,275,108,271,196,271,196,275,211,275,211,265,216,265,216,269,232,269,238,239,238,205,176,205,176,197,131,197,131,239,75,239,75,196;C3030:683,197,683,239,554,239,554,205,526,205,526,265,541,265,541,275,557,275,557,271,645,271,645,275,660,275,660,264,702,264,710,197;C3001:361,265,361,352,363,352,363,364,389,364,389,352,392,352,392,265;3000A:75,205,75,239,131,239,131,205;3000D:683,205,683,239,554,239,554,205;3000E:702,271,710,205,762,205,762,271;STAIR1:238,205,331,205,331,239,238,239;STAIR2:420,204,522,204,522,239,420,239',
    rooms: '3038:660,276,660,352,541,352,541,277,558,277,558,273,643,273,643,276;3018:211,277,211,352,92,352,92,277,109,277,109,273,194,273,194,277',
    walls: '232,266,256,266,0,3014,C3000,18_11,0|257,267,257,290,0,3014,C3000,6_10,0|258,291,274,291,0,3010,C3000,6_10,0|275,290,275,280,0,3008,C3000,,0|274,281,277,281,0,3010,C3000,,0|278,280,278,267,0,3008,C3000,8_10,0|274,266,278,266,1,,C3000,,0|278,266,296,266,0,3008,C3000,6_11,0|296,266,302,266,1,,C3000,,0|302,266,326,266,0,3006,C3000,18_10,0|326,266,334,266,1,,C3000,,0|334,266,358,266,0,ELEV3,C3000,,0|394,266,418,266,0,ELEV2,C3000,,0|418,266,424,266,1,,C3000,,0|424,266,452,266,0,STAIR4,C3000,13_19,0|451,265,451,269,0,STAIR4,C3000,,0|452,270,468,270,0,STAIR4,C3000,,0|468,265,472,265,0,STAIR4,C3000,,0|470,266,470,287,0,STAIR4,C3000,,0|472,288,487,288,0,3030,C3000,10_10,0|488,287,488,267,0,3032,C3000,15_10,0|489,266,510,266,0,3032,C3000,6_11,0|510,266,514,266,1,,C3000,,0|514,266,526,266,0,3034,C3000,,0|526,238,522,238,1,,C3000,,0|421,204,405,204,0,3039,C3000,,0|406,203,406,196,0,3039,C3000,,0|405,195,378,195,0,3039,C3000,14_19,50|378,195,374,195,1,,C3000,,100|374,195,348,195,0,3031,C3000,13_19,50|347,196,347,203,0,3031,C3000,,0|348,204,343,204,0,3031,C3000,,0|343,238,331,238,1,,C3000,,0|52,197,53,265,1,,C3020,,100|54,266,90,266,0,STAIR3,C3020,18_19,7|91,267,91,275,0,STAIR3,C3020,,0|92,276,108,276,0,3018,C3020,6_10,50|108,275,108,271,0,3018,C3020,,0|108,272,196,272,0,3018,C3020,,100|195,271,195,275,0,3018,C3020,,0|196,276,211,276,0,3018,C3020,10_10,50|212,275,212,267,0,3014,C3020,,0|215,265,215,269,1,,C3020,,0|216,270,232,270,0,3014,C3020,,0|233,269,234,265,0,3014,C3020,,0|238,204,176,204,0,3031,C3020,,0|177,203,177,197,0,3031,C3020,,0|176,196,150,196,0,3031,C3020,14_19,50|148,196,131,196,0,3025,C3020,11_10,50|130,197,130,203,0,3025,C3020,,0|75,203,75,196,0,3025,C3020,,0|75,195,53,196,0,3025,C3020,10_10,38|682,197,682,203,0,3039,C3030,,0|554,204,526,204,0,3039,C3030,,0|526,266,539,266,0,3034,C3030,8_10,0|540,267,540,275,0,3034,C3030,,0|541,276,557,276,0,3038,C3030,6_10,50|558,275,558,271,0,3038,C3030,,0|557,272,645,272,0,3038,C3030,,100|644,271,644,275,0,3038,C3030,,0|645,276,660,276,0,3038,C3030,10_10,50|661,275,661,266,0,STAIR5,C3030,,0|662,265,702,265,0,STAIR5,C3030,16_19,0|710,203,711,197,0,3039A,C3030,,0|710,196,683,196,0,3039,C3030,14_19,60|360,265,360,287,1,,C3001,,0|360,287,360,318,0,ELEV3,C3001,,0|360,318,360,352,0,3002,C3001,15_13,0|362,352,362,364,1,,C3001,,75|363,365,389,365,1,,C3001,,100|390,364,390,352,1,,C3001,,100|393,352,393,318,0,ELEV1,C3001,,0|393,316,393,287,0,ELEV2,C3001,,0|393,287,393,265,1,,C3001,,0|131,204,75,204,0,3025,3000A,,0|554,204,683,204,0,3039,3000D,,0|701,271,702,267,0,STAIR5,3000E,,0|712,204,740,204,0,3039A,3000E,,0|740,204,762,204,1,,3000E,,100|763,205,763,271,1,,3000E,,100|762,272,717,272,1,,3000E,,100|717,272,702,272,0,STAIR5,3000E,,0|238,205,331,205,0,3031,STAIR1,,0|420,203,522,203,0,3039,STAIR2,,0' },
  '04': { open: 'C4000:239,238,232,264,258,264,258,290,274,290,274,280,277,280,277,266,274,266,274,264,452,264,452,269,468,269,468,264,472,264,472,287,487,287,487,264,513,264,513,238,422,238,422,204,405,204,405,196,348,196,348,204,331,204,331,238;C4020:53,196,54,264,92,264,92,275,108,275,108,271,196,271,196,275,211,275,211,264,216,264,216,269,232,269,239,238,239,204,207,204,207,196,150,196,150,238,75,238,75,196;C4030:514,196,514,264,541,264,541,274,557,274,557,271,645,271,645,275,660,275,660,264,702,264,716,238,664,238,664,196,607,196,607,238,543,238,543,196;C4001:361,264,361,352,363,352,363,364,389,364,389,352,392,352,392,264;4000A:75,204,75,238,150,238,150,204;4000C:543,204,543,238,607,238,607,204;4000D:664,204,664,238,716,238,716,204;4000E:716,196,716,238,702,264,702,271,762,270,762,204,739,204,739,196;STAIR1:238,205,331,205,331,239,238,239;STAIR2:420,204,522,204,522,239,420,239',
    rooms: '4036:541,276,541,352,660,352,660,276,643,276,643,272,558,272,558,276;4018:92,276,92,352,211,352,211,276,194,276,194,272,109,272,109,276',
    walls: '232,265,256,265,0,4014,C4000,18_11,0|257,266,257,290,0,4014,C4000,6_10,0|258,291,274,291,0,4010,C4000,6_10,0|275,290,275,280,0,4008,C4000,,0|274,281,277,281,0,4010,C4000,,0|278,280,278,266,0,4008,C4000,8_10,0|274,265,278,265,1,,C4000,,0|278,265,296,265,0,4008,C4000,6_11,0|296,265,302,265,1,,C4000,,0|302,265,326,265,0,4006,C4000,18_10,0|326,265,334,265,1,,C4000,,0|334,265,358,265,0,ELEV3,C4000,,0|394,265,418,265,0,ELEV2,C4000,,0|418,265,424,265,1,,C4000,,0|424,265,452,265,0,STAIR4,C4000,13_19,0|452,270,468,270,0,STAIR4,C4000,,0|468,265,472,265,1,,C4000,,0|471,266,471,287,0,STAIR4,C4000,,0|472,288,487,288,0,4030,C4000,10_10,0|488,287,488,266,0,4032,C4000,15_10,0|489,265,509,265,0,4032,C4000,6_11,0|509,265,513,265,1,,C4000,,0|422,203,405,203,0,4031,C4000,,0|406,202,406,196,0,4031,C4000,,0|405,195,378,195,0,4031,C4000,14_19,50|378,195,374,195,1,,C4000,,100|374,195,348,195,0,4029,C4000,13_19,50|347,196,347,202,0,4029,C4000,,0|348,203,331,203,0,4029,C4000,,0|52,196,53,264,1,,C4020,,100|54,265,90,265,0,STAIR3,C4020,18_19,7|91,266,91,275,0,STAIR3,C4020,,0|92,276,108,276,0,4018,C4020,6_10,50|108,275,108,271,0,4018,C4020,,0|108,272,196,272,0,4018,C4020,,100|195,271,195,275,0,4018,C4020,,0|196,276,211,276,0,4018,C4020,10_10,50|212,275,212,266,0,4014,C4020,,0|215,264,215,269,1,,C4020,,0|216,270,232,270,0,4014,C4020,,0|233,269,234,265,0,4014,C4020,,0|239,203,207,203,0,4029,C4020,,0|208,202,208,196,0,4029,C4020,,0|207,195,180,195,0,4029,C4020,14_19,50|180,195,176,195,1,,C4020,,100|176,195,150,195,0,4025,C4020,13_19,50|148,196,148,202,0,4025,C4020,,0|75,202,75,196,0,4025,C4020,,0|75,195,53,195,0,4025,C4020,10_10,38|514,196,514,202,0,4031,C4030,,0|514,265,539,265,0,4034,C4030,19_10,0|540,266,540,274,0,4034,C4030,,0|541,275,557,275,0,4036,C4030,6_10,50|558,274,558,271,0,4036,C4030,,0|557,272,645,272,0,4036,C4030,,100|644,271,644,275,0,4036,C4030,,0|645,276,660,276,0,4036,C4030,10_10,50|661,275,661,266,0,STAIR5,C4030,,0|662,265,702,265,0,STAIR5,C4030,16_19,0|665,202,665,196,0,4039,C4030,,0|664,195,637,195,0,4039,C4030,14_19,50|637,195,633,195,1,,C4030,,100|633,195,607,195,0,4035,C4030,13_19,50|606,196,606,202,0,4035,C4030,,0|544,202,544,196,0,4035,C4030,,0|543,195,531,195,0,4035,C4030,6_10,50|531,195,527,195,1,,C4030,,100|527,195,514,195,0,4031,C4030,7_10,50|360,264,360,287,1,,C4001,,0|360,287,360,317,0,ELEV3,C4001,,0|360,317,360,352,0,4002,C4001,15_13,0|362,352,362,364,1,,C4001,,75|363,365,389,365,1,,C4001,,100|390,364,390,352,1,,C4001,,100|393,352,393,317,0,ELEV1,C4001,,0|393,317,393,287,0,ELEV2,C4001,,0|393,287,393,264,1,,C4001,,0|150,203,75,203,0,4025,4000A,,0|607,203,543,203,0,4035,4000C,,0|716,203,664,203,0,4039,4000D,,0|715,196,715,202,0,4039,4000E,,0|701,266,701,271,0,STAIR5,4000E,,0|702,272,717,272,0,STAIR5,4000E,,0|717,272,762,271,1,,4000E,,100|763,270,763,204,1,,4000E,,100|762,203,739,203,1,,4000E,,100|740,204,740,196,1,,4000E,,0|739,195,716,195,0,4039,4000E,17_10,56|238,205,331,205,0,4029,STAIR1,,0|420,203,514,203,0,4031,STAIR2,,0' }
};

export function build(ik, ctx) {
  const PI = Math.PI;
  const I = ctx && ctx.interiors;
  const hc = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  // the local origin is door 0 as index.js placed it (pinned at the west doors); the frame faces due east
  const D0 = I && I.doors ? I.doors.find(d => d.key === meta.id && d.door === 0) : null;
  const OX = D0 ? D0.x : -125.07, OZ = D0 ? D0.z : -561.18;
  ik.ambient = { sky: '#f3f5f9', ground: '#7d7a73', k: 0.8, env: 0.62 };
  ik.keyK = 0.3;

  const FL = ['00', '01', '02', '03', '04'];
  const FY = { '00': -4.4, '01': 0, '02': 4.3, '03': 8.4, '04': 12.4 };
  const NEXT = { '00': 0, '01': 4.3, '02': 8.4, '03': 12.4, '04': 16.2 };
  const C = {
    wall: '#ecebe6', ceilW: '#f2f2ef', plenum: '#2a2c30', beam: '#1c1e21', steel: '#1f2124', conc: '#6e6b65', concL: '#a3a19b',
    maple: hc('#ffe2b8', 1.6), mapleD: '#c99b63', navy: '#1e2b4d', seat: '#9da3ae', seatD: '#1b1f27', white: '#f4f4f2', frame: '#232528',
  };
  const CONC = { preset: 'concrete', rough: 0.5 };            // polished concrete floors (every floor, as photographed)
  const MAPLE = { preset: 'wood', rough: 0.5 };
  const BLOND = { preset: 'paint', rough: 0.42 };             // pale blond maple, sanded smooth (tiers, cubes, auditorium panels)
  const BLK = { preset: 'paint', rough: 0.55 };                // black-painted steel
  const ORANGE = { clear: 0.88, rough: 0.06 };   // the orange film glass of 2025 (coloured per band: lit amber over deep orange)
  const VOID = { '02': new Set(['C2027', 'STAIRA', 'STAIRB', 'ATRV']) };
  const isVoid = (f, id) => !!(VOID[f] && VOID[f].has(id));
  const SR = { STAIR1: [-106.2, -564.45, -96.9, -561.15], STAIR2: [-88.0, -564.6, -77.8, -561.15] };

  // ------------------------------------------------------------------ the plan
  const DEC = (s) => { const v = s.split(',').map(Number), R = []; for (let i = 0; i < v.length; i += 2) R.push([v[i] / 10 - 130, v[i + 1] / 10 - 585]); return R; };
  const OPEN = {}, WALLS = {}, ROOMS = {};
  for (const f of FL) {
    OPEN[f] = {}; ROOMS[f] = {};
    for (const part of PLAN[f].open.split(';')) { const k = part.indexOf(':'); OPEN[f][part.slice(0, k)] = DEC(part.slice(k + 1)); }
    if (PLAN[f].rooms) for (const part of PLAN[f].rooms.split(';')) { const k = part.indexOf(':'); ROOMS[f][part.slice(0, k)] = DEC(part.slice(k + 1)); }
    WALLS[f] = PLAN[f].walls.split('|').map(r => {
      const q = r.split(',');
      return { x0: q[0] / 10 - 130, z0: q[1] / 10 - 585, x1: q[2] / 10 - 130, z1: q[3] / 10 - 585, k: +q[4], other: q[5], owner: q[6],
        doors: q[7] ? q[7].split('/').map(s => { const p = s.split('_'); return { s: p[0] / 10, w: p[1] / 10, e: p[2] }; }) : [], gl: (+q[8] || 0) / 100 };
    });
  }
  const chOf = (f, id) => SR[id] ? NEXT[f] - FY[f] - 0.3 : f === '00' ? 2.75 : f === '01' ? (id === 'C1027' ? 7.8 : id === '1039' ? 3.7 : 3.5) : 3.3;
  const MEN = new Set(['0030', '1030', '2030', '3030', '4030']), WOMEN = new Set(['0010', '1010', '2010', '3010', '4010']);
  const ALLG = new Set(['0008', '0032', '1008', '1032', '2008', '2032', '3008', '3032', '4008', '4032']);
  const COLX = [-124.4, -115.2, -106.1, -97.0, -87.8, -78.7, -69.5, -60.4];   // the 30 ft structural grid

  // ------------------------------------------------------------------ 2-D helpers
  const pip = (x, z, R) => { let ins = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const area = (R) => { let a = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const bbox = (R) => { const xs = R.map(p => p[0]), zs = R.map(p => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; };
  const grow = (R, d) => {
    const s = area(R) > 0 ? 1 : -1, n = R.length, out = [];
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return s > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L]; };
    for (let i = 0; i < n; i++) {
      const p = R[i], n1 = nrm(R[(i + n - 1) % n], p), n2 = nrm(p, R[(i + 1) % n]);
      const k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      out.push([p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]);
    }
    return out;
  };
  const polyFill = (m, R, y, color, down = false) => {
    const f = THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of f) {
      let a = R[i], b = R[j], c = R[k];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if ((ny < 0) !== down) [b, c] = [c, b];
      ik.quad(m, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [c[0], y, c[1]], color);
    }
  };
  // intervals along [a, b] (step st) where test(t) holds
  const runs1D = (test, a, b, st = 0.25, min = 0.3) => {
    const out = []; let s = null;
    for (let t = a; t <= b + 1e-6; t += st) { const ok = test(t); if (ok && s === null) s = t; if (!ok && s !== null) { if (t - st - s >= min) out.push([s, t - st]); s = null; } }
    if (s !== null && b - s >= min) out.push([s, b]);
    return out;
  };
  const ryU = (ux, uz) => Math.atan2(-uz, ux);
  const obox = (m, cx, cz, len, dep, y0, y1, ry, color, skip) => ik.box(m, cx - len / 2, y0, cz - dep / 2, cx + len / 2, y1, cz + dep / 2, { ry, color, skip });
  const kbox = ik.box;
  const wallS = (m, x0, z0, x1, z1, y0, y1, o) => {   // a kit wall without the faces hidden in floor and ceiling
    ik.box = (mm, a, b, c, d, e, f, oo = {}) => kbox.call(ik, mm, a, b, c, d, e, f, { ...oo, skip: (oo.skip || '') + (b <= y0 + 0.01 ? 'b' : '') + (e >= y1 - 0.01 ? 't' : '') });
    try { ik.wall(m, x0, z0, x1, z1, y0, y1, o); } finally { delete ik.box; }
  };
  const beam = (m, x0, z0, x1, z1, y0, y1, wd, color) => obox(m, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), wd, y0, y1, Math.atan2(-(z1 - z0), x1 - x0), color);
  const lamp = (x, y, z, w, d, k = 3.2, color = '#fff6ea') => ik.quad('glow', [x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], hc(color, k));
  const railSolid = (x0, z0, x1, z1, y, h = 1.07) => {
    const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * 0.12, nz = (x1 - x0) / L * 0.12;
    ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y - 0.3, y + h);
  };
  // black steel guard: flat posts, bar pickets, a maple handrail on top (as on the CIF stairs and balconies)
  const rail = (x0, z0, x1, z1, y, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.08) return;
    const h = o.h || 1.07, ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / 1.5)), np = Math.max(2, Math.round(L / 0.16));
    for (let i = 0; i <= n; i++) { const f = i / n; obox(BLK, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, 0.05, 0.05, y, y + h - 0.05, ry, C.steel, 'b'); }
    for (let i = 1; i < np; i++) { const f = i / np; obox(BLK, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, 0.016, 0.016, y + 0.06, y + h - 0.08, ry, C.steel, 'tb'); }
    beam(BLK, x0, z0, x1, z1, y + 0.04, y + 0.08, 0.04, C.steel);
    beam(BLK, x0, z0, x1, z1, y + h - 0.1, y + h - 0.06, 0.04, C.steel);
    beam(MAPLE, x0, z0, x1, z1, y + h - 0.06, y + h, 0.07, C.maple);
    if (o.solid !== false) railSolid(x0, z0, x1, z1, y, h);
  };
  // a sloped guard along a flight running in x at z (from xa at ya to xb at yb)
  const flightRail = (xa, xb, z, ya, yb, o = {}) => {
    const h = 1.0, L = Math.abs(xb - xa), n = Math.max(2, Math.round(L / 1.4)), np = Math.max(2, Math.round(L / 0.18));
    const ang = Math.atan2(yb - ya, xb - xa), sl = Math.hypot(xb - xa, yb - ya);
    for (let i = 0; i <= n; i++) { const f = i / n, x = xa + (xb - xa) * f, y = ya + (yb - ya) * f; ik.box(BLK, x - 0.025, y, z - 0.025, x + 0.025, y + h, z + 0.025, { color: C.steel, skip: 'b' }); }
    if (o.pickets !== false) for (let i = 1; i < np; i++) { const f = i / np, x = xa + (xb - xa) * f, y = ya + (yb - ya) * f; ik.box(BLK, x - 0.008, y + 0.05, z - 0.008, x + 0.008, y + h - 0.06, z + 0.008, { color: C.steel, skip: 'tb' }); }
    ik.geo(MAPLE, new THREE.BoxGeometry(sl, 0.06, 0.07), (xa + xb) / 2, (ya + yb) / 2 + h, z, { rz: ang, color: C.maple });
    ik.geo(BLK, new THREE.BoxGeometry(sl, 0.04, 0.04), (xa + xb) / 2, (ya + yb) / 2 + 0.06, z, { rz: ang, color: C.steel });
    ik.solid([[Math.min(xa, xb), z - 0.1], [Math.max(xa, xb), z - 0.1], [Math.max(xa, xb), z + 0.1], [Math.min(xa, xb), z + 0.1]], Math.min(ya, yb) - 0.2, Math.max(ya, yb) + h);
  };
  // the CIF ceiling: white acoustic baffles in north-south strips over a dark plenum, black beams on the column lines,
  // round downlights in the gaps
  const cifCeil = (R, y, h, o = {}) => {
    const yc = y + h, [x0, z0, x1, z1] = bbox(R), pd = o.plenum ?? 0.34;
    polyFill('matte', R, yc + pd, C.plenum, true);
    ik.ceilZone(R, yc);
    const inR = (x, z) => pip(x, z, R);
    for (let x = x0 + 0.2; x < x1 - 0.25; x += 1.22) {
      const xa = x, xb = Math.min(x + 0.86, x1 - 0.04);
      for (const [a, b] of runs1D((z) => inR(xa + 0.03, z) && inR(xb - 0.03, z), z0 + 0.04, z1 - 0.04, 0.2, 0.25)) ik.box('paint', xa, yc, a, xb, yc + 0.06, b, { color: C.ceilW, skip: 't' });
      if (!o.noLights) for (const [a, b] of runs1D((z) => inR(xb + 0.18, z), z0 + 0.3, z1 - 0.3, 0.2, 0.4)) {
        for (let z = a + 0.6; z < b - 0.3; z += 2.45) lamp(xb + 0.18, yc + pd - 0.02, z, 0.16, 0.16, 4.2, '#fff3e2');
      }
    }
    if (!o.noBeams) for (const cx of COLX) if (cx > x0 + 0.2 && cx < x1 - 0.2) for (const [a, b] of runs1D((z) => inR(cx, z), z0 + 0.02, z1 - 0.02, 0.2, 0.4)) ik.box(BLK, cx - 0.16, yc - 0.12, a, cx + 0.16, yc + pd, b, { color: C.beam, skip: 't' });
  };

  // ------------------------------------------------------------------ one texture atlas for every sign, screen and board
  const AW = 2048, cv = document.createElement('canvas'), cells = [];
  function cell(w, h, draw) { const c = { w, h, draw, u0: 0, u1: 0, v0: 0, v1: 0 }; cells.push(c); return c; }
  function packAtlas() {
    let x = 0, y = 0, row = 0;
    for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (x + c.w > AW) { x = 0; y += row + 4; row = 0; } c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h); }
    const AH = Math.ceil((y + row) / 4) * 4; cv.width = AW; cv.height = AH;
    const g = cv.getContext('2d');
    for (const c of cells) {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); c.draw(g, c.w, c.h); g.restore();
      c.u0 = (c.x + 1) / AW; c.u1 = (c.x + c.w - 1) / AW; c.v0 = 1 - (c.y + c.h - 1) / AH; c.v1 = 1 - (c.y + 1) / AH;
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const SIGN = { map: tex, rough: 0.6 }, GLOW = { glow: true, map: tex };
  const F = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif', MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';
  const MARK = '"Marker Felt", "Comic Sans MS", "Segoe Print", cursive';
  function T(g, s, x, y, px, color = '#fff', weight = 700, align = 'left', font = F, maxW = 0) {
    g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${font}`; } }
    g.fillText(s, x, y);
  }
  // a textured quad facing ry (0: faces +z, PI/2: +x), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0, color) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    ik.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), color, () => U[k++]);
  }
  const glowK = (k) => hc('#ffffff', k);
  const A = {};
  // room signs: dark grey, white raised number and a braille row (no names)
  const PLQ = new Map();
  const plaque = (num) => {
    if (PLQ.has(num)) return PLQ.get(num);
    const c = cell(64, 64, (g, w, h) => {
      g.fillStyle = '#3b3e43'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4e54'; g.fillRect(2, 2, w - 4, h - 4);
      T(g, num, w / 2, 24, 19, '#f2f2f2', 700, 'center', F, w - 8);
      g.fillStyle = '#c9ccd0'; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i * 7 + j * 3 + num.charCodeAt(i % num.length)) % 3) { g.beginPath(); g.arc(14 + i * 5, 44 + j * 5, 1.3, 0, PI * 2); g.fill(); }
    });
    PLQ.set(num, c); return c;
  };
  for (const f of FL) for (const w of WALLS[f]) if (w.k === 0 && w.doors.length && !/^(STAIR|ELEV)/.test(w.other)) plaque(w.other);
  for (const n of ['0027', '1025', '1035', '2035', '2025']) plaque(n);
  const rest = (label, kind) => cell(64, 96, (g, w, h) => {
    g.fillStyle = '#3b3e43'; g.fillRect(0, 0, w, h);
    const fig = (x, dress) => { g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(x, 20, 5, 0, PI * 2); g.fill(); if (dress) { g.beginPath(); g.moveTo(x - 3, 27); g.lineTo(x + 3, 27); g.lineTo(x + 9, 48); g.lineTo(x - 9, 48); g.fill(); g.fillRect(x - 4, 48, 3, 10); g.fillRect(x + 1, 48, 3, 10); } else { g.fillRect(x - 5, 27, 10, 20); g.fillRect(x - 5, 47, 4, 12); g.fillRect(x + 1, 47, 4, 12); } };
    const wheel = (x) => { g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.beginPath(); g.arc(x, 52, 7, 0, PI * 2); g.stroke(); g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(x - 2, 28, 3.5, 0, PI * 2); g.fill(); g.fillRect(x - 4, 33, 4, 12); };
    if (kind === 'w') { fig(22, true); wheel(46); } else if (kind === 'm') { fig(22, false); wheel(46); } else { fig(14, false); fig(32, true); wheel(51); }
    T(g, label, w / 2, 78, 11, '#f2f2f2', 700, 'center', F, w - 6);
  });
  A.rW = rest('WOMEN', 'w'); A.rM = rest('MEN', 'm'); A.rA = rest('ALL GENDER', 'a');
  A.stair = cell(64, 64, (g, w, h) => { g.fillStyle = '#3b3e43'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f2f2'; for (let i = 0; i < 4; i++) g.fillRect(12 + i * 10, 46 - i * 9, 10, 9 + i * 9); });
  A.lift = cell(64, 112, (g, w, h) => {
    g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d8186'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    for (const [y, up] of [[38, 1], [74, 0]]) { g.fillStyle = '#e8eaec'; g.beginPath(); g.arc(w / 2, y, 13, 0, PI * 2); g.fill(); g.fillStyle = '#333'; g.beginPath(); g.moveTo(w / 2 - 6, y + (up ? 4 : -4)); g.lineTo(w / 2 + 6, y + (up ? 4 : -4)); g.lineTo(w / 2, y + (up ? -5 : 5)); g.fill(); }
  });
  A.exit = cell(200, 80, (g, w, h) => { g.fillStyle = '#0f1410'; g.fillRect(0, 0, w, h); T(g, 'EXIT', w / 2, h / 2 + 2, 58, '#3dff6a', 800, 'center'); });
  const board = (lines, extra) => cell(512, 256, (g, w, h) => {
    g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa0a6'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    const ink = ['#1f4fbf', '#222', '#c62828', '#1b5e20'];
    lines.forEach((s, i) => T(g, s, 24, 38 + i * 44, 26, ink[i % ink.length], 600, 'left', MARK, w * 0.62));
    if (extra) extra(g, w, h);
  });
  A.wb = [
    board(['ECE 110: Lab 6 report', 'V = IR,  P = VI', 'KCL: sum of I in = 0', 'office hrs 4-6 CIF 3039'], (g, w) => { g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 6; i++) { g.lineTo(w * 0.7 + i * 18, 60 + (i % 2) * 30); } g.stroke(); }),
    board(['MATH 241: div F = ?', 'Stokes: curl F . dS', 'Exam 2 Thursday', 'bring your i-card'], null),
    board(['CS 124 MP due Fri', 'for (int i = 0; ...)', 'O(n) vs O(n^2)', 'git push origin main'], null),
    board(['PHYS 211 group 7', 'F = ma, sum torques', 'free body diagram!', 'DO NOT ERASE'], (g, w) => { g.strokeStyle = '#1f4fbf'; g.lineWidth = 3; g.strokeRect(w * 0.7, 40, 100, 100); g.beginPath(); g.moveTo(w * 0.7 + 50, 90); g.lineTo(w * 0.7 + 50, 190); g.stroke(); }),
  ];
  A.slide = cell(768, 432, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h * 0.17); g.fillStyle = '#ff5f05'; g.fillRect(0, h * 0.17, w, h * 0.02);
    T(g, 'CS 225: Graph Traversals', w * 0.04, h * 0.09, h * 0.09, '#ffffff', 700, 'left', F, w * 0.92);
    ['BFS: visit by distance (queue)', 'DFS: go deep first (stack)', 'Both run in O(|V| + |E|)', 'Exam 2 next week in this room'].forEach((b, i) => T(g, '•  ' + b, w * 0.05, h * (0.32 + i * 0.13), h * 0.06, '#222', 500, 'left', F, w * 0.6));
    g.strokeStyle = '#13294b'; g.lineWidth = 4; const P = [[0.78, 0.35], [0.7, 0.55], [0.86, 0.55], [0.66, 0.78], [0.76, 0.78], [0.92, 0.78]];
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]) { g.beginPath(); g.moveTo(P[a][0] * w, P[a][1] * h); g.lineTo(P[b][0] * w, P[b][1] * h); g.stroke(); }
    for (const [x, y] of P) { g.fillStyle = '#ff5f05'; g.beginPath(); g.arc(x * w, y * h, 13, 0, PI * 2); g.fill(); }
  });
  A.slide2 = cell(768, 432, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h * 0.17); g.fillStyle = '#ff5f05'; g.fillRect(0, h * 0.17, w, h * 0.02);
    T(g, 'ECE 120: Finite State Machines', w * 0.04, h * 0.09, h * 0.09, '#ffffff', 700, 'left', F, w * 0.92);
    ['Next state = f(state, input)', 'Moore: output from state only', 'Draw the state table first', 'HW 7 due Wednesday'].forEach((b, i) => T(g, '•  ' + b, w * 0.05, h * (0.32 + i * 0.13), h * 0.06, '#222', 500, 'left', F, w * 0.6));
    g.strokeStyle = '#13294b'; g.lineWidth = 4; for (const [x, y, l] of [[0.74, 0.45, 'S0'], [0.9, 0.45, 'S1'], [0.82, 0.75, 'S2']]) { g.beginPath(); g.arc(x * w, y * h, 30, 0, PI * 2); g.stroke(); T(g, l, x * w, y * h, 22, '#13294b', 700, 'center'); }
  });
  A.navyScreen = cell(512, 288, (g, w, h) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, 40); T(g, 'Group work: 15 min', 20, 21, 22, '#fff', 700); ['1. Read the problem', '2. Sketch a plan', '3. Ask a TA if stuck'].forEach((s, i) => T(g, s, 30, 90 + i * 50, 26, '#222', 500)); });
  // big black-and-white portraits on the atrium walls (stylised faces, not anyone in particular)
  A.faces = [0, 1, 2, 3].map(k => cell(256, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9d9d6'); gr.addColorStop(1, '#bdbdba'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const tone = ['#7a7a78', '#5e5e5c', '#8b8b88', '#6c6c6a'][k], dark = ['#2c2c2b', '#1d1d1c', '#3a3a39', '#262625'][k];
    g.fillStyle = dark; g.beginPath(); g.ellipse(w / 2, h * 0.92, w * 0.46, h * 0.26, 0, PI, 0); g.fill();
    g.fillStyle = tone; g.fillRect(w * 0.42, h * 0.58, w * 0.16, h * 0.12);
    g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.24, h * 0.22, 0, 0, PI * 2); g.fill();
    g.fillStyle = dark; g.beginPath(); g.ellipse(w / 2, h * (k % 2 ? 0.27 : 0.3), w * (k === 2 ? 0.3 : 0.26), h * (k === 2 ? 0.17 : 0.12), 0, PI, 0); g.fill();
    g.fillStyle = '#333'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + sd * w * 0.09, h * 0.41, 7, 4, 0, 0, PI * 2); g.fill(); }
    g.strokeStyle = '#3a3a39'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * 0.5, 16, 0.25 * PI, 0.75 * PI); g.stroke();
  }));
  A.wayfind = cell(512, 128, (g, w, h) => {
    g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(0, h - 8, w, 8);
    T(g, 'Classrooms 1035  1038  1039', 24, 36, 30, '#fff', 700, 'left', F, w - 48); T(g, 'Auditorium 1025 (upper) / 0027 (lower)', 24, 84, 26, '#dfe5ee', 600, 'left', F, w - 48);
  });
  A.cushion = cell(64, 64, (g, w, h) => { g.fillStyle = '#4b4f55'; g.fillRect(0, 0, w, h); g.fillStyle = '#585c63'; g.fillRect(4, 4, w - 8, h - 8); });
  packAtlas();

  // ------------------------------------------------------------------ doors on a wall face
  const wallFrame = (w) => { const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0) || 1; return { L, ux: (w.x1 - w.x0) / L, uz: (w.z1 - w.z0) / L }; };
  // a light maple door in a black steel frame with a narrow vision lite (o.open: frame only; o.lift: steel lift doors)
  const doorLeaf = (w, s, wd, y, n, th, o = {}) => {
    const { ux, uz } = wallFrame(w), ry = ryU(ux, uz), at = (a, off) => [w.x0 + ux * a + n[0] * off, w.z0 + uz * a + n[1] * off];
    const fy = y + 2.25, face = th, ws = (n[0] * -uz + n[1] * ux) > 0 ? 's' : 'n';
    if (o.lift) {
      let [cx, cz] = at(s, face + 0.02); obox('chrome', cx, cz, wd + 0.16, 0.04, y, fy + 0.08, ry, '#c3c7cb', 'b' + ws);
      [cx, cz] = at(s, face + 0.045); obox('chrome', cx, cz, wd, 0.01, y, fy, ry, '#a9aeb3', 'tbew' + ws);
      [cx, cz] = at(s, face + 0.052); obox('matte', cx, cz, 0.012, 0.004, y, fy, ry, '#4f5358', 'tbew' + ws);
      const [bx, bz] = at(s + wd / 2 + 0.3, face + 0.006); panel(SIGN, A.lift, bx, y + 1.1, bz, 0.09, 0.16, Math.atan2(n[0], n[1]));
      return;
    }
    for (const sd of [-1, 1]) { const [cx, cz] = at(s + sd * (wd / 2 + 0.03), face + 0.02); obox(BLK, cx, cz, 0.06, 0.05, y, fy + 0.06, ry, C.frame, 'tb' + ws); }
    let [cx, cz] = at(s, face + 0.02); obox(BLK, cx, cz, wd + 0.12, 0.05, fy, fy + 0.06, ry, C.frame, 'tew' + ws);
    if (o.open) return;
    [cx, cz] = at(s, face + 0.015); obox(MAPLE, cx, cz, wd, 0.03, y, fy, ry, C.maple, 'tbew' + ws);
    const leaves = wd > 1.5 ? [s - wd / 4, s + wd / 4] : [s];
    for (const c of leaves) {
      [cx, cz] = at(c - (wd > 1.5 ? 0 : wd * 0.22), face + 0.034); obox('glass', cx, cz, 0.12, 0.004, y + 1.0, y + 1.95, ry, '#9fb4bd', 'tbew' + ws);
    }
    if (wd > 1.5) { [cx, cz] = at(s, face + 0.032); obox('matte', cx, cz, 0.012, 0.004, y, fy, ry, '#8a6a40', 'tbew' + ws); }
    const latch = s + (wd / 2 - 0.12) * (wd > 1.5 ? 0 : 1);
    [cx, cz] = at(latch + (wd > 1.5 ? 0.1 : 0), face + 0.05); obox('chrome', cx, cz, 0.13, 0.03, y + 0.98, y + 1.02, ry, '#c9ccd0', ws);
    if (o.sign) { const [px, pz] = at(s + wd / 2 + 0.22, face + 0.004); panel(SIGN, o.sign, px, y + 1.5, pz, o.sw || 0.15, o.sh || 0.15, Math.atan2(n[0], n[1])); }
  };
  // a full-height glass partition along a wall run (black mullions, head and base), solid
  const glassRun = (x0, z0, x1, z1, y0, y1, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.1) return;
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = ryU(ux, uz), gm = o.glass || 'glass';
    if (gm === ORANGE) {   // glowing amber: a vertical gradient from deep red-orange at the sill to bright amber at the head
      const NB = 6, c0 = hc('#b82204', 1.0), c1 = hc('#ff7a0a', 1.3);
      for (let i = 0; i < NB; i++) { const ya = y0 + 0.08 + (y1 - y0 - 0.16) * i / NB, yb = y0 + 0.08 + (y1 - y0 - 0.16) * (i + 1) / NB; ik.quad(gm, [x0, ya, z0], [x1, ya, z1], [x1, yb, z1], [x0, yb, z0], c0.clone().lerp(c1, (i + 0.5) / NB)); }
    } else ik.quad(gm, [x0, y0 + 0.08, z0], [x1, y0 + 0.08, z1], [x1, y1 - 0.08, z1], [x0, y1 - 0.08, z0], o.tint);
    const n = Math.max(1, Math.round(L / (o.step || 1.5)));
    for (let i = 0; i <= n; i++) { const f = i / n; obox(BLK, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, 0.05, 0.1, y0, y1, ry, C.frame, 'tb'); }
    for (const [a, b] of [[y0, y0 + 0.08], [y1 - 0.08, y1], ...(o.transom ? [[y0 + o.transom, y0 + o.transom + 0.05]] : [])]) beam(BLK, x0, z0, x1, z1, a, b, 0.1, C.frame);
    if (o.solid !== false) { const nx = -uz * 0.15, nz = ux * 0.15; ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y0 - 0.3, y1); }
  };

  // ------------------------------------------------------------------ a floor from the plan
  const ENTR = [];   // [door index, x, z, nx, nz (out), width]
  const OPEN_DOORS = new Set(['1025', '0027', '1035', '2035', '2025']);
  const ATR1 = (w) => {   // first-floor plan edges the atrium replaces (the foot of the tiers, the STAIRA side)
    const xa = Math.min(w.x0, w.x1), xb = Math.max(w.x0, w.x1), za = Math.min(w.z0, w.z1), zb = Math.max(w.z0, w.z1);
    if (w.owner === 'C1027' && w.other === '1025') return true;
    if (w.k === 1 && w.owner === 'C1027' && xb - xa < 0.3 && Math.abs(xa + 95.4) < 0.5) return true;
    return w.k === 1 && za > -566.6 && zb < -564.2 && xa > -114 && xb < -94.9;
  };
  function buildFloor(f) {
    const y = FY[f], O = OPEN[f];
    for (const [id, R] of Object.entries(O)) {
      if (isVoid(f, id) || SR[id]) continue;
      const ch = chOf(f, id);
      polyFill(CONC, R, y, f === '00' ? '#676561' : (id === 'C1027' || id === 'C1029' || id === 'C1000') ? '#a19d96' : C.conc); ik.floorZone(grow(R, 0.25), y);
      cifCeil(R, y, ch);
      // bulkheads where a lower ceiling meets this one
      for (let i = 0; i < R.length; i++) {
        const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
        let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (pip(mx + nx * 0.1, mz + nz * 0.1, R)) { nx = -nx; nz = -nz; }
        for (const [id2, R2] of Object.entries(O)) {
          if (id2 === id || isVoid(f, id2) || !pip(mx + nx * 0.3, mz + nz * 0.3, R2)) continue;
          const ch2 = chOf(f, id2);
          if (ch2 < ch - 0.05) beam('plaster', a[0], a[1], b[0], b[1], y + ch2, y + ch + 0.36, 0.08, C.wall);
          break;
        }
      }
    }
    for (const w of WALLS[f]) {
      const voidOwner = isVoid(f, w.owner);
      if (voidOwner && w.k !== 0) continue;
      if (f === '01' && ATR1(w)) continue;
      const R = O[w.owner]; if (!R) continue;
      const { L, ux, uz } = wallFrame(w); if (L < 0.05) continue;
      let n = [-uz, ux]; const mx = (w.x0 + w.x1) / 2, mz = (w.z0 + w.z1) / 2;
      if (!pip(mx + n[0] * 0.35, mz + n[1] * 0.35, R)) n = [uz, -ux];
      const ch = voidOwner ? NEXT[f] - y - 0.6 : chOf(f, w.owner);
      if (w.k === 0) {                                                       // a room
        const y1 = y + ch + 0.36, th = 0.07, opens = [];
        if (w.gl > 0.5 && w.other !== '2035') {   // glass to the corridor
          const orange = w.other === '2025';
          const cut = w.doors.map(d => [d.s - d.w / 2 - 0.03, d.s + d.w / 2 + 0.03]).sort((a, b) => a[0] - b[0]);
          let a = 0; const segs = [];
          for (const [p, q] of cut) { if (p > a + 0.05) segs.push([a, p]); a = q; }
          if (L > a + 0.05) segs.push([a, L]);
          for (const [p, q] of segs) glassRun(w.x0 + ux * p, w.z0 + uz * p, w.x0 + ux * q, w.z0 + uz * q, y, y + ch, { glass: orange ? ORANGE : 'glass', tint: orange ? undefined : '#c9dbe2', transom: orange ? undefined : 2.45 });
          for (const d of w.doors) {
            const open = OPEN_DOORS.has(w.other);
            if (open) { doorLeaf(w, d.s, d.w, y, n, th, { open: true }); doorLeaf(w, d.s, d.w, y, [-n[0], -n[1]], th, { open: true }); }
            else doorLeaf(w, d.s, d.w, y, n, th, { sign: PLQ.get(w.other) });
            const P0 = [w.x0 + ux * (d.s - d.w / 2), w.z0 + uz * (d.s - d.w / 2)], P1 = [w.x0 + ux * (d.s + d.w / 2), w.z0 + uz * (d.s + d.w / 2)];
            beam(BLK, P0[0], P0[1], P1[0], P1[1], y + 2.31, y + ch, 0.1, C.frame);
            if (!open) { const nx = -uz * 0.15, nz = ux * 0.15; ik.solid([[P0[0] + nx, P0[1] + nz], [P1[0] + nx, P1[1] + nz], [P1[0] - nx, P1[1] - nz], [P0[0] - nx, P0[1] - nz]], y - 0.3, y + ch); }
          }
          wallS('plaster', w.x0, w.z0, w.x1, w.z1, y + ch, y1, { thick: 0.14, color: C.wall, collide: false });
          continue;
        }
        for (const d of w.doors) {
          const num = w.other;
          if (OPEN_DOORS.has(num)) { opens.push({ at: d.s - d.w / 2, w: d.w, y0: y, y1: y + 2.3 }); doorLeaf(w, d.s, d.w, y, n, th, { open: true }); doorLeaf(w, d.s, d.w, y, [-n[0], -n[1]], th, { open: true }); continue; }
          const sign = MEN.has(num) ? A.rM : WOMEN.has(num) ? A.rW : ALLG.has(num) ? A.rA : /^STAIR/.test(num) ? A.stair : PLQ.get(num);
          const rs = sign === A.rM || sign === A.rW || sign === A.rA;
          doorLeaf(w, d.s, d.w, y, n, th, { sign, sw: rs ? 0.13 : 0.15, sh: rs ? 0.2 : 0.15 });
        }
        if (/^ELEV/.test(w.other) && !w.doors.length && L > 1.5) doorLeaf(w, L / 2, 1.1, y, n, th, { lift: true });
        wallS('plaster', w.x0, w.z0, w.x1, w.z1, y, y1, { thick: 0.14, color: C.wall, openings: opens });
      } else if (w.k === 1) {                                                // the outside
        const y1 = y + ch + 0.36, ents = w.doors.filter(d => d.e), ops = ents.map(d => ({ at: d.s - d.w / 2, w: d.w, y0: y, y1: y + 2.45 }));
        for (const d of ents) {
          const k = +d.e.slice(1), cx = w.x0 + ux * d.s, cz = w.z0 + uz * d.s, ry = ryU(ux, uz);
          ENTR.push([k, cx, cz, -n[0], -n[1], d.w]);
          for (const sd of [-1, 0, 1]) obox(BLK, cx + ux * sd * d.w / 2, cz + uz * sd * d.w / 2, 0.07, 0.16, y, y + 2.45, ry, C.frame);
          obox(BLK, cx, cz, d.w + 0.08, 0.16, y + 2.4, y + 2.5, ry, C.frame);
          obox('glass', cx, cz, d.w - 0.1, 0.03, y + 0.05, y + 2.4, ry);
          for (const sd of [-1, 1]) obox('chrome', cx + ux * sd * 0.14 + n[0] * 0.05, cz + uz * sd * 0.14 + n[1] * 0.05, 0.03, 0.03, y + 0.85, y + 1.6, ry, '#c9ccd0');
          obox('window', cx - n[0] * 0.8, cz - n[1] * 0.8, d.w + 0.6, 0.02, y, y + 2.6, ry);
          ik.solid([[cx - n[0] * 0.35 - ux * d.w, cz - n[1] * 0.35 - uz * d.w], [cx - n[0] * 0.35 + ux * d.w, cz - n[1] * 0.35 + uz * d.w], [cx - n[0] * 0.9 + ux * d.w, cz - n[1] * 0.9 + uz * d.w], [cx - n[0] * 0.9 - ux * d.w, cz - n[1] * 0.9 - uz * d.w]], y - 0.5, y + 3);
          obox('fabric', cx + n[0] * 0.85, cz + n[1] * 0.85, d.w, 1.5, y, y + 0.012, ry, '#2b2d31');
          panel(GLOW, A.exit, cx + n[0] * 0.17, y + 2.75, cz + n[1] * 0.17, 0.36, 0.14, Math.atan2(n[0], n[1]), glowK(1.4));
          ik.floorZone([[cx - ux * d.w / 2 - n[0] * 0.3, cz - uz * d.w / 2 - n[1] * 0.3], [cx + ux * d.w / 2 - n[0] * 0.3, cz + uz * d.w / 2 - n[1] * 0.3], [cx + ux * d.w / 2 + n[0] * 0.8, cz + uz * d.w / 2 + n[1] * 0.8], [cx - ux * d.w / 2 + n[0] * 0.8, cz - uz * d.w / 2 + n[1] * 0.8]], y);
        }
        if (f === '00' || w.gl < 0.5 && !ents.length) { wallS('plaster', w.x0, w.z0, w.x1, w.z1, y, y1, { thick: 0.3, color: C.wall, openings: ops }); continue; }
        // curtain wall: daylight glass, black mullions and transoms, a collider between door openings
        const ry = ryU(ux, uz), inOp = (a) => ents.some(d => Math.abs(a - d.s) < d.w / 2 + 0.05);
        const cut = ents.map(d => [d.s - d.w / 2, d.s + d.w / 2]).sort((a, b) => a[0] - b[0]);
        let a = 0; const runs = [];
        for (const [p, q] of cut) { if (p > a + 0.02) runs.push([a, p]); a = q; } if (L > a + 0.02) runs.push([a, L]);
        const yt = y + ch;
        for (const [p, q] of runs) {
          const P0 = [w.x0 + ux * p, w.z0 + uz * p], P1 = [w.x0 + ux * q, w.z0 + uz * q], o = [n[0] * 0.08, n[1] * 0.08];
          ik.quad('window', [P0[0] - o[0], y, P0[1] - o[1]], [P1[0] - o[0], y, P1[1] - o[1]], [P1[0] - o[0], yt, P1[1] - o[1]], [P0[0] - o[0], yt, P0[1] - o[1]]);
          ik.quad('window', [P1[0] - o[0], y, P1[1] - o[1]], [P0[0] - o[0], y, P0[1] - o[1]], [P0[0] - o[0], yt, P0[1] - o[1]], [P1[0] - o[0], yt, P1[1] - o[1]]);
          const ct = 0.16, nx = n[0] * ct, nz = n[1] * ct;
          ik.solid([[P0[0] + nx, P0[1] + nz], [P1[0] + nx, P1[1] + nz], [P1[0] - nx, P1[1] - nz], [P0[0] - nx, P0[1] - nz]], y - 0.5, y1);
          const c = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2];
          obox(BLK, c[0], c[1], q - p, 0.14, y, y + 0.1, ry, C.frame);
          for (const ty of ents.length ? [y + 2.5, yt - 0.1] : [yt - 0.1]) obox(BLK, c[0], c[1], q - p, 0.14, ty, ty + 0.1, ry, C.frame);
          if (ch > 5) obox(BLK, c[0], c[1], q - p, 0.3, y + 4.0, y + 4.6, ry, C.frame);
        }
        wallS('plaster', w.x0, w.z0, w.x1, w.z1, yt, y1, { thick: 0.3, color: C.wall, collide: false });
        for (let a2 = 0; a2 <= L + 0.01; a2 += Math.max(1.2, L / Math.max(1, Math.round(L / 1.52)))) {
          if (inOp(a2)) continue; obox(BLK, w.x0 + ux * a2, w.z0 + uz * a2, 0.07, 0.18, y, yt, ry, C.frame, 'tb');
        }
      } else {                                                               // a balcony edge over a void
        if (SR[w.owner]) continue;
        if ((w.owner === '2023A' || w.owner === '2000A') && /^(C2027|STAIRA|STAIRB)$/.test(w.other)) continue;
        rail(w.x0, w.z0, w.x1, w.z1, y);
        beam(BLK, w.x0 - n[0] * 0.06, w.z0 - n[1] * 0.06, w.x1 - n[0] * 0.06, w.z1 - n[1] * 0.06, y - 0.6, y + 0.02, 0.1, C.steel);
      }
    }
  }
  for (const f of FL) buildFloor(f);

  const clearAt = (f, x, z, r = 0.5) => Object.entries(OPEN[f]).some(([id, R]) => !isVoid(f, id) && !SR[id] && pip(x, z, R)) && WALLS[f].every(w => segD(x, z, [w.x0, w.z0], [w.x1, w.z1]) >= r)
    && !Object.values(SR).some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
  const WHITE_TOP = { top: 'plastic', topColor: '#ecebe6', leg: 'metal', legColor: '#1d1e20' };
  const meshChair = (x, z, ry, y, k = 0) => ik.chair(x, z, ry, { y, color: ['#c8cacc', '#2b2d31', '#9a9ea3'][k % 3], mat: 'plastic', leg: 'metal', legColor: '#1d1e20' });
  // plain wall faces (inner face of a room nobody else builds)
  const plainWall = (x0, z0, x1, z1, y0, y1, color = C.wall, m = 'plaster') => wallS(m, x0, z0, x1, z1, y0, y1, { thick: 0.12, color });
  // curtain wall in a plane (black mullions every ~1.5 m, transoms), solid
  const curtain = (x0, z0, x1, z1, y0, y1, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = ryU(ux, uz);
    const n = Math.max(1, Math.round(L / (o.step || 1.52))), base = o.base || (() => y0);
    for (let i = 0; i < n; i++) {   // bay by bay, so the glass can step down a stair
      const f0 = i / n, f1 = (i + 1) / n, ax = x0 + (x1 - x0) * f0, az = z0 + (z1 - z0) * f0, bx = x0 + (x1 - x0) * f1, bz = z0 + (z1 - z0) * f1;
      const yb = Math.min(base(ax, az), base(bx, bz));
      ik.quad('window', [ax, yb, az], [bx, yb, bz], [bx, y1, bz], [ax, y1, az]);
      ik.quad('window', [bx, yb, bz], [ax, yb, az], [ax, y1, az], [bx, y1, bz]);
      for (const ty of [yb, ...(o.trans || []).filter(t => t > yb + 0.3), y1 - 0.1]) beam(BLK, ax, az, bx, bz, ty, ty + 0.1, 0.16, C.frame);
      const nx = -uz * 0.15, nz = ux * 0.15; ik.solid([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], yb - 0.5, y1);
    }
    for (let i = 0; i <= n; i++) { const f = i / n, mx = x0 + (x1 - x0) * f, mz = z0 + (z1 - z0) * f; obox(BLK, mx, mz, 0.07, 0.2, Math.min(base(mx, mz), base(mx - ux * L / n, mz - uz * L / n), base(mx + ux * L / n, mz + uz * L / n)), y1, ry, C.frame, 'tb'); }
  };
  const column = (x, z, y0, y1, w = 0.36) => { ik.box(BLK, x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, { color: C.steel, skip: 'tb' }); ik.solidBox(x - w / 2, z - w / 2, x + w / 2, z + w / 2, y0, y1); };
  // a diagonal steel member in a vertical plane z = zc from (xa, ya) to (xb, yb)
  const brace = (xa, ya, xb, yb, zc, w = 0.26) => { const L = Math.hypot(xb - xa, yb - ya); ik.geo(BLK, new THREE.BoxGeometry(L, w, w), (xa + xb) / 2, (ya + yb) / 2, zc, { rz: Math.atan2(yb - ya, xb - xa), color: C.steel }); };
  // open steel stair flight along x (climbing toward -x when neg): dark treads on black stringers, a walkable ramp
  const flight = (x0, z0, x1, z1, y0, y1, neg, o = {}) => {
    const n = Math.max(2, Math.round((y1 - y0) / 0.17)), len = x1 - x0, run = len / n;
    for (let i = 0; i < n; i++) {
      const top = y0 + (y1 - y0) * (i + 1) / n, a = neg ? x1 - run * (i + 1) : x0 + run * i;
      ik.box(o.tread || CONC, a - 0.01, top - (o.solidRiser ? 0.17 : 0.05), z0, a + run + 0.01, top, z1, { color: o.treadColor || '#55575b', skip: o.solidRiser ? 'b' : '' });
    }
    ik.ramps.push({ x0, z0, x1, z1, axis: 'x', neg, y0, y1 });
    if (o.stringers !== false) { const ang = Math.atan2(y1 - y0, len) * (neg ? -1 : 1), L = Math.hypot(len, y1 - y0); for (const z of [z0 - 0.04, z1 + 0.04]) ik.geo(BLK, new THREE.BoxGeometry(L + 0.1, 0.34, 0.06), (x0 + x1) / 2, (y0 + y1) / 2 - 0.2, z, { rz: ang, color: C.steel }); }
  };
  const tierY = (x) => 4.3 * Math.max(0, Math.min(1, (-95.33 - x) / 16.84));   // the learning stair surface

  // ------------------------------------------------------------------ the atrium: the learning stair, its two stairs, steel, glass
  {
    const XA = -112.17, XB = -95.33, ZN = -577.6, ZS = -566.26, NT = 10, dx = (XB - XA) / NT;
    for (let i = 0; i < NT; i++) {   // ten maple tiers, each with a concrete nosing; a half-step strip up the middle
      const xb = XB - dx * i, xa = xb - dx, top = 4.3 * (i + 1) / NT, bot = top - 0.43;
      ik.box(BLOND, xa, bot, ZN, xb, top, ZS, { color: '#e2c99d', skip: 'b' });
      ik.box(CONC, xb - 0.05, top - 0.05, ZN, xb + 0.005, top + 0.004, ZS, { color: C.concL, skip: 'b' });
      ik.box(CONC, xa + dx / 2, bot, -572.6, xb + 0.01, top - 0.215, -571.2, { color: C.concL, skip: 'b' });
    }
    ik.ramps.push({ x0: XA, z0: ZN, x1: XB, z1: ZS, axis: 'x', neg: true, y0: 0, y1: 4.3 });
    // cubes and cushions on the tiers (as photographed)
    let q = 0;
    for (let i = 0; i < NT - 1; i++) for (const z of [-576.4, -574.2, -569.8, -567.6]) {
      if ((i * 5 + q++) % 3 === 0) continue;
      const xb = XB - dx * i, top = 4.3 * (i + 1) / NT, xc = xb - dx * 0.62;
      if ((i + q) % 4 === 0) ik.box(BLOND, xc - 0.28, top, z - 0.45, xc + 0.28, top + 0.42, z + 0.45, { color: '#d9bd8c', skip: 'b' });
      else ik.box('fabric', xc - 0.21, top, z - 0.45, xc + 0.21, top + 0.04, z + 0.45, { color: '#5d6168', skip: 'b' });
    }
    // STAIRA (south) and STAIRB (north): wide concrete stairs beside the tiers, maple handrails
    flight(-113.62, -566.26, -94.97, -564.6, 0, 4.3, true, { tread: CONC, treadColor: C.concL, solidRiser: true, stringers: false });
    flight(-112.19, -579.3, -95.33, -577.6, 0, 4.3, true, { tread: CONC, treadColor: C.concL, solidRiser: true, stringers: false });
    flightRail(-94.97, -113.62, -564.68, 0, 4.3, { pickets: false });
    flightRail(-95.33, -112.19, -579.2, 0, 4.3, { pickets: false });
    flightRail(-95.33, -112.17, -577.55, 0, 4.3);
    flightRail(-95.33, -112.17, -566.31, 0, 4.3);
    // the wall south of STAIRA with big black-and-white portraits
    wallS('plaster', -113.62, -564.45, -94.97, -564.45, -0.6, 4.3, { thick: 0.2, color: C.wall });
    for (let k = 0; k < 4; k++) { const x = -102.4 + k * 1.95, yb = tierY(x + 0.85) + 0.35; panel(SIGN, A.faces[k % 4], x, Math.min(yb + 1.0, 3.2), -564.56, 1.7, 2.0, PI); }
    for (const [k, z] of [[2, -576.0], [1, -573.0], [3, -570.0]]) panel(SIGN, A.faces[k], -87.9, 2.3, z, 1.9, 2.4, -PI / 2);   // under the 2035 edge, facing the lobby
    // tall north curtain wall, black columns on the grid, X-bracing in the balcony plane
    curtain(-112.2, -579.45, -95.33, -579.45, -0.6, 7.8, { trans: [4.0], base: (x) => tierY(x) - 0.12 });
    for (const x of [-106.1, -97.0]) column(x, -579.2, tierY(x + 0.3) - 0.1, 7.8, 0.32);
    for (const x of [-115.2, -106.1, -97.0]) column(x, -564.75, 0, 12.4, 0.34);
    for (const [xa, xb] of [[-115.2, -106.1], [-106.1, -97.0]]) for (const [ya, yb] of [[4.3, 8.4]]) { brace(xa, ya, xb, yb, -564.75); brace(xa, yb, xb, ya, -564.75); }
    brace(-106.1, 0.4, -97.0, 4.3, -564.75);
    // ceiling over the stair and its flanks (white baffles at the second floor's ceiling height)
    cifCeil(rect(-113.62, -579.42, -95.0, -564.45), 4.3, 3.5);
    // a few portraits high on the 2035 wall across the void
    for (const [k, z] of [[1, -575.2], [3, -571.6], [0, -568.0]]) panel(SIGN, A.faces[k], -88.5, 6.0, z, 1.8, 2.2, -PI / 2);
    // floor-two landing furniture: round tables by the orange room, as photographed
    for (const [x, z] of [[-114.6, -575.6], [-114.6, -568.4]]) { ik.roundTable(x, z, 0.45, { y: 4.3, top: 'wood', topColor: C.maple, leg: 'metal', legColor: '#1d1e20' }); for (let i = 0; i < 3; i++) { const a = 0.6 + i * 2.1, ddx = Math.sin(a) * 0.72, ddz = Math.cos(a) * 0.72; ik.chair(x + ddx, z + ddz, Math.atan2(-ddx, -ddz), { y: 4.3, color: C.mapleD, mat: MAPLE, leg: 'metal', legColor: '#1d1e20' }); } }
    panel(SIGN, A.wayfind, -95.5, 2.75, -568.4, 1.6, 0.4, -PI / 2);
    ik.spot('cif-atrium', -103.8, -572.0, 'Learning stair', (game) => game.hud.toast('CIF learning stair', 'The maple tiers between floors one and two: half lecture hall, half lounge. Grab a cushion, open the laptop, pretend to study.', 4600), { y: tierY(-103.8), r: 2.2 });
  }

  // ------------------------------------------------------------------ the auditorium 0027/1025 (about 500 seats)
  {
    const XW = -124.77, XR = -119.9, XF = -98.05, XE = -87.92, ZN = -581.45, ZS = -564.75, NR = 23, rd = (XF - XR) / NR, YF = -4.4;
    const rake = (x) => x <= XR ? 0 : x >= XF ? YF : YF * (x - XR) / (XF - XR);
    const ceilY = (x) => x <= -112.2 ? 3.6 : x >= -95.33 ? -0.6 : 3.6 + (x + 112.2) / 16.87 * -4.2;
    // back cross aisle (level with the first floor), the raked floor, the flat front
    ik.floor(CONC, XW, ZN, XR, ZS, 0, { color: '#99958d', ceilBelow: false });
    for (let i = 0; i < NR; i++) {
      const xa = XR + rd * i, xb = xa + rd, yy = rake(xa + rd / 2), yp = i ? rake(xa - rd / 2) : 0;
      ik.quad(CONC, [xa, yy, ZN], [xa, yy, ZS], [xb, yy, ZS], [xb, yy, ZN], '#99958d');
      ik.quad(CONC, [xa, yp, ZN], [xa, yp, ZS], [xa, yy, ZS], [xa, yy, ZN], '#7b7a76');
    }
    ik.ramps.push({ x0: XR, z0: ZN, x1: XF, z1: ZS, axis: 'x', neg: true, y0: YF, y1: 0 });
    ik.floor(CONC, XF, ZN, XE, ZS, YF, { color: '#99958d', ceilBelow: false });
    // seats: dark grey upholstered, three banks with two aisles and wall aisles
    const banks = [[-580.55, -576.95], [-575.85, -570.45], [-569.35, -565.65]];
    for (let i = 0; i < NR; i++) {
      const xa = XR + rd * i, yy = rake(xa + rd / 2), xs = xa + rd - 0.5;
      for (const [za, zb] of banks) {
        const n = Math.floor((zb - za) / 0.56), w = (zb - za) / n;
        for (let s = 0; s < n; s++) {
          const z0 = za + s * w;
          ik.box('fabric', xs - 0.22, yy + 0.4, z0 + 0.03, xs + 0.24, yy + 0.5, z0 + w - 0.03, { color: C.seat });
          ik.box('fabric', xs - 0.3, yy + 0.42, z0 + 0.03, xs - 0.2, yy + 1.0, z0 + w - 0.03, { color: C.seat, skip: 'b' });
          ik.box('plastic', xs - 0.28, yy, z0 - 0.025, xs + 0.2, yy + 0.66, z0 + 0.025, { color: C.seatD, skip: 'b' });
        }
        ik.box('plastic', xs - 0.28, yy, zb - 0.025, xs + 0.2, yy + 0.66, zb + 0.025, { color: C.seatD, skip: 'b' });
        ik.solid(rect(xs - 0.32, za, xs + 0.26, zb), yy - 0.3, yy + 0.95);
      }
      // aisle handrails on the wall aisles (as in the KB photo)
    }
    flightRail(XR, XF, -565.25, 0, YF, { pickets: false });
    // the flat front: four rows of long tables with chairs, the lectern, two screens side by side
    for (let r = 0; r < 4; r++) {
      const x = XF + 1.1 + r * 1.55;
      for (const [za, zb] of banks) {
        ik.box('plastic', x - 0.3, YF + 0.72, za, x + 0.3, YF + 0.76, zb, { color: '#2a2c30' });
        ik.box('plastic', x + 0.26, YF, za, x + 0.3, YF + 0.72, zb, { color: '#2a2c30', skip: 'b' });
        ik.solid(rect(x - 0.3, za, x + 0.3, zb), YF, YF + 0.76);
        for (let z = za + 0.35; z < zb - 0.2; z += 0.62) ik.chair(x - 0.62, z, PI / 2, { y: YF, color: C.seat, mat: 'fabric', leg: 'metal', legColor: '#1d1e20' });
      }
    }
    ik.box(MAPLE, -90.4, YF, -567.7, -89.7, YF + 1.08, -566.9, { color: C.mapleD, skip: 'b' }); ik.solidBox(-90.4, -567.7, -89.7, -566.9, YF, YF + 1.1);
    ik.box('plastic', -89.6, YF, -569.6, -88.9, YF + 0.95, -568.0, { color: '#1b1c1f', skip: 'b' }); ik.solidBox(-89.6, -569.6, -88.9, -568.0, YF, YF + 1);
    for (const [z, s] of [[-575.4, A.slide], [-570.9, A.slide2]]) { ik.box('matte', -87.95, YF + 1.15, z - 2.15, -87.9, YF + 3.75, z + 2.15, { color: '#111214' }); panel(GLOW, s, -87.97, YF + 2.45, z, 4.1, 2.3, -PI / 2, glowK(1.5)); }
    for (const z of [-578.8, -567.4]) panel(GLOW, s2(z), -88.0, YF + 1.4, z, 1.6, 0.9, -PI / 2, glowK(0.4));
    function s2(z) { return z < -573 ? A.wb[2] : A.wb[0]; }
    // hanging monitors for the back rows
    for (const [z, s] of [[-577.6, A.slide], [-568.6, A.slide2]]) { const x = -112.9; ik.box('plastic', x - 0.05, 2.2, z - 1.0, x + 0.05, 3.32, z + 1.0, { color: '#111' }); panel(GLOW, s, x - 0.06, 2.76, z, 1.88, 1.06, -PI / 2, glowK(1.45)); for (const dz of [-0.6, 0.6]) ik.tube('metal', [x, 3.32, z + dz], [x, 3.6, z + dz], 0.02, 6); }
    // enclosure: maple side walls with vertical slats, black ceiling and beams
    for (const [z, sg] of [[ZN, 1], [ZS, -1]]) {
      for (let x = XW + 0.1; x < XE - 0.1; x += 2.0) {
        const xb = Math.min(x + 2.0, XE), fy = Math.min(rake(x), rake(xb)), cy = Math.max(ceilY(x), ceilY(xb));
        if (sg < 0 && (xb <= XR + 0.01 || (x < -88.2 && xb > -90.6))) continue;
        ik.box(BLOND, x, fy - 0.05, z - 0.04, xb, cy + 0.05, z + 0.04, { color: '#d6aa6a', skip: sg > 0 ? 's' : 'n' });
        for (let xs = x + 1.0; xs < xb - 0.1; xs += 1.0) ik.box(BLOND, xs, fy, z + sg * 0.04, xs + 0.012, cy, z + sg * 0.045, { color: '#a57a40', skip: 'tb' + (sg > 0 ? 's' : 'n') });
      }
      ik.solid(rect(XW, z - 0.1, XE, z + 0.1).map(([a, b]) => [a, b]), YF - 0.3, 3.7);
    }
    wallS('plaster', XR, ZS + 0.06, XE, ZS + 0.06, YF, 0, { thick: 0.06, color: C.wall, openings: [{ at: -90.35 - XR, w: 1.9, y0: YF, y1: YF + 2.3 }] });
    wallS('plaster', XE, ZN, XE, ZS, YF, -0.6, { thick: 0.08, color: '#e8e7e2' });
    wallS('plaster', XW, ZN, XW, ZS, 0, 3.6, { thick: 0.2, color: '#d8d6d0' });
    // ceiling: flat at the back, sloping under the tiers, low over the front
    const CY = (x) => ceilY(x);
    polyFill('matte', rect(XW, ZN, -112.2, ZS), 3.6, C.plenum, true); ik.ceilZone(rect(XW, ZN, -112.2, ZS), 3.6);
    ik.quad('matte', [-112.2, 3.6, ZN], [-95.33, -0.6, ZN], [-95.33, -0.6, ZS], [-112.2, 3.6, ZS], C.plenum);
    for (let x = -112.2; x < -95.33; x += 1.4) ik.ceilZone(rect(x, ZN, x + 1.4, ZS), CY(x + 1.4));
    polyFill('matte', rect(-95.33, ZN, XE, ZS), -0.6, C.plenum, true); ik.ceilZone(rect(-95.33, ZN, XE, ZS), -0.6);
    for (let x = XW + 2.2; x < XE - 0.5; x += 2.3) { const y = CY(x); ik.box(BLK, x - 0.12, y - 0.42, ZN, x + 0.12, y + 0.02, ZS, { color: C.beam, skip: 't' }); for (let z = ZN + 1.2; z < ZS - 0.8; z += 1.8) lamp(x + 1.15, CY(x + 1.15) - 0.02, z, 0.22, 0.22, 5.5); }
    ik.spot('cif-auditorium', -91.2, -570.8, 'Auditorium 1025', (game) => game.hud.toast('CIF 1025 auditorium', 'Five hundred seats, two screens, one lecturer. The back rows are on the first floor; the front is a whole storey down.', 4600), { y: YF, r: 2.0 });
  }

  // ------------------------------------------------------------------ the open "scissor" stairs STAIR1 and STAIR2, basement to fourth floor
  for (const [id, [x0, z0, x1, z1]] of Object.entries(SR)) {
    const zm = (z0 + z1) / 2, bands = [[zm + 0.05, z1], [z0, zm - 0.05]];   // band 0 south, band 1 north
    for (let j = 0; j < FL.length; j++) {
      const f = FL[j], y = FY[f];
      const dep = j < FL.length - 1 ? bands[j % 2] : null, arr = j > 0 ? bands[(j - 1) % 2] : null;
      const floorBand = dep || bands[j % 2];
      if (!(arr && floorBand === arr)) {
        polyFill(CONC, rect(x0, floorBand[0], x1, floorBand[1]), y, C.conc); ik.floorZone(rect(x0 - 0.1, floorBand[0], x1 + 0.1, floorBand[1]), y);
        if (j > 0) { polyFill('matte', rect(x0, floorBand[0], x1, floorBand[1]), y - 0.4, C.plenum, true); ik.ceilZone(rect(x0, floorBand[0], x1, floorBand[1]), y - 0.4); }
      }
      if (dep) {
        const y1 = FY[FL[j + 1]];
        flight(x0, dep[0] + 0.03, x1, dep[1] - 0.03, y, y1, true, { treadColor: '#4a4c50' });
        for (const z of [dep[0] + 0.06, dep[1] - 0.06]) flightRail(x1, x0, z, y, y1);
      }
      if (arr) {   // the hole the flight from below comes up through: guard on three sides, open at its top (west) end
        const zo = arr === bands[0] ? z1 : z0, zi = arr === bands[0] ? arr[0] : arr[1];
        if (!(f === '01' && zo === z0 && id === 'STAIR1')) rail(x0 + 0.05, zo, x1, zo, y);
        rail(x1, arr[0], x1, arr[1], y);
        beam(BLK, x0, zo, x1, zo, y - 0.4, y + 0.02, 0.12, C.steel);
        beam(BLK, x1, arr[0], x1, arr[1], y - 0.4, y + 0.02, 0.12, C.steel);
        void zi;
      }
      ik.box(BLK, x1 - 0.1, y - 0.4, zm - 0.06, x1 + 0.02, y + 0.02, zm + 0.06, { color: C.steel });
    }
  }

  // ------------------------------------------------------------------ 2035: the in-the-round lecture room
  {
    const y = 4.3, X0 = -88.5, X1 = -66.75, Z0 = -581.95, Z1 = -565.6, cx = -77.6, cz = -573.6;
    const R = rect(X0, Z0, X1, Z1);
    polyFill(CONC, R, y, '#6c6964'); ik.floorZone(R, y);
    cifCeil(R, y, 3.75);
    curtain(X0, -582.05, X1, -582.05, y, y + 3.75, { step: 2.2, trans: [] });
    plainWall(X1, Z0, X1, -564.7, y, y + 4.1);
    // rings of upholstered seats round the maple lectern, aisles to the doors and the screen
    const aisles = [PI / 2 + 0.15, PI / 2 - 0.62, -PI / 2, 0.85 + PI];
    const inAisle = (a) => aisles.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.11);
    for (const [r, k] of [[3.4, 0], [4.7, 1], [6.0, 2], [7.3, 3]]) {
      const n = Math.round(2 * PI * r / 0.6), segs = [];
      let cur = null;
      for (let i = 0; i < n; i++) {
        const a = i / n * 2 * PI; if (inAisle(a)) { cur = null; continue; }
        const px = cx + r * Math.cos(a), pz = cz + r * Math.sin(a);
        if (px < X0 + 0.5 || px > X1 - 0.5 || pz < Z0 + 0.5 || pz > Z1 - 0.9) { cur = null; continue; }
        const ry = ryU(-Math.sin(a), Math.cos(a));
        obox('fabric', px, pz, 0.5, 0.46, y + 0.4, y + 0.5, ry, '#3a3e6a');
        obox('fabric', px + Math.cos(a) * 0.25, pz + Math.sin(a) * 0.25, 0.5, 0.09, y + 0.42, y + 1.0, ry, '#3a3e6a', 'b');
        obox(MAPLE, px + Math.cos(a - 0.05) * 0.05 - Math.sin(a) * 0.3, pz + Math.sin(a) * 0.05 + Math.cos(a) * 0.3, 0.05, 0.5, y, y + 0.66, ry, (i % 7 === 0) ? '#b8432a' : C.mapleD, 'b');
        if (!cur) { cur = []; segs.push(cur); } cur.push([px, pz]);
      }
      for (const s of segs) for (let i = 0; i + 1 < s.length; i += 2) {
        const [ax, az] = s[i], [bx, bz] = s[Math.min(i + 2, s.length - 1)], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * 0.32, nz = (bx - ax) / L * 0.32;
        ik.solid([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], y, y + 0.95);
      }
      void k;
    }
    ik.box(MAPLE, cx - 0.45, y, cz - 0.35, cx + 0.45, y + 1.1, cz + 0.35, { color: C.maple, skip: 'b' }); ik.solidBox(cx - 0.45, cz - 0.35, cx + 0.45, cz + 0.35, y, y + 1.1);
    ik.box('plastic', cx - 0.3, y + 1.1, cz - 0.2, cx + 0.3, y + 1.14, cz + 0.2, { color: '#1b1c1f' });
    // the monitor cluster over the middle, the screen on the west wall
    const MY = y + 2.95;
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + PI / 4, mx = cx + Math.cos(a) * 0.7, mz = cz + Math.sin(a) * 0.7, ry = ryU(-Math.sin(a), Math.cos(a));
      obox('plastic', mx, mz, 1.3, 0.08, MY - 0.38, MY + 0.38, ry, '#111');
      panel(GLOW, k % 2 ? A.slide2 : A.slide, mx + Math.cos(a) * 0.045, MY, mz + Math.sin(a) * 0.045, 1.22, 0.69, Math.atan2(Math.cos(a), Math.sin(a)), glowK(1.1));
    }
    ik.box(BLK, cx - 0.5, MY + 0.38, cz - 0.5, cx + 0.5, MY + 0.45, cz + 0.5, { color: C.steel }); ik.tube('metal', [cx, MY + 0.45, cz], [cx, y + 3.75, cz], 0.04, 6);
    ik.box('matte', -88.45, y + 0.9, -575.6, -88.4, y + 3.3, -571.6, { color: '#111214' }); panel(GLOW, A.slide, -88.38, y + 2.1, -573.6, 3.8, 2.14, PI / 2, glowK(1.1));
    ik.spot('cif-2035', cx + 1.6, cz + 2.4, 'Classroom 2035', (game) => game.hud.toast('CIF 2035', 'The round room: rings of seats round the lectern and four screens over the middle, so nobody sits in the back. Nobody sits in the front either.', 4600), { y, r: 1.8 });
  }

  // ------------------------------------------------------------------ 1035: glass on two sides, the navy front wall
  {
    const y = 0, R = rect(-87.6, -577.45, -74.4, -568.55);
    polyFill(CONC, R, y, '#7a6f62'); ik.floorZone(R, y); cifCeil(R, y, 3.5);
    plainWall(-74.3, -577.55, -74.3, -568.45, y, 3.86);
    ik.box('paint', -87.66, y, -577.45, -87.6, y + 3.5, -568.55, { color: C.navy });
    ik.box('matte', -87.6, y + 1.0, -575.6, -87.56, y + 3.2, -571.0, { color: '#111214' }); panel(GLOW, A.navyScreen, -87.55, y + 2.1, -573.3, 3.9, 2.0, PI / 2, glowK(1.0));
    panel(SIGN, A.wb[1], -87.58, y + 1.25, -569.9, 1.8, 0.85, PI / 2);
    let k = 0;
    for (const [x, z] of [[-84.6, -575.4], [-84.6, -570.6], [-80.6, -575.4], [-80.6, -570.6], [-76.6, -575.4], [-76.6, -570.6]]) {
      ik.table(x, z, 1.6, 1.4, { y, ...WHITE_TOP });
      for (const [ddx, ddz] of [[-0.4, -0.95], [0.4, -0.95], [-0.4, 0.95], [0.4, 0.95], [-1.05, 0], [1.05, 0]]) meshChair(x + ddx, z + ddz, Math.atan2(-ddx, -ddz), y, k++);
    }
    ik.spot('cif-1035', -82.6, -573.0, 'Classroom 1035', (game) => game.hud.toast('CIF 1035', 'Group tables, a navy front wall, glass on both sides: the whole atrium can watch you get the wrong answer.', 4600), { y, r: 1.8 });
  }

  // ------------------------------------------------------------------ 2025: the orange-glass classroom at the top of the stair
  {
    const y = 4.3, R = rect(-122.7, -577.3, -116.9, -566.9);
    polyFill(CONC, R, y, '#76726b'); ik.floorZone(R, y); cifCeil(R, y, 3.3, { noBeams: true });
    ik.box('matte', -119.8 - 0.8, y + 1.2, -577.2, -119.8 + 0.8, y + 2.1, -577.16, { color: '#111' }); panel(GLOW, A.slide2, -119.8, y + 1.65, -577.15, 1.5, 0.84, 0, glowK(1.05));
    let k = 0;
    for (const [x, z, w] of [[-121.3, -573.0, 3.2], [-118.3, -573.0, 3.2], [-121.3, -569.0, 2.4], [-118.3, -569.0, 2.4]]) {
      ik.table(x, z, 0.75, w, { y, ...WHITE_TOP });
      for (let zz = z - w / 2 + 0.4; zz < z + w / 2 - 0.2; zz += 0.8) for (const sd of [-1, 1]) meshChair(x + sd * 0.62, zz, sd > 0 ? -PI / 2 : PI / 2, y, k++);
    }
    ik.spot('cif-orange-room', -119.8, -571.0, 'Classroom 2025', (game) => game.hud.toast('CIF 2025', 'The orange box at the top of the learning stair. From inside, the whole campus looks like a sunset.', 4600), { y, r: 1.6 });
  }

  // ------------------------------------------------------------------ the glass-fronted classrooms on the south side (x018, x036/x038)
  for (const f of FL) for (const [id, R] of Object.entries(ROOMS[f])) {
    const y = FY[f], ch = f === '00' ? 2.9 : 3.5, [bx0, bz0, bx1, bz1] = bbox(R);
    polyFill(CONC, R, y, f === '00' ? '#676561' : '#716e69'); cifCeil(R, y, ch, { noBeams: true });
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (WALLS[f].some(w => w.other === id && segD(mx, mz, [w.x0, w.z0], [w.x1, w.z1]) < 0.35)) continue;   // the corridor side is built already
      if (mz > -550.6 && Math.abs(a[1] - b[1]) < 0.3 && f !== '00') {   // tall windows between brick piers on the south face
        wallS('plaster', a[0], mz + 0.1, b[0], mz + 0.1, y, y + ch + 0.36, { thick: 0.08, color: C.wall, openings: (() => { const o = []; for (let x = Math.min(a[0], b[0]) + 0.9; x < Math.max(a[0], b[0]) - 1.6; x += 3.05) o.push({ at: x - Math.min(a[0], b[0]) - (a[0] > b[0] ? 0 : 0), w: 1.25, y0: y + 0.25, y1: y + ch - 0.1 }); return a[0] < b[0] ? o : o.map(p => ({ ...p, at: L - p.at - p.w })); })() });
        for (let x = Math.min(a[0], b[0]) + 0.9; x < Math.max(a[0], b[0]) - 1.6; x += 3.05) { ik.quad('window', [x, y + 0.25, mz + 0.14], [x + 1.25, y + 0.25, mz + 0.14], [x + 1.25, y + ch - 0.1, mz + 0.14], [x, y + ch - 0.1, mz + 0.14]); obox(BLK, x + 0.625, mz + 0.06, 1.25, 0.05, y + 0.22, y + 0.27, 0, C.frame); }
        continue;
      }
      plainWall(a[0], a[1], b[0], b[1], y, y + ch + 0.36);
    }
    // the front (west) wall: screen over a whiteboard; rows of long white tables facing it
    const fx = bx0 + 0.08, zc = (bz0 + bz1) / 2 + 0.3;
    ik.box('matte', fx, y + 1.3, zc - 1.9, fx + 0.04, y + 3.3, zc + 1.9, { color: '#111214' }); panel(GLOW, f === '02' ? A.slide2 : A.slide, fx + 0.05, y + 2.3, zc, 3.5, 1.97, PI / 2, glowK(1.0));
    panel(SIGN, A.wb[(+f + id.length) % 4], fx + 0.03, y + 1.0, zc + 2.9, 1.8, 0.85, PI / 2);
    let k = 0;
    for (let x = bx0 + 3.0; x < bx1 - 1.0; x += 1.75) for (const [za, zb] of [[bz0 + 1.1, zc - 0.5], [zc + 0.5, bz1 - 0.9]]) {
      if (zb - za < 1.2) continue;
      for (let z = za; z + 1.5 <= zb + 0.01; z += 1.6) {
        if (!pip(x, z + 0.75, R)) continue;
        ik.table(x, z + 0.75, 0.6, 1.5, { y, ...WHITE_TOP });
        for (const dz of [0.4, 1.1]) meshChair(x + 0.55, z + dz, -PI / 2, y, k++);
      }
    }
    ik.box(BLK, fx + 1.0, y, zc - 3.0, fx + 1.8, y + 1.0, zc - 2.2, { color: '#1b1c1f', skip: 'b' }); ik.solidBox(fx + 1.0, zc - 3.0, fx + 1.8, zc - 2.2, y, y + 1);
  }

  // ------------------------------------------------------------------ lounges and study spots
  {
    const LOUNGES = { '01': ['1039'], '02': ['2000A', '2000C', '2000E'], '03': ['3000A', '3000D', '3000E'], '04': ['4000A', '4000C', '4000D', '4000E'] };
    let k = 0;
    for (const [f, ids] of Object.entries(LOUNGES)) for (const id of ids) {
      const R = OPEN[f][id]; if (!R) continue;
      const y = FY[f], [x0, z0, x1, z1] = bbox(R); let n = 0;
      for (let x = x0 + 1.3; x < x1 - 1.0 && n < 6; x += 2.6) for (let z = z0 + 1.3; z < z1 - 1.0 && n < 6; z += 2.6) {
        if (!pip(x, z, R) || !clearAt(f, x, z, 1.15)) continue;
        if ((k + n) % 3 === 2) { ik.sofa(x, z, 1.7, (k % 2) ? 0 : PI, { y, color: ['#3e4a5c', '#5a6470', '#7c5a3c'][k % 3] }); }
        else {
          ik.table(x, z, 1.2, 0.75, { y, top: 'wood', topColor: C.maple, leg: 'metal', legColor: '#1d1e20' });
          for (const [ddx, ddz] of [[-0.32, -0.62], [0.32, 0.62], [0.32, -0.62]]) ik.chair(x + ddx, z + ddz, Math.atan2(-ddx, -ddz), { y, color: C.mapleD, mat: MAPLE, leg: 'metal', legColor: '#1d1e20' });
        }
        n++; k++;
      }
      if (clearAt(f, x1 - 0.6, z0 + 0.6, 0.5)) ik.plant(x1 - 0.6, z0 + 0.6, { y, s: 1.1 });
    }
    ik.spot('cif-lounge', -66.4, -572.4, 'Lounge 1039', (game) => game.hud.toast('CIF 1039', 'The corner lounge under the east cantilever: tables, outlets, Bardeen Quad through the glass.', 4600), { y: 0, r: 1.8 });
    ik.spot('cif-west-lobby', -122.0, -561.2, 'West lobby', (game) => game.hud.toast('Campus Instructional Facility', 'Wright Street entrance. Auditorium 1025 straight through the doors on your left; the learning stair is down the corridor.', 4600), { y: 0, r: 1.6 });
    // movable whiteboards in the corridors (people use them everywhere)
    for (const [f, x, z, ry] of [['01', -84.5, -559.0, 0], ['03', -110.0, -560.4, 0], ['04', -72.0, -560.0, 0]]) if (clearAt(f, x, z, 1.0)) {
      const y = FY[f], c = Math.cos(ry), s = Math.sin(ry);
      panel(SIGN, A.wb[(+f) % 4], x + s * 0.03, y + 1.45, z + c * 0.03, 1.8, 0.85, ry); panel(SIGN, A.wb[(+f + 1) % 4], x - s * 0.03, y + 1.45, z - c * 0.03, 1.8, 0.85, ry + PI);
      for (const sd of [-1, 1]) ik.box('metal', x + sd * 0.94 - 0.02, y, z - 0.02, x + sd * 0.94 + 0.02, y + 1.95, z + 0.02, { color: '#9ea3a8' });
      ik.solidBox(x - 0.95, z - 0.1, x + 0.95, z + 0.1, y, y + 1.9);
    }
  }

  // ------------------------------------------------------------------ point lights (the first eight are used)
  ik.light(-104.0, 6.2, -572.0, { color: '#fff3e2', k: 6, dist: 18 });
  ik.light(-91.5, 5.0, -572.0, { color: '#f3f6ff', k: 5, dist: 15 });
  ik.light(-95.0, -1.2, -573.0, { color: '#fff4e6', k: 9, dist: 20 });
  ik.light(-77.6, 7.4, -573.6, { k: 5, dist: 14 });
  ik.light(-92.0, 2.9, -560.0, { k: 4, dist: 14 });
  ik.light(-112.0, 2.4, -573.0, { color: '#fff1dc', k: 8, dist: 18 });
  ik.light(-66.0, 2.9, -572.0, { color: '#fff1dc', k: 4, dist: 12 });
  ik.light(-92.0, 11.3, -561.0, { k: 4, dist: 14 });
  ik.light(-92.0, 15.2, -561.0, { k: 4, dist: 14 });
  ik.light(-90.0, -2.0, -560.0, { k: 3, dist: 12 });

  // ------------------------------------------------------------------ people
  ik.npc(-91.0, -570.8, { pose: 'stand', ry: -PI / 2, y: -4.4, name: 'Professor', say: ['Breadth-first search: everybody at distance one before anybody at distance two. Like boarding a plane, but fair.', 'There will be a quiz on PrairieLearn tonight. Yes, tonight.'] });
  ik.npc(-104.1 + 0.25, -573.0, { pose: 'sit', ry: PI / 2, y: -4.4 * ((-104.1 + 0.95 / 2 + 119.9) / 21.85) });
  ik.npc(-111.7 + 0.25, -567.0, { pose: 'sit', ry: PI / 2, y: -4.4 * ((-111.7 + 0.95 / 2 + 119.9) / 21.85) });
  ik.npc(-96.0, -578.5, { pose: 'sit', ry: PI / 2, y: -4.4 });
  ik.npc(-100.6, -575.2, { pose: 'sit', ry: PI / 2, y: tierY(-100.6) + 0.0, name: 'Priya', say: ['The learning stair is the best seat on campus. The outlets are the worst.', 'ECE 120 midterm Thursday. I live here now.'] });
  ik.npc(-107.2, -569.1, { pose: 'read', ry: PI / 2, y: tierY(-107.2) });
  ik.npc(-82.0, -561.0, { pose: 'walk', path: [[-82.0, -561.0], [-60.5, -560.8], [-60.5, -560.0], [-82.0, -560.2]], speed: 1.15 });
  ik.npc(-110.0, -559.5, { pose: 'walk', path: [[-110.0, -559.5], [-80.0, -559.5], [-80.0, -558.9], [-110.0, -558.9]], speed: 1.05, y: 4.3 });
  ik.npc(-77.6 + 1.0, -573.6 + 0.6, { pose: 'stand', ry: 2.2, y: 4.3, name: 'TA', say: ['Section is in the round room today. Sit anywhere: there is no back row.', 'Turn to your neighbour and explain recursion. Then have them explain it back.'] });
  ik.npc(-77.6 + 4.7 * Math.cos(1.2), -573.6 + 4.7 * Math.sin(1.2), { pose: 'sit', ry: Math.atan2(-Math.cos(1.2), -Math.sin(1.2)), y: 4.3 });
  ik.npc(-66.4, -574.8, { pose: 'read', ry: 0, y: 0, name: 'Marcus', say: ['Grainger is full, Siebel is full, so: CIF.', 'This lounge gets the morning sun. Also the morning freshmen.'] });
  ik.npc(-80.2, -570.0, { pose: 'sit', ry: PI, y: 0 });
  ik.npc(-121.3 + 0.62, -572.2, { pose: 'sit', ry: -PI / 2, y: 4.3 });
  ik.npc(-121.6, -562.0, { pose: 'walk', path: [[-121.6, -562.0], [-108.0, -561.0], [-108.0, -560.2], [-121.6, -560.8]], speed: 1.0 });

  // ------------------------------------------------------------------ the doors: exits at the real doors, where you appear
  for (const [k, x, z, nx, nz] of ENTR) ik.exit(x + nx * 0.05, z + nz * 0.05, { r: 1.6, door: k });
  const toL = (x, z) => [-(z - OZ), x - OX];
  const local = [];
  local[0] = [...toL(-123.2, -561.2), 0];
  for (const [k, x, z, nx, nz] of ENTR) if (!local[k]) { const p = toL(x - nx * 1.3, z - nz * 1.3); local[k] = [p[0], p[1], Math.atan2(-nx, -nz) - PI / 2]; }
  meta.doors.forEach((d, k) => { if (local[k]) d.local = local[k]; });
  if (I && I.doors) for (const d of I.doors) if (d.key === meta.id && local[d.door]) d.local = local[d.door];

  // ------------------------------------------------------------------ into the kit's local frame (door 0 faces west: a quarter turn)
  {
    const P2 = ([x, z]) => [-(z - OZ), x - OX];
    for (const B of ik.buckets.values()) {
      const p = B.p, nn = B.n;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2]; p[i] = -(z - OZ); p[i + 2] = x - OX; const a = nn[i], c = nn[i + 2]; nn[i] = -c; nn[i + 2] = a; }
    }
    const b = new THREE.Box3(), v = new THREE.Vector3();
    for (const B of ik.buckets.values()) for (let i = 0; i < B.p.length; i += 3) b.expandByPoint(v.set(B.p[i], B.p[i + 1], B.p[i + 2]));
    ik.bounds = b;
    for (const s2 of ik.solids) s2.ring = s2.ring.map(P2);
    for (const f of ik.floors) f.ring = f.ring.map(P2);
    for (const c of ik.ceilings) c.ring = c.ring.map(P2);
    ik.ramps = ik.ramps.map(r => r.axis === 'x'
      ? { x0: -(r.z1 - OZ), x1: -(r.z0 - OZ), z0: r.x0 - OX, z1: r.x1 - OX, axis: 'z', neg: r.neg, y0: r.y0, y1: r.y1 }
      : { x0: -(r.z1 - OZ), x1: -(r.z0 - OZ), z0: r.x0 - OX, z1: r.x1 - OX, axis: 'x', neg: !r.neg, y0: r.y0, y1: r.y1 });
    for (const L of ik.lights) [L.x, L.z] = P2([L.x, L.z]);
    for (const s2 of ik.spots) [s2.x, s2.z] = P2([s2.x, s2.z]);
    for (const e of ik.exits) [e.x, e.z] = P2([e.x, e.z]);
    for (const n of ik.npcs) { [n.x, n.z] = P2([n.x, n.z]); n.ry -= PI / 2; if (n.path) n.path = n.path.map(P2); }
  }
}
