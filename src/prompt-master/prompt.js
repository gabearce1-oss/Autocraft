const forbidden = ['CLS','BIS','SII','MRF','omega','109.5','112'];
export function buildEditorialRequest({ passage, rules, mode='balanced', wordDelta=0 }) {
  const request = { role:'Editorial drafting assistant. Do not score or evaluate literary status.', source: passage, rules, mode, wordDelta, preserve:['voice','viewpoint','continuity','names','cultural register','code-switching','chronology','protected passages'], output:['original','candidate','rule','wordDelta','continuityRisk','humanDecisionRequired'] };
  const serialized = JSON.stringify(request);
  if (forbidden.some(term => serialized.toLowerCase().includes(term.toLowerCase()))) throw new Error('Editorial payload contains prohibited measurement context');
  return request;
}

