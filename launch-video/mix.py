# Voices + a quiet original bed + small interface sounds -> out/mix.wav (48 kHz stereo). Everything is synthesised here.
import json,sys; sys.path.insert(0,sys.argv[2])
import wave,numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly,lfilter,fftconvolve
W=sys.argv[1]; SR=48000; TL=json.load(open('timeline.json')); AL=json.load(open(W+'/align.json')); D=TL['dur']; N=int(D*SR); rng=np.random.default_rng(7)
T=np.arange(N)/SR
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def kw(x): # ITU-R BS.1770 weighting at 48 kHz
    x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x)
    return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x)
def lufs(x): # mono, gated on 400 ms blocks
    y=kw(x); h=int(.1*SR); b=int(.4*SR); p=np.array([np.mean(y[i:i+b]**2) for i in range(0,max(1,len(y)-b),h)])+1e-12
    l=-.691+10*np.log10(p); g=l>-70; r=-.691+10*np.log10(p[g].mean())-10; return -.691+10*np.log10(p[g&(l>r)].mean())
def loud(x): # how loud the spoken parts are, fair to short and long lines alike
    y=kw(x)**2; h=int(.05*SR); b=int(.3*SR); p=np.array([y[i:i+b].mean() for i in range(0,max(1,len(y)-b),h)])+1e-12; l=-.691+10*np.log10(p); return -.691+10*np.log10(p[l>l.max()-7].mean())
def db(x): return 10**(x/20)
def place(bus,x,t,g=1,pan=0):
    i=int(t*SR); x=x if x.ndim==2 else np.stack([x*np.cos((pan+1)*np.pi/4)*1.414,x*np.sin((pan+1)*np.pi/4)*1.414])
    a=max(0,-i); m=min(x.shape[1]-a,N-max(i,0)); 
    if m>0: bus[:,max(i,0):max(i,0)+m]+=g*x[:,a:a+m]
def room(sec,dark,seed):
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; e=np.exp(-6.9*t/sec); return np.stack([lp(hp(r.standard_normal(n),220),dark)*e for _ in range(2)])/np.sqrt(n)*3.2
# ── voices ──
vo=np.zeros((2,N)); send=np.zeros((2,N)); act=np.zeros(N)
for k,t0 in TL['vo'].items():
    w=wave.open(f'{W}/vo/{k}.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.; x=resample_poly(x,2,1)
    x=hp(x,75 if k[0]=='c' else 95); x=x+.16*bp(x,2600,5200,1)-.10*bp(x,240,420,1)
    f=int(.008*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    e=np.sqrt(lp(x**2,12)**1+1e-9) if False else np.sqrt(np.maximum(lp(x**2,14,1),0)+1e-9); ref=np.percentile(e,90); g=np.minimum(1,(np.maximum(e,1e-6)/(ref*.9))**-.35); x=x*g # gentle levelling
    x*=db(-15.4-loud(x)); place(vo,x,t0); place(send,x,t0,1 if k[0]=='z' else .55)
    i=int(t0*SR); act[max(0,i-int(.12*SR)):i+len(x)]=1
rv=room(1.1,5200,3); wet=np.stack([fftconvolve(hp(send[c],260),rv[c])[:N] for c in range(2)]); vo=vo+.085*wet*(np.std(vo)/max(np.std(wet),1e-9))*1.6
# ── bed: soft pad in D, chord changes sit on the scene changes ──
hz=lambda m:440*2**((m-69)/12)
CH=[(0,[38,57,62,64,69]),(4.3,[43,59,62,66,69]),(9.9,[38,57,62,66,76]),(15.7,[47,57,62,66,73]),(22.3,[43,59,62,66,74]),(30.0,[45,57,62,64,71]),(33.1,[38,57,62,64,69]),(43.2,[47,57,62,66,74]),(47.4,[43,55,59,66,69]),(55.9,[38,57,62,66,76]),(59.8,[43,59,62,66,74]),(65.0,[47,57,62,66,73]),(72.5,[45,57,61,64,71]),(78.6,[43,59,62,66,69]),(86.45,[38,57,62,66,69,76]),(89.4,[38,57,62,69,74]),(D+2,[])]
pad=np.zeros((2,N)); sub=np.zeros(N)
for (a,ns),(b,_) in zip(CH,CH[1:]):
    i0=int(max(0,a-.5)*SR); i1=min(N,int((b+1.6)*SR)); t=np.arange(i1-i0)/SR; L=(i1-i0)/SR
    env=np.clip(t/1.5,0,1)**1.4*np.clip((L-t)/2.0,0,1)**1.4
    for j,m in enumerate(ns):
        f=hz(m)
        for d,p in ((-.0021,-.7),(.0017,.7),(.0004,0)):
            ph=rng.uniform(0,6.28); s=sum(np.sin(2*np.pi*f*(1+d)*h*t+ph*h)/h**1.75 for h in range(1,7)); s*=(.72+.28*np.sin(2*np.pi*(.07+.021*j)*t+ph))
            g=env*(.55 if j==0 else .30)/3; pad[0,i0:i1]+=s*g*np.cos((p+1)*np.pi/4); pad[1,i0:i1]+=s*g*np.sin((p+1)*np.pi/4)
    sub[i0:i1]+=env*np.sin(2*np.pi*hz(ns[0])*t)*.34
pad=np.stack([lp(hp(c,70),1500) for c in pad])+sub*.55
# sparse felt-like notes that keep time without a drum; they rest while someone is answering
def note(m,l=2.6):
    t=np.arange(int(l*SR))/SR; f=hz(m); s=sum(np.sin(2*np.pi*f*h*(1+.0003*h*h)*t)*np.exp(-t*(2.0+1.5*h))/h**1.5 for h in range(1,6)); return lp(s,2600)*np.clip(t/.006,0,1)
pl=np.zeros((2,N)); step=.48; q=4.34; i=0
quiet=[(33.0,43.0),(47.4,50.0),(52.2,56.0),(73.6,77.3),(79.0,86.2),(88.9,99)]
while q<D:
    ns=[n for (a,n),(b,_) in zip(CH,CH[1:]) if a<=q+.1<b][0]
    if not any(a<=q<b for a,b in quiet):
        pat=[1,3,2,4,3,1,4,2][i%8]; m=ns[min(pat,len(ns)-1)]+12
        if i%8 not in (3,6): place(pl,note(m),q,.115*(1 if i%4==0 else .66)*rng.uniform(.85,1.05),[-.45,.4,-.15,.5][i%4])
    q+=step; i+=1
rb=room(2.6,4200,5); pl=pl+.55*np.stack([fftconvolve(pl[c],rb[c])[:N] for c in range(2)])
# final chord: the line lands, then rests
for m,g,d in ((50,.2,0),(57,.13,.03),(62,.12,.06),(66,.1,.09),(74,.08,.13)): place(pl,note(m,4.5),88.95+d,g,rng.uniform(-.4,.4))
# ── interface sounds ──
fx=np.zeros((2,N))
def click(a=1):
    t=np.arange(int(.09*SR))/SR; s=np.sin(2*np.pi*(1900*np.exp(-t*60)+420)*t)*np.exp(-t*95)+.45*bp(rng.standard_normal(len(t)),2200,7000)*np.exp(-t*260); return s*np.clip(t/.0006,0,1)*a
def key():
    t=np.arange(int(.05*SR))/SR; f=rng.uniform(900,1500); return bp(rng.standard_normal(len(t)),f,f*3.4)*np.exp(-t*rng.uniform(120,170))*np.clip(t/.0008,0,1)
def tick(f): t=np.arange(int(.16*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*34)*np.clip(t/.002,0,1)
def sweep(pk,up,dn,lo=300,hi=5200): # filtered air that opens with the light and closes after it
    n=int((up+dn)*SR); t=np.arange(n)/SR; e=np.where(t<up,(t/up)**2.4,np.maximum(0,1-(t-up)/dn)**2.6); out=[]
    for c in range(2):
        x=rng.standard_normal(n); a=bp(x,lo,lo*3.2); b=bp(x,lo*2.6,hi); out.append((a*(1-.5*e)+b*e*.55)*e)
    return np.stack(out),pk-up
def chime(ms,l=1.6):
    o=np.zeros((2,int((l+.5)*SR)))
    for j,m in enumerate(ms):
        t=np.arange(int(l*SR))/SR; s=(np.sin(2*np.pi*hz(m)*t)+.22*np.sin(2*np.pi*hz(m)*2.004*t)*np.exp(-t*3))*np.exp(-t*4.4)*np.clip(t/.004,0,1); i0=int(j*.075*SR); p=-.3+.6*j/max(1,len(ms)-1); o[0,i0:i0+len(s)]+=s*np.cos((p+1)*np.pi/4); o[1,i0:i0+len(s)]+=s*np.sin((p+1)*np.pi/4)
    return o
CL=[12.02,15.14,21.5,31.2,32.82,51.22,60.22,63.32,68.04,72.3,78.2]
for c in CL: place(fx,click(),c,.15); place(fx,click(.35)[::1],c+.085,.15)
for a,b,n in ((18.35,20.1,27),(69.0,70.75,26)):
    for t0 in np.linspace(a,b,n)+rng.uniform(-.014,.014,n): place(fx,key(),t0,rng.uniform(.10,.17),rng.uniform(-.2,.2))
for pk,up,dn,g in ((1.3,.5,.7,.085),(4.34,.45,.95,.12),(9.85,.4,.8,.09),(16.2,.3,.5,.045),(33.05,.3,.6,.05),(43.1,.3,.6,.06),(46.8,.4,.6,.07),(57.0,.25,.5,.045),(72.62,.25,1.0,.085),(78.68,.5,1.0,.11),(86.46,.5,1.3,.12)):
    s,t0=sweep(pk,up,dn); place(fx,s,t0,g)
for t0 in (24.72,26.92,62.42): s,t1=sweep(t0+.12,.14,.3,700,6000); place(fx,s,t1,.035); place(fx,tick(520),t0+.2,.03)
for j in range(4): place(fx,tick(620+30*j),49.98+j*.055,.035)
for j in range(8): place(fx,tick(660+55*j),56.05+j*.062,.038)
for t0 in np.arange(0,1,1/22)**1.25*1.5+78.95: place(fx,tick(700+260*(t0-78.95)),t0,.022)
place(fx,chime([69,74,78]),56.56,.055); place(fx,chime([62,69,74,78]),80.45,.05); place(fx,chime([74,81]),32.0,.03)
fx=fx+.35*np.stack([fftconvolve(fx[c],rb[c])[:N] for c in range(2)])
# ── balance ──
g=np.minimum(1,np.clip(np.convolve(act[::480],np.ones(28)/28,'same'),0,1)); duck=np.interp(T,np.arange(len(g))*.01,1-.52*g)
bed=(pad*.9+pl*1.0); bl=lufs(bed.mean(0)); bed*=db(-27.0-bl)*duck
fade=np.clip(T/.8,0,1)*np.clip((D-T)/1.9,0,1)**1.3
mix=vo+bed*fade+fx*np.interp(T,np.arange(len(g))*.01,1-.25*g)*np.clip((D-T)/.5,0,1)
for _ in range(2): mix*=db(-16.6-lufs(mix.mean(0)))
# look-ahead limiter at -1.5 dBFS on 4x peaks
c=db(-1.6); pk=np.max([np.abs(resample_poly(mix[i],4,1)).reshape(-1,4).max(1)[:N] for i in range(2)],0); r=np.minimum(1,c/np.maximum(pk,1e-9))
from scipy.ndimage import minimum_filter1d,uniform_filter1d
L=int(.006*SR); r=uniform_filter1d(minimum_filter1d(r,2*L),L); mix*=r
print('limited',round(100*np.mean(r<.999),2),'% min gain dB',round(20*np.log10(r.min()),2)); print('voice',round(lufs(vo.mean(0)),1),'bed (ducked)',round(lufs((bed*fade).mean(0)),1),'fx',round(lufs(fx.mean(0)),1),'peak',round(20*np.log10(np.abs(mix).max()),2))
w=wave.open('out/mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T+rng.uniform(-.5,.5,mix.T.shape)/32768,-1,1)*32767).astype('<i2').tobytes()); w.close()

m=mix.mean(0); print('line loudness',' '.join(f"{k}:{loud(m[int(t*SR):int(t*SR)+int(AL[k]['dur']*SR)]):.1f}" for k,t in TL['vo'].items()))
for a,b in ((4.05,4.5),(9.4,12.9),(18.4,22.6),(67.3,73.6),(77.3,79.1),(88.9,92)): print('between',a,b,round(lufs(m[int(a*SR):int(b*SR)]),1))
