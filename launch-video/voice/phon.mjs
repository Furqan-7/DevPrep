// Writes how each line in lines.json is pronounced to phon.json. Needs: npm i phonemizer@1.2.1
import { phonemize } from 'phonemizer';
import fs from 'fs';
const L = JSON.parse(fs.readFileSync('lines.json'));
const E2M = [['aɪ','I'],['aʊ','W'],['dʒ','ʤ'],['eɪ','A'],['tʃ','ʧ'],['ɔɪ','Y'],['oʊ','O'],['əl','ᵊl'],['ɜːɹ','ɜɹ'],['ɜː','ɜɹ'],['ɪə','iə'],['ɚ','əɹ'],['ɐ','ə'],['r','ɹ'],['ɾ','T'],['ː','']];
const out = {};
for (const [k,[v,s,t]] of Object.entries(L)) {
  const parts = t.match(/[^.,!?]+|[.,!?]+/g); let r='';
  for (const p of parts) { if (/^[.,!?]+$/.test(p)) { r+=p; continue; }
    let x=(await phonemize(p.trim(),'en-us')).join(' '); for (const [a,b] of E2M) x=x.replaceAll(a,b); r+=(r?' ':'')+x; }
  out[k]=[v,s,t,r]; console.log(k, r);
}
fs.writeFileSync('phon.json', JSON.stringify(out,null,1));
process.exit(0);
