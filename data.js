// Data for chart 1: peak output response and share of hand-to-mouth (HtM) households.
// Source: authors' replication package (Almgren, Gallegos, Kramer & Lima, 2022), peaks computed
// with the authors' LP-IV code (sheet "Peak", column "Clean"); HtM shares from HFCS wave 2
// (sheet "Characteristics", column "h2m"). Same values as data/peaks_htm.csv.
// The data are embedded here so the page also works when index.html is opened by double-click.
const COUNTRY_DATA = [
  { country: "Austria",     code: "AT", peak: 0.265939139502811, htm: 0.117677636444569 },
  { country: "Belgium",     code: "BE", peak: 0.193331697492702, htm: 0.186166644096375 },
  { country: "Cyprus",      code: "CY", peak: 0.377905767953129, htm: 0.376690566539764 },
  { country: "Estonia",     code: "EE", peak: 0.705057652363208, htm: 0.346712797880173 },
  { country: "Finland",     code: "FI", peak: 0.373860242638889, htm: 0.21663473546505 },
  { country: "France",      code: "FR", peak: 0.145484126160431, htm: 0.191571146249771 },
  { country: "Germany",     code: "DE", peak: 0.298577849341581, htm: 0.240442425012589 },
  { country: "Greece",      code: "GR", peak: 0.531515442352975, htm: 0.515827000141144 },
  { country: "Ireland",     code: "IE", peak: 0.351195939980864, htm: 0.373730897903442 },
  { country: "Italy",       code: "IT", peak: 0.223084277858343, htm: 0.230419769883156 },
  { country: "Latvia",      code: "LV", peak: 0.712124371226885, htm: 0.634378552436829 },
  { country: "Luxembourg",  code: "LU", peak: 0.377701047561516, htm: 0.190275996923447 },
  { country: "Malta",       code: "MT", peak: 0.265660123019512, htm: 0.103209175169468 },
  { country: "Netherlands", code: "NL", peak: 0.311602623842243, htm: 0.181139275431633 },
  { country: "Portugal",    code: "PT", peak: 0.254662433394858, htm: 0.266361206769943 },
  { country: "Slovakia",    code: "SK", peak: 0.541764503513544, htm: 0.327128142118454 },
  { country: "Slovenia",    code: "SI", peak: 0.562272418181331, htm: 0.476536273956299 },
  { country: "Spain",       code: "ES", peak: 0.298076839560414, htm: 0.238925129175186 }
];
