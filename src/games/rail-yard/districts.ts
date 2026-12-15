export const districts = [
  { name: "Redrock Depot", sky: "sunset", fog: 0x9f5738, ground: "#97613f" },
  { name: "Pine Hollow", sky: "hollow", fog: 0x6b723c, ground: "#555837" },
  { name: "Brassworks", sky: "works", fog: 0x692c22, ground: "#542f23" },
  { name: "Saltwind Cut", sky: "saltwind", fog: 0xc7914b, ground: "#d7ac6d" },
  { name: "Ember Pass", sky: "ember", fog: 0x893622, ground: "#50281d" },
];

export const sky = (district: number) => `/assets/games/rail-yard/${districts[district].sky}.svg`;
