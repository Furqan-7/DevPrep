# Loudness of the voices over time, baked so that every frame is the same on each render.
import json,wave,numpy as np,sys
W=sys.argv[1]; TL=json.load(open('timeline.json')); AL=json.load(open(W+'/align.json')); HZ=60
n=int(TL['dur']*HZ)+2; env=np.zeros(n); lines={}
for k,t0 in TL['vo'].items():
    w=wave.open(f'{W}/vo/{k}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.
    hop=24000//HZ; m=len(a)//hop+1
    r=np.array([np.sqrt(np.mean(a[max(0,i*hop-hop):i*hop+hop]**2)+1e-9) for i in range(m)])
    r=np.clip(r/np.percentile(r,96),0,1)**.8
    i0=round(t0*HZ); env[i0:i0+m]=np.maximum(env[i0:i0+m],r[:max(0,n-i0)])
    pk=[float(np.abs(x).max()) for x in np.array_split(a,56)]; mx=max(pk)
    lines[k]={'t':t0,'dur':AL[k]['dur'],'text':AL[k]['text'],'words':[[s,e] for _,s,e in AL[k]['words']],'peaks':[round(p/mx,3) for p in pk]}
o=np.zeros(n); v=0
for i in range(n): # fast attack, slower decay
    v=env[i]*.75+v*.25 if env[i]>v else v*.86+env[i]*.14; o[i]=v
open('data.js','w').write('window.DATA='+json.dumps({'hz':HZ,'env':[round(float(x),3) for x in o],'lines':lines,'dur':TL['dur'],'fps':TL['fps']})+';')
ends=sorted((t,t+AL[k]['dur'],k) for k,t in TL['vo'].items())
for a,b in zip(ends,ends[1:]): assert b[0]>a[1],(a,b)
print('ok',[(k,round(b,2)) for a,b,k in ends])
