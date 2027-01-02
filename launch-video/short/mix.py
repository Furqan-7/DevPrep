# Sound for the 30 second cut: voices, an original beat that starts on the reveal, and small effects -> out/mix.wav
# python3 mix.py <voice folder> <python library folder>
import json,sys; sys.path.insert(0,sys.argv[2])
import wave,numpy as np
from scipy.signal import butter,sosfilt,resample_poly,lfilter,fftconvolve
from scipy.ndimage import minimum_filter1d,uniform_filter1d
W=sys.argv[1]; SR=48000; TL=json.load(open('timeline.json')); AL=json.load(open(W+'/align.json')); D=TL['dur']; N=int(D*SR); rng=np.random.default_rng(11); T=np.arange(N)/SR
B=60/112; at=lambda n:9.36+n*B; hz=lambda m:440*2**((m-69)/12); db=lambda x:10**(x/20); tt=lambda l:np.arange(int(l*SR))/SR
def flt(x,f,k,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
bp=lambda x,a,b,o=2:flt(x,[a,b],'band',o); lp=lambda x,f,o=2:flt(x,f,'low',o); hp=lambda x,f,o=2:flt(x,f,'high',o)
def kw(x): # ITU-R BS.1770 weighting at 48 kHz
    x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x); return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x)
def lufs(x):
    x=np.pad(x,(0,max(0,int(1.4*SR)-len(x))))
    y=kw(x); h=int(.1*SR); b=int(.4*SR); p=np.array([np.mean(y[i:i+b]**2) for i in range(0,max(1,len(y)-b),h)])+1e-12; l=-.691+10*np.log10(p); g=l>-70; r=-.691+10*np.log10(p[g].mean())-10; return -.691+10*np.log10(p[g&(l>r)].mean())
def loud(x): # the spoken parts only, so short and long lines end up equally loud
    y=kw(x)**2; h=int(.05*SR); b=int(.3*SR); p=np.array([y[i:i+b].mean() for i in range(0,max(1,len(y)-b),h)])+1e-12; l=-.691+10*np.log10(p); return -.691+10*np.log10(p[l>l.max()-7].mean())
def place(bus,x,t,g=1,pan=0):
    i=int(t*SR); x=x if x.ndim==2 else np.stack([x*np.cos((pan+1)*np.pi/4)*1.414,x*np.sin((pan+1)*np.pi/4)*1.414]); a=max(0,-i); m=min(x.shape[1]-a,N-max(i,0))
    if m>0: bus[:,max(i,0):max(i,0)+m]+=g*x[:,a:a+m]
def room(sec,dark,seed):
    r=np.random.default_rng(seed); t=tt(sec); return np.stack([lp(hp(r.standard_normal(len(t)),220),dark)*np.exp(-6.9*t/sec) for _ in range(2)])/np.sqrt(len(t))*3.2
conv=lambda x,r:np.stack([fftconvolve(x[c],r[c])[:N] for c in range(2)])
def tame(x): # rounds off the sharpest peaks so the limiter at the end has little to do
    y=resample_poly(x,4,1); k=np.sqrt(np.mean(y[np.abs(y)>np.percentile(np.abs(y),60)]**2))*1.35; a=np.abs(y); h=k*.55; y=np.where(a>k,np.sign(y)*(k+h*np.tanh((a-k)/h)),y); return resample_poly(y,1,4)[:len(x)]
# ── voices ──
vo=np.zeros((2,N)); act=np.zeros(N)
for k,t0 in TL['vo'].items():
    w=wave.open(f'{W}/vo/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.,2,1)
    x=hp(x,75 if k[0]=='u' else 95); x=x+.18*bp(x,2600,5200,1)-.10*bp(x,240,420,1); f=int(.008*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    e=np.sqrt(np.maximum(lp(x**2,14,1),0)+1e-9); x*=np.minimum(1,(np.maximum(e,1e-6)/(np.percentile(e,90)*.9))**-.4); x=tame(x); x*=db(-15-loud(x)); place(vo,x,t0); i=int(t0*SR); act[max(0,i-int(.06*SR)):i+len(x)-int(.05*SR)]=1
vo=vo+.06*conv(vo,room(.7,5200,3))*1.5
# ── the beat ──
def kick(): t=tt(.34); return np.sin(2*np.pi*(46*t+ (118-46)/26*(1-np.exp(-26*t))))*np.exp(-t*11)*np.clip(t/.002,0,1)+.12*lp(rng.standard_normal(len(t)),3500)*np.exp(-t*180)
def clap(): t=tt(.2); n=bp(rng.standard_normal(len(t)),1100,3600); return n*(np.exp(-t*26)*.7+sum(np.where(t>=d,np.exp(-(t-d)*240),0) for d in (0,.011,.022))*.6)
def hat(l=60): t=tt(.09); return hp(rng.standard_normal(len(t)),7500,4)*np.exp(-t*l)
def pluck(m,l=.55): t=tt(l); f=hz(m); return lp(sum(np.sin(2*np.pi*f*h*t)/h*np.exp(-t*(5+2.2*h)) for h in range(1,8)),3800)*np.clip(t/.003,0,1)
def bass(m,l): t=tt(l); f=hz(m); return lp(np.tanh(1.6*(np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)+.16*np.sin(6*np.pi*f*t))),900)*np.clip(t/.006,0,1)*np.clip((l-t)/.04,0,1)*np.exp(-t*1.4)
CH=[(0,35,[59,62,66,69]),(4,31,[59,62,67,71]),(8,None,[]),(9,38,[57,62,66,69]),(13,33,[57,61,64,69]),(16,35,[59,62,66,71]),(19,31,[59,62,67,74]),(22,38,[57,62,66,74]),(24,33,[57,61,64,73]),(26,35,[59,62,66,74]),(29,31,[59,62,67,71]),(32,33,[57,61,64,71]),(34,38,[57,62,66,69,74]),(38.5,None,[])]
dr=np.zeros((2,N)); ba=np.zeros((2,N)); pl=np.zeros((2,N)); pad=np.zeros((2,N)); pump=np.ones(N)
chord=lambda n:[c for c in CH if c[0]<=n+1e-6][-1]
for n in range(34):
    _,root,ns=chord(n)
    if root is None: continue # the beat stops for "Again."
    place(dr,kick(),at(n),.72); i=int(at(n)*SR); L=int(.30*SR); pump[i:i+L]=np.minimum(pump[i:i+L],.35+.65*np.linspace(0,1,L)**1.3)
    if n%2: place(dr,clap(),at(n),.20)
    for h,g in ((.5,.17),(.25,.05),(.75,.06)):
        if n>=9 or h==.5: place(dr,hat(38 if h==.5 else 90),at(n+h),g,.25)
    for h,o,l in ((0,0,.42),(.5,0,.2),(.75,12,.2)): place(ba,bass(root+o,l*B*1.9),at(n+h),.34 if o==0 else .2)
    for h,j in ((0,0),(.5,2),(.75,1)) if n%2==0 else ((.25,3),(.5,1),(.75,2)): place(pl,pluck(ns[j%len(ns)]+12),at(n+h),.15,[-.5,.45,-.2,.3][j%4])
for (a,r,ns),(b,_,_) in zip(CH,CH[1:]):
    if not ns: continue
    i0=int(at(a)*SR); i1=min(N,int((at(b)+.25)*SR)); t=np.arange(i1-i0)/SR; L=(i1-i0)/SR; e=np.clip(t/.03,0,1)*np.clip((L-t)/.25,0,1)*(np.exp(-t*.55) if a==34 else 1)
    for j,m in enumerate(ns):
        for d,p in ((-.0024,-.8),(.0021,.8)):
            s=sum(np.sin(2*np.pi*hz(m)*(1+d)*h*t+rng.uniform(0,6))/h**1.4 for h in range(1,6))*e*.05; pad[0,i0:i1]+=s*np.cos((p+1)*np.pi/4); pad[1,i0:i1]+=s*np.sin((p+1)*np.pi/4)
pad=np.stack([lp(hp(c,160),2600) for c in pad]); big=room(1.9,4800,5); pl=pl+.4*conv(pl,big)
# the last chord rings while the address is on screen, and is gone before the film starts again
place(dr,kick(),at(34),1.0); place(ba,bass(38,1.6),at(34),.42)
for j,m in enumerate((62,66,69,74,78)): place(pl,pluck(m+12,1.8),at(34)+j*.03,.15,-.5+j*.25)
bed=dr*.8+(ba*.9+pad*1.0+pl*.95)*pump
# ── effects ──
fx=np.zeros((2,N))
def tickc(f=1900): t=tt(.05); return (np.sin(2*np.pi*f*t)*.5+bp(rng.standard_normal(len(t)),2500,6500)*.6)*np.exp(-t*150)*np.clip(t/.0006,0,1)
def blip(m): t=tt(.32); return (np.sin(2*np.pi*hz(m)*t*(1-.10*t))+.3*np.sin(4*np.pi*hz(m)*t))*np.exp(-t*13)*np.clip(t/.003,0,1)
def thud(): t=tt(.9); return np.sin(2*np.pi*(38*t+70/18*(1-np.exp(-18*t))))*np.exp(-t*5.5)+.25*lp(rng.standard_normal(len(t)),900)*np.exp(-t*16)
def riser(l,lo=400,hi=6500): t=tt(l); return np.stack([bp(rng.standard_normal(len(t)),lo,hi)*(t/l)**3.2 for _ in range(2)])
def chime(ms): o=np.zeros((2,int(1.9*SR))); [o.__iadd__(np.stack([np.pad((np.sin(2*np.pi*hz(m)*tt(1.5))+.2*np.sin(4.01*np.pi*hz(m)*tt(1.5)))*np.exp(-tt(1.5)*4.2)*np.clip(tt(1.5)/.004,0,1),(int(j*.07*SR),o.shape[1]-int(j*.07*SR)-int(1.5*SR)))]*2)) for j,m in enumerate(ms)]; return o
for j in range(20): # an interview clock, until the answer runs out
    t0=1.62+j*B/2
    if t0<6.55: place(fx,tickc(1500 if j%2 else 2000),t0,.060 if j%2 else .085,-.2 if j%2 else .2)
words=[w for w in AL['u1']['words']]
for j,i in enumerate((0,2,4,5)): place(fx,blip(57-2*j),TL['vo']['u1']+words[i][1]+.03,.17)
place(fx,riser(.5),at(0)-.5,.16); place(fx,thud(),at(0),.42); place(fx,thud(),at(5)-.06,.46); place(fx,thud(),at(19),.36); place(fx,thud(),at(34),.30)
for n in (6,): place(fx,tickc(900),at(n),.25)
place(fx,tickc(1300),at(8),.55); place(fx,riser(.34),at(9)-.34,.10); place(fx,riser(.4),at(19)-.4,.10); place(fx,riser(.45),at(29)-.45,.10)
for j in range(5): place(fx,blip(74+2*j),at(19)+.1+j*.105,.07)
place(fx,chime([74,78,81,86]),at(19)+.64,.075)
for j in range(7): place(fx,tickc(1700+60*j),at(22)+.06+j*.11,.09)
for j in range(16): place(fx,tickc(1500+50*j),at(24)+.02+j*.026,.05)
place(fx,chime([81,86]),at(27),.05)
fx=fx+.22*conv(fx,big)
# ── balance ──
g=np.clip(np.convolve(act[::480],np.ones(12)/12,'same'),0,1); duck=np.interp(T,np.arange(len(g))*.01,1-.66*g)
i0,i1=int(at(0)*SR),int(at(34)*SR); bed*=db(-17.5-lufs(bed[:,i0:i1].mean(0))); bed=bed*duck; out=np.clip((D-T)/.55,0,1)
mix=vo+bed*out+fx*out
for _ in range(2): mix*=db(-16.9-lufs(mix.mean(0)))
c=db(-1.6)
for _ in range(2): # look-ahead limiter on 4x peaks
    pk=np.max([np.abs(resample_poly(mix[i],4,1)).reshape(-1,4).max(1)[:N] for i in range(2)],0); r=np.minimum(1,c/np.maximum(pk,1e-9)); L=int(.005*SR); r=uniform_filter1d(minimum_filter1d(r,2*L),L); mix*=r; print('limited',round(100*np.mean(r<.999),1),'% most dB',round(20*np.log10(r.min()),1),[(round(i*.5,1),round(20*np.log10(r[int(i*.5*SR):int((i+1)*.5*SR)].min()),1)) for i in range(int(D*2)) if r[int(i*.5*SR):int((i+1)*.5*SR)].min()<.72])
print('whole',round(lufs(mix.mean(0)),1),'voice',round(lufs(vo.mean(0)),1),'bed',round(lufs((bed*out).mean(0)),1),'peak',round(20*np.log10(np.abs(mix).max()),2))
w=wave.open('out/mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T+rng.uniform(-.5,.5,mix.T.shape)/32768,-1,1)*32767).astype('<i2').tobytes()); w.close()
print('voice over everything else, dB:',' '.join(f"{k}:{lufs(vo[:,int(t*SR):int((t+AL[k]['dur'])*SR)].mean(0))-lufs((bed*out+fx*out)[:,int(t*SR):int((t+AL[k]['dur'])*SR)].mean(0)):.0f}" for k,t in TL['vo'].items()))
