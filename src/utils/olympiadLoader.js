const olympiadModules = import.meta.glob('../data/olympiads/*.json', { eager: true });

const olympiads = {};
Object.values(olympiadModules).forEach((mod) => {
  const data = mod.default || mod;
  olympiads[data.id] = data;
});

export function getOlympiad(id) {
  return olympiads[id] || null;
}

export function getAllOlympiads() {
  return Object.values(olympiads).sort((a, b) => b.year.localeCompare(a.year));
}
