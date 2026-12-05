import ranksData from '../data/ranks.json';

export function getRank(points) {
  let current = ranksData[0];
  for (const rank of ranksData) {
    if (points >= rank.min) current = rank;
  }
  return current;
}

export function getNextRank(points) {
  for (const rank of ranksData) {
    if (points < rank.min) return rank;
  }
  return null;
}

export function getRankProgress(points) {
  const current = getRank(points);
  const next = getNextRank(points);
  if (!next) return 100;
  const range = next.min - current.min;
  const progress = points - current.min;
  return Math.round((progress / range) * 100);
}
