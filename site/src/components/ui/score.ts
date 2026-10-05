export const scoreColor = (score: number) =>
  score >= 70 ? '#158779' : score >= 50 ? '#f59e0b' : '#e11d48';

export const scoreLabel = (score: number) =>
  score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Needs work';
