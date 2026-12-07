// All copy and numbers in one place — edit here.
// Source: AVIOR presentation 2026 + ACUBE Developments company profile 2026.
export const BRAND = {
  name: "Avior",
  project: "Avior",
  tagline: "Live on a star",
  developer: "ACUBE Developments",
  city: "Dubai",
  road: "Sheikh Zayed Road",
  phone: "800 2283",
  phoneHref: "tel:8002283",
  email: "sales@acube.ae",
  web: "acubedevelopments.com",
  office: "Ground Floor, Two Towers, Barsha Heights, Dubai",
};

export const FACTS = [
  ["92", "Floors"],
  ["870", "Residences"],
  ["5", "Amenity worlds"],
  ["2.24M", "Sq ft GFA"],
];

// ---------- Homes ----------
// Every home type in Avior, with the real floor plan from the sales presentation (/plans/<key>.jpg).
// `rooms` is an indicative grid for the 3D walk-through only (x, y, w, h on a 100-wide grid).
const G = {
  one: [[0, 0, 44, 48, "Living"], [44, 0, 22, 26, "Kitchen"], [44, 26, 22, 22, "Powder"], [66, 0, 34, 48, "Bedroom"],
        [0, 48, 44, 20, "Dining"], [44, 48, 22, 20, "Entry"], [66, 48, 34, 20, "Bath"], [0, 68, 100, 16, "Balcony"]],
  two: [[0, 0, 30, 40, "Master bedroom"], [0, 40, 30, 20, "Master bath"], [30, 0, 40, 44, "Living"], [30, 44, 22, 16, "Kitchen"],
        [52, 44, 18, 16, "Dining"], [70, 0, 30, 36, "Bedroom 2"], [70, 36, 30, 24, "Bath"], [0, 60, 100, 18, "Balcony"]],
  three: [[0, 0, 34, 34, "Master bedroom"], [34, 0, 32, 40, "Living"], [66, 0, 34, 26, "Dining"], [66, 26, 34, 20, "Kitchen"],
          [0, 34, 34, 16, "Master bath"], [0, 50, 26, 26, "Bedroom 2"], [26, 50, 22, 26, "Bedroom 3"], [48, 40, 18, 20, "Bath"],
          [48, 60, 18, 16, "Maid's"], [66, 46, 34, 30, "Family"], [0, 76, 100, 14, "Balcony"]],
  four: [[0, 0, 44, 38, "Grand salon"], [44, 0, 26, 22, "Dining"], [70, 0, 30, 28, "Master suite"], [70, 28, 30, 16, "Master bath"],
         [44, 22, 26, 22, "Kitchen"], [0, 38, 24, 26, "Bedroom 2"], [24, 38, 20, 26, "Bedroom 3"], [44, 44, 26, 20, "Bedroom 4"],
         [70, 44, 30, 20, "Maid's"], [0, 64, 100, 20, "Balcony"]],
  five: [[0, 0, 24, 36, "Master suite"], [0, 36, 24, 18, "Master bath"], [24, 0, 20, 24, "Dressing"], [24, 24, 20, 30, "Family"],
         [44, 0, 30, 40, "Living"], [74, 0, 26, 26, "Dining"], [74, 26, 26, 20, "Kitchen"], [44, 40, 14, 14, "Powder"],
         [58, 40, 16, 14, "Lobby"], [0, 54, 22, 32, "Bedroom 2"], [22, 54, 20, 32, "Bedroom 3"], [42, 54, 16, 32, "Bedroom 4"],
         [58, 54, 16, 32, "Bedroom 5"], [74, 46, 26, 40, "Terrace"]],
  duplex: [[0, 0, 28, 40, "Master suite"], [0, 40, 28, 20, "Master bath"], [28, 0, 30, 34, "Double-height living"], [28, 34, 18, 26, "Kitchen"],
           [46, 34, 12, 26, "Stair"], [58, 0, 42, 26, "Dining"], [58, 26, 42, 34, "Family"],
           [0, 60, 28, 26, "Bedroom 2"], [28, 60, 30, 26, "Bedroom 3"], [58, 60, 42, 26, "Terrace"]],
  villa: [[0, 0, 24, 36, "Master suite"], [0, 36, 24, 18, "Spa bath"], [24, 0, 20, 24, "Dressing"], [24, 24, 20, 30, "Library"],
          [44, 0, 30, 40, "Grand living"], [74, 0, 26, 26, "Dining"], [74, 26, 26, 20, "Kitchen"], [44, 40, 14, 14, "Powder"],
          [58, 40, 16, 14, "Lift lobby"], [0, 54, 22, 32, "Bedroom 2"], [22, 54, 20, 32, "Bedroom 3"], [42, 54, 16, 32, "Bedroom 4"],
          [58, 54, 16, 32, "Bedroom 5"], [74, 46, 26, 18, "Private pool"], [74, 64, 26, 22, "Sky terrace"]],
};

const sq = (n) => `${n.toLocaleString("en-US")} sq ft`;
const U = (key, title, type, size, floors, rooms, extra = []) =>
  ({ key, title, type, size, floors, rooms, img: `/plans/${key}.jpg`, specs: [["Total area", sq(size)], ["Floors", floors], ...extra] });

export const PLANS = {
  "1br-a": U("1br-a", "1 Bedroom", "Type 1A", 1019, "23 – 50", G.one),
  "1br-b": U("1br-b", "1 Bedroom", "Type 1B", 1099, "23 – 50", G.one, [["Variant", "up to 1,105 sq ft"]]),
  "2br-a": U("2br-a", "2 Bedroom", "Type 2A", 1544, "23 – 50", G.two),
  "2br-b": U("2br-b", "2 Bedroom", "Type 2B", 1676, "23 – 50", G.two),
  "2br-c": U("2br-c", "2 Bedroom", "Type 2C", 1819, "50 – 76", G.two),
  "2br-d": U("2br-d", "2 Bedroom + Maid's", "Type 2D", 2240, "65 – 76", G.two),
  "3br-a": U("3br-a", "3 Bedroom", "Type 3A", 2279, "51 – 63", G.three),
  "3br-b": U("3br-b", "3 Bedroom", "Type 3B", 2580, "51 – 63", G.three),
  "4br": U("4br", "4 Bedroom", "Type 4A", 2630, "65 – 76", G.four),
  "5br-a": U("5br-a", "5 Bedroom", "Type 5A", 4076, "77 – 79", G.five),
  "5br-b": U("5br-b", "5 Bedroom", "Type 5B", 4017, "77 – 79", G.five),
  "dx-3br": U("dx-3br", "3 Bedroom Duplex", "Crown D3", 2971, "80 – 83", G.duplex),
  "dx-4br": U("dx-4br", "4 Bedroom Duplex", "Crown D4", 3632, "80 – 83", G.duplex),
  "dx-5br": U("dx-5br", "5 Bedroom Duplex", "Crown D5", 3702, "80 – 83", G.duplex),
  "villa-a": U("villa-a", "Signature Sky Villa", "Villa A", 14623, "85 – 88", G.villa, [["Bedrooms", "5 & 6"]]),
  "villa-b": U("villa-b", "Signature Sky Villa", "Villa B", 14623, "85 – 88", G.villa, [["Bedrooms", "5 & 6"]]),
};

// ---------- The tower, tier by tier (bottom → top) ----------
// from/to are real floor numbers; the explorer maps them onto the tower in the final film frame.
export const TIERS = [
  { id: "podium", name: "The Podium", floors: [1, 10], kind: "base", color: "#8b7a66",
    line: "Arrival, retail and parking across ten podium levels, three basements below.", count: "Levels 1 – 10" },
  { id: "aetherium", name: "Aetherium", floors: [11, 22], kind: "amenity", color: "#c9a56a",
    line: "Business lounge, co-working, boardrooms, squash and a gym on Level 11 — corporate offices above.",
    imgs: ["aeth_lounge", "aeth_cowork", "aeth_club", "aeth_gym", "aeth_office"],
    list: ["Business lounge", "Co-working", "Boardrooms", "Squash court", "Gym", "Amphitheatre"], count: "Level 11 · offices 12 – 22" },
  { id: "lumina", name: "Lumina Residences", floors: [23, 50], kind: "homes", color: "#7fa6c9",
    line: "One and two bedroom homes across 28 floors, with two amenity worlds woven in.",
    plans: ["1br-a", "1br-b", "2br-a", "2br-b", "2br-c"], count: "Levels 23 – 50 · 1 & 2 BR" },
  { id: "serena", name: "La Serena", floors: [28, 28], kind: "amenity", color: "#5fb3c4", inside: "lumina",
    line: "A water world on Level 28: beach pool, surf simulator, lap pool, hydro pool and a pool cinema.",
    imgs: ["serena_deck", "serena_surf", "serena_lap", "serena_hydro", "serena_cinema", "serena_foam", "serena_spa"],
    list: ["Infinity beach pool", "Surf simulator", "Lap pool", "Hydro pool", "Pool cinema", "Foam party", "Spa", "Skybridge"], count: "Level 28" },
  { id: "arena", name: "The Arena", floors: [46, 46], kind: "amenity", color: "#d0875a", inside: "lumina",
    line: "Sport on Level 46: padel, pickleball, a climbing wall, a trampoline park and a pet park.",
    imgs: ["arena_courts", "arena_padel", "arena_studio", "arena_lounge", "arena_kids", "arena_arcade", "arena_garden"],
    list: ["Padel", "Pickleball", "Multisport court", "Climbing wall", "Trampoline park", "Kids' cinema", "Arcade", "Pet park"], count: "Level 46" },
  { id: "solara1", name: "Solara Residences I", floors: [51, 63], kind: "homes", color: "#d9b46a",
    line: "Two and three bedroom homes, higher up and wider open.",
    plans: ["2br-c", "3br-a", "3br-b"], count: "Levels 51 – 63 · 2 & 3 BR" },
  { id: "terraza", name: "The Terraza", floors: [64, 64], kind: "amenity", color: "#9cbf7a",
    line: "Lifestyle and wellness on Level 64: a central garden, golf simulator, MMA, fencing and archery.",
    imgs: ["terraza_outdoor", "terraza_lounge", "terraza_club", "terraza_mma", "terraza_cinema"],
    list: ["Central garden", "Golf simulator", "MMA & CrossFit", "Fencing & archery", "Indoor & outdoor cinema", "Business club"], count: "Level 64" },
  { id: "solara2", name: "Solara Residences II", floors: [65, 76], kind: "homes", color: "#e3a35c",
    line: "Two and four bedroom homes with maid's rooms and long balconies.",
    plans: ["2br-c", "2br-d", "4br"], count: "Levels 65 – 76 · 2 & 4 BR" },
  { id: "luxe", name: "Solara Luxe", floors: [77, 79], kind: "homes", color: "#e58f73",
    line: "Five bedroom residences of over four thousand square feet.",
    plans: ["5br-a", "5br-b"], count: "Levels 77 – 79 · 5 BR" },
  { id: "crown", name: "Crown Duplexes", floors: [80, 83], kind: "homes", color: "#c77fb0",
    line: "Three, four and five bedroom duplexes with double-height living.",
    plans: ["dx-3br", "dx-4br", "dx-5br"], count: "Levels 80 – 83 · Duplexes" },
  { id: "villas", name: "Signature Sky Villas", floors: [84, 88], kind: "homes", color: "#a58ae0",
    line: "Eight sky villas of 14,623 sq ft each, with five and six bedrooms.",
    plans: ["villa-a", "villa-b"], count: "Levels 85 – 88 · 8 villas" },
  { id: "zanza", name: "Zanza — Le Clubhouse", floors: [89, 92], kind: "amenity", color: "#f0d08a",
    line: "The residents' clubhouse at the crown, with 360° views over the Gulf and Burj Khalifa.",
    imgs: ["zanza", "zanzadine", "poolburj"],
    list: ["Clubhouse lounge", "Sky dining", "360° views", "Private events"], count: "Levels 89 – 90" },
];
export const TOP_FLOOR = 92;

// Unit mix (residential)
export const MIX = [
  ["1 Bedroom", 312, "1,019 – 1,106"],
  ["2 Bedroom", 356, "1,544 – 2,240"],
  ["3 Bedroom", 104, "2,279 – 2,580"],
  ["4 Bedroom", 48, "2,630"],
  ["5 Bedroom", 18, "4,017 – 4,108"],
  ["Crown Duplexes", 24, "2,971 – 3,702"],
  ["Sky Villas", 8, "14,623"],
];

export const AMENITIES = [
  { name: "Infinity beach pool", note: "La Serena, Level 28 — sand-edge water above the city.", img: "serena_deck" },
  { name: "Surf simulator", note: "A standing wave, twenty-eight floors up.", img: "serena_surf" },
  { name: "Lap pool", note: "Long, quiet lengths with Sheikh Zayed Road below.", img: "serena_lap" },
  { name: "Pool cinema", note: "Films on the water after dark.", img: "serena_cinema" },
  { name: "Padel & pickleball", note: "The Arena, Level 46 — courts under the sky.", img: "arena_padel" },
  { name: "Multisport courts", note: "Basketball, futsal and more in one hall.", img: "arena_courts" },
  { name: "Kids' world", note: "Trampolines, a kids' cinema and an arcade.", img: "arena_kids" },
  { name: "Central garden", note: "The Terraza, Level 64 — a garden in the sky.", img: "terraza_outdoor" },
  { name: "MMA & CrossFit", note: "Fight-ready studios and a full CrossFit box.", img: "terraza_mma" },
  { name: "Business lounge", note: "Aetherium, Level 11 — work one lift ride from home.", img: "aeth_lounge" },
  { name: "Co-working", note: "Desks, booths and boardrooms for residents.", img: "aeth_cowork" },
  { name: "Zanza clubhouse", note: "Levels 89–90 — the crown, with 360° views.", img: "zanza" },
];

export const REACH = [
  ["01", "Business Bay", "4 min"],
  ["02", "Downtown · Burj Khalifa", "6 min"],
  ["03", "E44 Al Khail Road", "6 min"],
  ["04", "DIFC", "8 min"],
  ["05", "Jumeirah Beach", "11 min"],
  ["06", "DXB Airport", "15 min"],
];

// A day at Avior — the horizontal chapter
export const DAY = [
  { time: "06:30", part: "Morning", title: "First light, first wave", text: "The surf simulator on La Serena, before the city wakes.", img: "serena_surf" },
  { time: "09:00", part: "Morning", title: "Work, one lift away", text: "Co-working and boardrooms at Aetherium on Level 11.", img: "aeth_cowork" },
  { time: "13:00", part: "Midday", title: "Lengths before lunch", text: "The lap pool on Level 28, quiet all afternoon.", img: "serena_lap" },
  { time: "17:30", part: "Afternoon", title: "Match point", text: "Padel with neighbours at The Arena, Level 46.", img: "arena_padel" },
  { time: "20:00", part: "Evening", title: "A garden in the sky", text: "The Terraza's central garden on Level 64.", img: "terraza_outdoor" },
  { time: "22:30", part: "Night", title: "Dinner at the crown", text: "Zanza, the clubhouse on Levels 89–90, above everything.", img: "zanzadine" },
];

export const PAYMENT = [
  { name: "60 / 40", rows: [["On booking", "20%"], ["During construction", "40%", "3% instalments from Dec 2026, 1% to Sep 2031"], ["On handover", "40%"]] },
  { name: "80 / 20", rows: [["On booking", "20%"], ["During construction", "60%", "5% instalments"], ["On handover", "20%", "Sep 2031"]] },
];

export const DEVELOPER = {
  name: "ACUBE Developments",
  line: "Founded in 2023 by Chairman Ramjee Iyer, with more than 25 years in Dubai real estate behind it.",
  stats: [["550K+", "Sq ft sold"], ["4", "Projects"], ["2023", "Founded"]],
  projects: [
    { name: "Adhara Star", where: "Arjan", status: "Delivered Nov 2025 · Sold out" },
    { name: "Electra", where: "JVC", status: "95% sold · Q2 2027" },
    { name: "Vega", where: "Dubai Sports City", status: "97% sold · Q2 2027" },
    { name: "Avior", where: "Sheikh Zayed Road", status: "Launching 2026" },
  ],
};
