// Image keys → files in /public/img (each with -800 / -1600 / -2400 / -64 copies).
// Avior renders come from the AVIOR sales presentation and the ACUBE company profile (2026),
// upscaled; a few generic interiors are Unsplash (free under the Unsplash License).
export const IMAGES = {
  towerdusk: { note: "Avior at blue hour (from the opening film)" },
  towerrender: { note: "Avior — official render" },
  // City
  szrnight: { note: "Sheikh Zayed Road at night" },
  pinaerial: { note: "Avior plot, aerial" },
  dubaidusk: { note: "Dubai at dusk" },
  downtown: { note: "Downtown Dubai" },
  skyline: { note: "Dubai skyline" },
  burjnight: { note: "Burj Khalifa at night" },
  // Residences
  living: { note: "Avior living room" },
  dining: { note: "Avior dining" },
  balcony: { note: "Avior balcony" },
  bedroom: { note: "Bedroom with city view" },
  bath: { note: "Freestanding bathtub" },
  kitchen: { note: "Kitchen with island" },
  poolburj: { note: "Pool deck facing Burj Khalifa" },
  // Amenity worlds
  aeth_lounge: {}, aeth_club: {}, aeth_gym: {}, aeth_cowork: {}, aeth_office: {},
  serena_deck: {}, serena_surf: {}, serena_lap: {}, serena_hydro: {}, serena_cinema: {}, serena_foam: {}, serena_spa: {},
  arena_courts: {}, arena_padel: {}, arena_studio: {}, arena_lounge: {}, arena_kids: {}, arena_arcade: {}, arena_garden: {},
  terraza_mma: {}, terraza_club: {}, terraza_lounge: {}, terraza_cinema: {}, terraza_outdoor: {},
  zanza: { note: "Zanza — Le Clubhouse" }, zanzadine: { note: "Zanza dining" },
  acubehq: { note: "ACUBE Developments" },
};

export const LOCAL = new Set(["acubehq","aerial","aeth_club","aeth_cowork","aeth_gym","aeth_lounge","aeth_office","arena_arcade","arena_courts","arena_garden","arena_kids","arena_lounge","arena_padel","arena_studio","atrium","balcony","bath","bedroom","bedroom2","burjnight","clouds","coast","courtyard","courtyard2","dining","downtown","dubaidusk","entrance","gym","gym2","kitchen","kitchen2","kitchen3","kitchen4","lift","living","lobby","lobby2","pinaerial","play","play2","pool","pool2","poolburj","roofs","sauna","serena_cinema","serena_deck","serena_foam","serena_hydro","serena_lap","serena_spa","serena_surf","skyline","szrnight","terrace","terraza_cinema","terraza_club","terraza_lounge","terraza_mma","terraza_outdoor","tower","tower2","tower3","towerdusk","towerrender","zanza","zanzadine"]);

// Responsive candidates for an image key: phones get ~800–1600px, desktops 2400px.
export function sources(key) {
  return {
    src: `/img/${key}-1600.jpg`,
    srcSet: `/img/${key}-800.jpg 800w, /img/${key}-1600.jpg 1600w, /img/${key}-2400.jpg 2400w, /img/${key}-3840.jpg 3840w`,
  };
}
export const remoteUrl = (key) => `/img/${key}-2400.jpg`;

// Fallback while the opening film is missing: none (the film ships with the site).
export const VIDEOS = { hero: { src: "", poster: "/img/towerrender-1600.jpg" } };
export const heroSrc = () => "";
