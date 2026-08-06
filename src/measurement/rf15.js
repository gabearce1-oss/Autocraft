export const FORMULA = Object.freeze({
  id: 'OMEGA-RF15-001', status: 'IN_FORCE', scale: 10000,
  intercept: 714430, weights: Object.freeze({ CLS: 1240, BIS: 1180, SII: 890, MRF: 1005 })
});

export function calculateRF15(scores) {
  for (const component of Object.keys(FORMULA.weights)) {
    if (!Number.isFinite(scores?.[component]) || scores[component] < 0 || scores[component] > 100) {
      throw new RangeError(`${component} must be a human-entered score from 0 to 100`);
    }
  }
  const scaled = FORMULA.intercept + Object.entries(FORMULA.weights)
    .reduce((sum, [key, weight]) => sum + Math.round(scores[key] * weight), 0);
  const raw = scaled / FORMULA.scale;
  return Object.freeze({ formulaId: FORMULA.id, raw, display: raw.toFixed(3), gateMet: raw >= 109.5 });
}

