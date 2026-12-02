"""Building archetypes and per-building style overrides for UIUC.

Colours are sRGB hex. Window spec: [window width m, bay spacing m, type]
  type 0 punched, 1 arched punched, 2 ribbon band, 3 curtain wall, 4 house sash, 5 blank, 6 storefront + punched
"""

ARCHETYPES = {
    # Georgian revival red brick with limestone trim: the Main Quad look.
    "campus_brick": dict(wall=["#88483a", "#8f4f3e", "#9a5843", "#80443a"], trim="#d8cdb4", roofc="#4b5257",
                         glass="#2c3940", floor=4.2, win=[1.5, 3.4, 0], base=1.2, roof="flat", pitch=0.55),
    "campus_brick_arched": dict(wall=["#88483a", "#925240"], trim="#d8cdb4", roofc="#8a4a30",
                                glass="#2c3940", floor=4.4, win=[1.6, 3.6, 1], base=1.4, roof="hipring", pitch=0.6),
    "tan_brick": dict(wall=["#b88a62", "#a9805c", "#c09670"], trim="#d8cdb4", roofc="#55595c",
                      glass="#2c3940", floor=3.9, win=[1.4, 3.2, 0], base=0.9, roof="flat"),
    "limestone": dict(wall=["#d3c7ad", "#cbbf9f", "#ddd3b8"], trim="#ece4d0", roofc="#4b5257",
                      glass="#2a363c", floor=4.6, win=[1.6, 3.8, 1], base=1.5, roof="flat"),
    "modern_glass": dict(wall=["#8f979b", "#a3a9ab", "#7f878b"], trim="#c9ccca", roofc="#6b6e70",
                         glass="#33444c", floor=4.2, win=[3.0, 3.0, 3], base=0.3, roof="flat"),
    "modern_brick": dict(wall=["#8a4734", "#7f4332", "#965540"], trim="#b9b6ad", roofc="#5e6264",
                         glass="#2f4048", floor=4.3, win=[2.6, 3.4, 2], base=0.6, roof="flat"),
    "concrete": dict(wall=["#b9b4aa", "#a9a59c", "#c4c0b6"], trim="#d2cec4", roofc="#8d8a84",
                     glass="#2c3940", floor=4.0, win=[2.2, 3.0, 2], base=0.4, roof="flat"),
    "dorm_brick": dict(wall=["#9b5a40", "#a8664a", "#8c4f39"], trim="#cfc6b2", roofc="#55595c",
                       glass="#2c3940", floor=3.2, win=[1.2, 3.0, 0], base=0.6, roof="flat"),
    "house": dict(wall=["#e9e4d8", "#d8d2c2", "#c9c3b0", "#b7c0c4", "#d9c9a3", "#a9b39a", "#c4a98c", "#f1ede4",
                        "#8f9ea8", "#b98f6b"], trim="#f4f1ea", roofc="#4a4541", glass="#2d3438",
                  floor=3.0, win=[1.0, 3.4, 4], base=0.5, roof="gabled", pitch=0.75),
    "garage": dict(wall=["#d6d0c3", "#c9c3b4", "#e2ddd2", "#b9b3a6"], trim="#ece8df", roofc="#4f4a45",
                   glass="#2d3438", floor=3.0, win=[0, 6, 5], base=0.2, roof="gabled", pitch=0.5),
    "apartments": dict(wall=["#a4664c", "#b9a58c", "#c8bfae", "#8f5a46", "#9c9a92", "#d1c6b1"], trim="#ece6da",
                       roofc="#4f5254", glass="#2c363c", floor=3.1, win=[1.4, 3.2, 0], base=0.5, roof="flat"),
    "commercial": dict(wall=["#9d5b43", "#b08a6a", "#c9bda6", "#8a5442", "#a39f96", "#7d6f63"], trim="#e2dbcc",
                       roofc="#5a5a58", glass="#28343a", floor=4.0, win=[1.6, 3.4, 6], base=0.3, roof="flat"),
    "sports": dict(wall=["#b4b1aa", "#a2a19c"], trim="#d0cdc5", roofc="#9a9a96", glass="#2c3940",
                   floor=6.0, win=[0, 8, 5], base=0.5, roof="flat"),
    "industrial": dict(wall=["#9fa3a4", "#b3b2ac", "#8d9293"], trim="#c4c4c0", roofc="#7a7c7c",
                       glass="#2c3940", floor=5.0, win=[0, 6, 5], base=0.3, roof="flat"),
    "farm": dict(wall=["#9b3a2c", "#e6e1d6", "#a8452f"], trim="#f2efe8", roofc="#5a5754", glass="#2d3438",
                 floor=4.0, win=[1.0, 6, 4], base=0.5, roof="gabled", pitch=0.8),
    "church": dict(wall=["#8e4a37", "#c9bea3", "#a6644a"], trim="#e0d8c6", roofc="#4b5257", glass="#3a3550",
                   floor=6.0, win=[1.4, 4.0, 1], base=0.8, roof="gabled", pitch=1.0),
    "greenhouse": dict(wall=["#c3d0cf"], trim="#e8eeee", roofc="#c7d4d4", glass="#8fa3a6",
                       floor=4.0, win=[1.0, 1.2, 3], base=0.6, roof="gabled", pitch=0.6),
}


def pick_archetype(btype, tags, area, name):
    mat = tags.get("building:material", "")
    if btype in ("house", "detached", "semidetached_house", "terrace", "bungalow", "residential") and area < 450:
        return "house"
    if btype in ("garage", "garages", "shed", "carport", "hut", "kiosk"):
        return "garage"
    if btype in ("farm_auxiliary", "barn", "farm", "stable", "cowshed"):
        return "farm"
    if btype in ("greenhouse",):
        return "greenhouse"
    if btype in ("church", "chapel", "cathedral") or tags.get("amenity") == "place_of_worship":
        return "church"
    if btype == "dormitory":
        return "dorm_brick"
    if btype in ("stadium", "sports_hall", "sports_centre", "hangar"):
        return "sports"
    if btype in ("warehouse", "industrial", "service", "storage_tank", "transformer_tower", "parking"):
        return "industrial"
    if btype in ("retail", "commercial", "office", "hotel", "supermarket", "train_station"):
        return "commercial"
    if btype in ("apartments",) or (btype in ("house", "residential", "detached") and area >= 450):
        return "apartments"
    if btype in ("university", "school", "college", "public", "civic", "government") or tags.get("amenity") in ("university", "library", "theatre"):
        if mat == "glass":
            return "modern_glass"
        if mat == "concrete":
            return "concrete"
        return "campus_brick"
    # building=yes
    if area < 90:
        return "garage"
    if area < 350:
        return "house"
    return "commercial" if area < 2500 else "campus_brick"


# Per-building overrides, keyed by OSM name. h = height (m), arch = archetype, colours override archetype.
# Researched from general knowledge of the buildings; hand-modelled landmarks replace the most important ones.
STYLE_TABLE = {
    "Altgeld Hall": dict(arch="limestone", wall="#b99a86", trim="#cdb8a4", roofc="#5b4a44", h=19, floor=4.6, win=[1.4, 3.2, 1]),
    "Foellinger Auditorium": dict(arch="campus_brick", h=17, roof="dome"),
    "Illini Union": dict(arch="campus_brick", h=19, roof="flat"),
    "Main Library": dict(arch="campus_brick_arched", h=22, roof="hipring", roofc="#8f4a30"),
    "Grainger Engineering Library": dict(arch="campus_brick", h=18),
    "Lincoln Hall": dict(arch="campus_brick", h=19, wall="#94503a", roof="hipring", roofc="#8f4a30"),
    "Gregory Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "English Building": dict(arch="campus_brick", h=17, roof="hipring", roofc="#8f4a30"),
    "Henry Administration Building": dict(arch="campus_brick", h=19, roof="hipring", roofc="#8f4a30"),
    "Noyes Laboratory": dict(arch="campus_brick", h=20, roof="hipring", roofc="#8f4a30"),
    "Davenport Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Natural History Building": dict(arch="campus_brick_arched", h=20, wall="#9a4f3a", roof="hipring", roofc="#4b5257"),
    "Harker Hall": dict(arch="limestone", wall="#b8a68e", h=16, roof="hipring", roofc="#4b5257"),
    "Smith Memorial Hall": dict(arch="campus_brick", h=19, roof="hipring", roofc="#8f4a30"),
    "Engineering Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Siebel Center for Computer Science": dict(arch="modern_brick", h=19, wall="#8e4a36"),
    "Electrical and Computer Engineering Building": dict(arch="modern_brick", h=22, wall="#9a5a40"),
    "Beckman Institute": dict(arch="campus_brick", h=22, wall="#a9654a"),
    "Campus Instructional Facility": dict(arch="modern_glass", h=17, wall="#a7896c"),
    "Business Instructional Facility": dict(arch="modern_brick", h=15),
    "Steven S. Wymer Hall": dict(arch="modern_brick", h=16),
    "Siebel Center for Design": dict(arch="modern_glass", h=14, wall="#c8c4ba"),
    "Krannert Center for the Performing Arts": dict(arch="modern_brick", h=20, wall="#6f3b2c"),
    "State Farm Center": dict(arch="concrete", h=39, roof="dome"),
    "Activities and Recreation Center": dict(arch="modern_brick", h=16),
    "Talbot Laboratory": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Loomis Laboratory of Physics": dict(arch="campus_brick", h=21),
    "Digital Computer Laboratory": dict(arch="modern_brick", h=17),
    "Coordinated Science Laboratory": dict(arch="modern_brick", h=17),
    "Everitt Laboratory": dict(arch="campus_brick", h=19, roof="hipring", roofc="#8f4a30"),
    "Newmark Civil Engineering Laboratory": dict(arch="modern_brick", h=20),
    "Sidney Lu Mechanical Engineering Building": dict(arch="modern_brick", h=18),
    "Materials Science & Engineering Building": dict(arch="campus_brick", h=19),
    "Holonyak Micro and Nanotechnology Laboratory": dict(arch="modern_brick", h=19),
    "Institute for Genomic Biology (IGB)": dict(arch="modern_brick", h=19),
    "Chemical & Life Sciences Building A": dict(arch="modern_brick", h=22),
    "Chemical & Life Sciences Building B & C": dict(arch="modern_brick", h=22),
    "Roger Adams Laboratory": dict(arch="campus_brick", h=22),
    "Literatures, Cultures & Linguistics Building": dict(arch="modern_brick", h=19),
    "Psychology Building": dict(arch="concrete", h=24),
    "Education Building": dict(arch="campus_brick", h=17, roof="hipring", roofc="#8f4a30"),
    "Architecture Building": dict(arch="campus_brick", h=19, roof="hipring", roofc="#8f4a30"),
    "Temple Hoyne Buell Hall": dict(arch="modern_brick", h=16),
    "Music Building": dict(arch="campus_brick", h=17, roof="hipring", roofc="#8f4a30"),
    "Mumford Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Turner Hall": dict(arch="modern_brick", h=24),
    "Bevier Hall": dict(arch="campus_brick", h=19, roof="hipring", roofc="#8f4a30"),
    "Morrill Hall": dict(arch="concrete", h=26),
    "Burrill Hall": dict(arch="campus_brick", h=21),
    "Medical Sciences Building": dict(arch="modern_brick", h=20),
    "Swanlund Administration Building": dict(arch="modern_brick", h=19),
    "Armory": dict(arch="campus_brick", h=22, roof="hipring", roofc="#4b5257"),
    "Huff Hall": dict(arch="campus_brick", h=15, roof="hipring", roofc="#8f4a30"),
    "Kenney Gymnasium": dict(arch="campus_brick", h=16, roof="hipring", roofc="#8f4a30"),
    "Spurlock Museum": dict(arch="modern_brick", h=12),
    "Krannert Art Museum": dict(arch="modern_brick", h=12, wall="#c9bfae"),
    "University of Illinois Observatory": dict(arch="campus_brick", h=10),
    "Wohlers Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "David Kinley Hall": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Coble Hall": dict(arch="campus_brick", h=14, roof="hipring", roofc="#8f4a30"),
    "Levis Faculty Center": dict(arch="campus_brick", h=16, roof="hipring", roofc="#8f4a30"),
    "Harding Band Building": dict(arch="campus_brick", h=13),
    "Transportation Building": dict(arch="campus_brick", h=18, roof="hipring", roofc="#8f4a30"),
    "Ceramics Building": dict(arch="campus_brick", h=15, roof="hipring", roofc="#8f4a30"),
    "Illini Union Bookstore": dict(arch="modern_brick", h=13),
    "Japan House": dict(arch="house", h=6, wall="#d8cbb0", roofc="#3e3c3a", roof="hipped"),
}
