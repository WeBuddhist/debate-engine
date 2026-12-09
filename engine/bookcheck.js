const E=require('./engine.js'); const kb=new E.KB(require('./ontology.json'));
const fs=require('fs'); const D=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
let parsed=0, agree=0, unk=0, rows=[];
for(const d of D){ if(d.section!=='refutation') continue;
  const m=d.text.match(/ཟེར་ན།\s*(.+?ཕྱིར།)/); if(!m) continue;
  const q=E.parse(kb,m[1]); if(q.type!=='consequence'||!q.s||!q.p||!q.r) continue;
  parsed++; const a=kb.evaluate(q).answer;
  if(a==='མ་ཁྱབ') agree++; else if(a==='unknown') unk++;
  rows.push(d.id+' '+a+'  '+m[1]);
}
console.log('refutation debates whose opening consequence uses only known terms:',parsed,'engine says མ་ཁྱབ (as the book intends):',agree,'unknown:',unk);
rows.forEach(r=>console.log(r));
