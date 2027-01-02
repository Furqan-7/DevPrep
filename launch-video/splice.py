# Lists which drawn part supplies each run of frames, so a changed stretch can be redrawn without the whole film.
# python3 splice.py  → out/graph.txt and out/inputs.txt, read by join.sh
import glob,re
N=2766; S=692; src=[None]*N
for i in range(N): k=min(3,i//S); src[i]=(f'out/part{k}.mkv',i-k*S)
for f in sorted(glob.glob('out/fix_*.mkv')):
    import subprocess; a=int(re.findall(r'fix_(\d+)',f)[0]); n=int(subprocess.check_output(['ffprobe','-v','error','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0',f]).decode().strip().strip(','))
    for j in range(n): src[a+j]=(f,j)
runs=[]
for f,j in src:
    if runs and runs[-1][0]==f and runs[-1][2]==j: runs[-1][2]=j+1
    else: runs.append([f,j,j+1])
open('out/inputs.txt','w').write('\n'.join(f for f,_,_ in runs)+'\n')
g=''.join(f'[{i}:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS[v{i}];' for i,(f,a,b) in enumerate(runs))
open('out/graph.txt','w').write(g+''.join(f'[v{i}]' for i in range(len(runs)))+f'concat=n={len(runs)}:v=1:a=0,setpts=N/30/TB,format=yuv420p[v]')
print(len(runs),'runs',sum(b-a for _,a,b in runs),'frames')
