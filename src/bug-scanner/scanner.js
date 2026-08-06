const filler = /\b(just|really|very|actually|basically|quite)\b/gi;
const adverb = /\b[\p{L}-]+ly\b/giu;

export function wordCount(text) { return (text.trim().match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []).length; }
export function scan(text) {
  const words = wordCount(text);
  const sentences = Math.max(1, (text.match(/[.!?]+(?:\s|$)/g) || []).length);
  const paragraphs = Math.max(1, text.split(/\n\s*\n/).filter(Boolean).length);
  const findings = [...text.matchAll(filler)].map(m => ({ type:'HEURISTIC', rule:'Filler word', match:m[0], index:m.index }));
  findings.push(...[...text.matchAll(adverb)].map(m => ({ type:'HEURISTIC', rule:'Adverb candidate', match:m[0], index:m.index })));
  return { words, sentences, paragraphs, averageSentence: words / sentences, findings };
}

