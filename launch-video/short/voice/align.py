# Finds when each word is spoken and writes align.json. Needs pocketsphinx and scipy.
import sys,json,wave,re,numpy as np
from pocketsphinx import Decoder
from scipy.signal import resample_poly
L=json.load(open('phon-film.json')); out={}
for k,(v,sp,t,ph) in L.items():
    w=wave.open(f'vo/{k}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    b=resample_poly(a.astype(float),2,3).astype(np.int16).tobytes()
    words=re.findall(r"[a-z']+",t.lower().replace('-',' '))
    d=Decoder(samprate=16000,loglevel='FATAL',bestpath=False)
    for x in set(words):
        if d.lookup_word(x) is None:
            print('oov',x); d.add_word(x,{'redis':'R EH D IH S','zara':'Z AA R AH','um':'AH M'}.get(x,'AH'),True)
    d.set_align_text(' '.join(words)); d.start_utt(); d.process_raw(b,full_utt=True); d.end_utt()
    seg=[(s.word,round(s.start_frame/100,2),round((s.end_frame+1)/100,2)) for s in d.seg() if not s.word.startswith('<') and not s.word.startswith('[')]
    out[k]={'dur':round(len(a)/24000,3),'text':t,'words':seg}
    # free recognition as an intelligibility check
    r=Decoder(samprate=16000,loglevel='FATAL'); r.start_utt(); r.process_raw(b,full_utt=True); r.end_utt()
    print(k,out[k]['dur'],seg,'| heard:',r.hyp().hypstr if r.hyp() else None)
json.dump(out,open('align.json','w'),indent=0)
