/**
 * Star rating evaluation (Phase 1).
 *
 * Points-based so several play styles can earn stars: killing enemies is the
 * biggest contributor, but a fast, clean, accurate run that collects pickups
 * can make up the difference. One star is always awarded for clearing a stage.
 *
 * Everything is derived from `RATING` in config.js plus the stage's
 * `starCriteria`, so new stages can tune their own targets.
 */
import { RATING } from '../config.js';

const clamp = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

/** @returns {'stars','points','star2','star3','maxPoints','criteria',...} */
export function evaluateStage(stats = {}, stage = {}, stageTime = 0) {
  const criteria = stage.starCriteria || {};
  const weights = { ...RATING.weights, ...(criteria.weights || {}) };
  const kills3 = criteria.kills3 || 50;
  const kills2 = criteria.kills2 || Math.floor(kills3 / 2);
  const parTime = criteria.parTime || stage.parTime || 90;
  const energyTarget = criteria.energyTarget ?? RATING.energyTarget;
  const powerupTarget = criteria.powerupTarget ?? RATING.powerupTarget;
  const noHitGrace = criteria.noHitGrace ?? RATING.noHitGrace;
  const star2 = criteria.star2Points ?? RATING.star2Points;
  const star3 = criteria.star3Points ?? RATING.star3Points;

  const kills = stats.enemiesKilled || 0;
  const hits = stats.hitsTaken || 0;
  const shotsFired = stats.shotsFired || 0;
  const shotsHit = stats.shotsHit || 0;
  const energy = stats.energyCollected || 0;
  const powerups = stats.powerupsCollected || 0;
  const time = stageTime > 0 ? stageTime : (stats.stageTime || 0);
  const accuracy = shotsFired > 0 ? clamp(shotsHit / shotsFired) : 0;

  const rows = [
    {
      key: 'kills', label: 'Kills', max: weights.kills,
      points: weights.kills * clamp(kills / kills3),
      detail: `${kills}/${kills3}`,
      hint: `kill ${Math.max(1, Math.ceil(kills3 - kills))} more ${Math.max(1, Math.ceil(kills3 - kills)) === 1 ? 'enemy' : 'enemies'}`,
    },
    {
      key: 'time', label: 'Time', max: weights.time,
      points: weights.time * (time > 0 ? clamp(parTime / time) : 1),
      detail: time > 0 ? `${time.toFixed(0)}s/${parTime}s` : `par ${parTime}s`,
      hint: time > parTime ? `finish ${Math.ceil(time - parTime)}s faster` : 'beat par time',
    },
    {
      key: 'noHit', label: 'No-Hit', max: weights.noHit,
      points: weights.noHit * clamp(1 - hits / noHitGrace),
      detail: hits === 0 ? 'FLAWLESS' : `${hits} hit${hits === 1 ? '' : 's'}`,
      hint: 'avoid taking damage',
    },
    {
      key: 'accuracy', label: 'Accuracy', max: weights.accuracy,
      points: weights.accuracy * accuracy,
      detail: shotsFired > 0 ? `${Math.round(accuracy * 100)}%` : 'no shots',
      hint: 'land more of your shots',
    },
    {
      key: 'energy', label: 'Energy', max: weights.energy,
      points: weights.energy * clamp(energy / energyTarget),
      detail: `${energy}/${energyTarget}`,
      hint: `collect ${Math.max(1, Math.ceil(energyTarget - energy))} more energy`,
    },
    {
      key: 'powerups', label: 'Powerups', max: weights.powerups,
      points: weights.powerups * clamp(powerups / powerupTarget),
      detail: `${powerups}/${powerupTarget}`,
      hint: `grab ${Math.max(1, Math.ceil(powerupTarget - powerups))} more ${Math.max(1, Math.ceil(powerupTarget - powerups)) === 1 ? 'powerup' : 'powerups'}`,
    },
  ].map((row) => ({ ...row, points: Math.round(row.points) }));

  const maxPoints = rows.reduce((sum, r) => sum + r.max, 0);
  const points = rows.reduce((sum, r) => sum + r.points, 0);
  const stars = points >= star3 ? 3 : (points >= star2 ? 2 : 1);
  const nextThreshold = stars < 3 ? (stars === 1 ? star2 : star3) : null;
  const pointsToNext = nextThreshold === null ? 0 : Math.max(0, nextThreshold - points);

  // Most valuable unmet objective drives the "next star needs X" hint.
  const bestRemaining = rows
    .filter((r) => r.points < r.max)
    .sort((a, b) => (b.max - b.points) - (a.max - a.points))[0];

  return {
    stars,
    points,
    maxPoints,
    star2,
    star3,
    kills2,
    kills3,
    parTime,
    criteria: rows,
    nextThreshold,
    pointsToNext,
    nextHint: bestRemaining ? bestRemaining.hint : 'keep swimming',
  };
}

/** Human-readable star row, e.g. "★★☆". */
export function starString(count, total = 3) {
  return '★'.repeat(Math.max(0, Math.min(total, count)))
    + '☆'.repeat(Math.max(0, total - Math.max(0, Math.min(total, count))));
}

/** Short line for HUD / summaries: "Next ★: 17 pts — kill 8 more enemies". */
export function nextStarText(rating) {
  if (!rating || rating.nextThreshold === null) return 'ALL STARS EARNED!';
  return `Next ★: ${rating.pointsToNext} pts — ${rating.nextHint}`;
}
