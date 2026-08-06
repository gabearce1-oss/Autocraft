import { scan } from './bug-scanner/scanner.js';
import { buildEditorialRequest } from './prompt-master/prompt.js';
const chapter = [...document.querySelectorAll('.page p:not(.anchor)')].map(p=>p.textContent).join(' ');
const result = scan(chapter); document.querySelector('#words').textContent = result.words.toLocaleString();
const host=document.querySelector('#findings');
const sample=[{type:'HEURISTIC',rule:'Filler word',match:'very',text:'“Very” may soften the concrete observation.',sev:'MEDIUM'},{type:'DETERMINISTIC',rule:'Sentence pattern',match:'She',text:'Two nearby sentences begin with “She”.',sev:'LOW'},{type:'AI ADVISORY',rule:'Show through detail',match:'aware',text:'Consider grounding awareness in a physical cue.',sev:'REVIEW'}];
host.innerHTML=sample.map((f,i)=>`<button class="finding ${i===0?'selected':''}"><span class="kind">${f.type}</span><b>${f.rule}</b><p>${f.text}</p><small>${f.sev} · § 12.0${i+3}</small></button>`).join('');
document.querySelector('#generate').onclick=()=>{ buildEditorialRequest({passage:document.querySelector('#passage').value,rules:['filler'],wordDelta:0}); document.querySelector('#candidate').innerHTML='<small>CANDIDATE A · HUMAN DECISION REQUIRED</small><p><del>She was very aware of the quiet.</del><br><ins>The quiet pressed against her eardrums.</ins></p><div class="decision"><button>Reject</button><button>Modify</button><button class="accept">Accept candidate</button></div>'; };
document.querySelector('#ledger').onclick=()=>alert('Restricted interface: named human raters only. Editorial AI has no access.');
