# Joins the pieces of the stumbled answer, with the awkward gaps between them, into vo/u1.wav
import wave,numpy as np,json
R=24000; out=[]; t=0; marks=[]
for k,gap in (('ua',.10),('ub',.06),('uc',.12),('ud',.22),('uf',0)):
    w=wave.open(f'vo/{k}.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)
    i=np.where(np.abs(a)>260)[0]; a=a[max(0,i[0]-300):i[-1]+900]; a[:200]*=np.linspace(0,1,200); a[-800:]*=np.linspace(1,0,800)
    marks.append((k,round(t,2),round(t+len(a)/R,2))); out+= [a,np.zeros(int(gap*R))]; t+=len(a)/R+gap
a=np.concatenate(out); w=wave.open('vo/u1.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(a.astype('<i2').tobytes()); w.close(); print(marks,round(len(a)/R,2))
