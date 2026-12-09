// Score the engine on every gold-labelled consequence from the book's debates.
const E=require(process.argv[2]); const kb=new E.KB(require(process.argv[3]), process.env.LAYERS ? { layers: process.env.LAYERS.split(',') } : undefined); const G=require(process.argv[4]);
const verbose=process.argv[5];
// known gold-label artifacts and places where the books disagree (eval/gold_notes.json): counted apart from real errors
let NOTES=[]; try{ NOTES=require(require('path').join(__dirname,'gold_notes.json')); }catch(e){}
const noted=g=>NOTES.find(n=>n.debate===g.debate&&(!n.s||n.s===g.s)); let notedWrong=0;
const by={}; const miss={}; let tot=0,cov=0,ok=0,unk=0,wrong=0; const wrongs=[];
for(const g of G){ if(!g.gold) continue; tot++;
  const t=by[g.topic]=by[g.topic]||{tot:0,cov:0,ok:0,unk:0,wrong:0}; t.tot++;
  const prev=g.prev?kb.parseSubject(g.prev):null;
  const s=kb.parseSubject(g.s,prev), p=s&&kb.parsePred(g.p,s), r=s&&kb.parsePred(g.r,s);
  if(!s) miss[g.s]=(miss[g.s]||0)+1; if(s&&!p) miss['P:'+g.p]=(miss['P:'+g.p]||0)+1; if(s&&!r) miss['R:'+g.r]=(miss['R:'+g.r]||0)+1;
  if(!s||!p||!r||s==='SELF') continue; cov++; t.cov++;
  let a; try{ a=kb.evaluate({s,p,r}).answer; }catch(e){ a='error'; console.log('ERR',g.debate,e.message); }
  if(a===g.gold){ok++;t.ok++;} else if(a==='unknown'){unk++;t.unk++;} else if(noted(g)){notedWrong++; wrongs.push(`[noted: ${noted(g).kind}] ${g.debate}`+` gold=${g.gold} got=${a} | ${g.s} | ${g.p} | ${g.r}`);} else {wrong++;t.wrong++; wrongs.push(`${g.debate} gold=${g.gold} got=${a} | ${g.s} | ${g.p} | ${g.r}`);}
}
console.log(`gold consequences ${tot}; parsed into known terms ${cov} (${(100*cov/tot).toFixed(0)}%); correct ${ok}; unknown ${unk}; wrong ${wrong}; noted disagreements/artifacts ${notedWrong}`);
for(const k of Object.keys(by).sort()){const t=by[k]; console.log(k, `n=${t.tot} parsed=${t.cov} correct=${t.ok} unknown=${t.unk} wrong=${t.wrong}`);}
if(verbose==='miss') Object.entries(miss).sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[6]||80).forEach(([k,v])=>console.log(v,k));
if(verbose==='wrong') wrongs.forEach(w=>console.log(w));
if(verbose==='unk'){ for(const g of G){ if(!g.gold) continue; const prev=g.prev?kb.parseSubject(g.prev):null; const s=kb.parseSubject(g.s,prev),p=s&&kb.parsePred(g.p,s),r=s&&kb.parsePred(g.r,s); if(!s||!p||!r||s==='SELF')continue; const ev=kb.evaluate({s,p,r}); if(ev.answer==='unknown') console.log(g.debate,g.gold,'R:'+ev.reason.v,'P:'+ev.perv.v,'T:'+ev.thesis.v,'|',g.s,'|',g.p,'|',g.r);} }
