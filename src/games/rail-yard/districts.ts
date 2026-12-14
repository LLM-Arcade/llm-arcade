export const districts = [
  { name: "Redrock Depot", sky: "sunset", fog: 0x9f5738 },
  { name: "Pine Hollow", sky: "hollow", fog: 0x6b723c },
  { name: "Brassworks", sky: "works", fog: 0x692c22 },
];

export const sky = (district: number) => `/assets/games/rail-yard/${districts[district].sky}.svg`;
