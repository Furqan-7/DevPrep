# Speaks the lines into vo/. python3 tts.py for all of them, python3 tts.py z01 c02 for some.
# Needs onnxruntime, and the open Kokoro-82M v1.0 model (Apache-2.0) in model/: kokoro.onnx (fp32), af_heart.bin and am_michael.bin.
import json, numpy as np, onnxruntime as ort, sys, wave
V={";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13," ":16,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɡ":92,"ɪ":102,"ŋ":112,"θ":119,"ɹ":123,"ɾ":125,"ʃ":131,"ʧ":133,"ʊ":135,"ʌ":138,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ᵻ":177}
L=json.load(open('phon.json'))
P={ # hand-corrected phonemes
"z02":"wˌɛn dˈɪd ju lˈæst sˈA ən ˈɪntəɹvjˌu ˈænsəɹ ˈWt lˈWd?",
"z03":"Im zˈɑɹə, jʊɹ ˌAˈI ˈɪntəɹvjˌuəɹ.",
"z04":"lˈɛts ɡɛt ju ɹˈɛdi fɔɹ ðə ɹˈiᵊl wˌʌn.",
"z06":"tˈAləɹ ɪt, ðˈɛn sˈA ɪt ˈWt lˈWd.",
"c01":"Id ʧˈɛk wˌɪʧ ˈɪndɛksᵻz ˌWəɹ kwˈɪɹiz ɹˈɪli jˈuz, ðˈɛn dɹˈɑp ðə ɹˈɛst, wˈʌn ət ə tˈIm.",
"c02":"ˈʌm, Id ʤˌʌst, ˈæd ən ˈɪndɛks, ænd hˈOp.",
"c03":"Id mˈɛʒəɹ ɪt fˈɜɹst, ðˈɛn ˈɪndɛks ðə kˈɑləm wi fˈɪltəɹ ˌɑn.",
"z15":"mˌAk ɪt əbˌWt jʊɹ ˈOn pɹˈɑʤˌɛkts.",
"z16":"ju jˈuzd ɹˈɛdɪs ɪn ðæt ʧˈæt ˌæp. wˌʌt hˈæpənz ɪf ɪt ɡˌOz dˈWn?",
"z17":"ju ɪksplˈAnd ðə tɹˈAdˌɔfs klˈɪɹli. nˈɛkst tˈIm, ˈæd ə nˈʌmbəɹ, lˌIk hˌW mˈɛni jˈuzəɹz ju hˈæd, ɔɹ hˌW mˌʌʧ fˈæstəɹ ɪt ɡˈɑt.",
"z18":"ˈAs ði ˈɪntəɹvjˌu, bᵻfˌɔɹ ɪt bɪɡˈɪnz."}
so=ort.SessionOptions(); so.intra_op_num_threads=4
s=ort.InferenceSession('model/kokoro.onnx',so,providers=['CPUExecutionProvider'])
def trim(a,th=0.006,pad=int(.03*24000)):
    i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-pad):i[-1]+pad*3]
only=sys.argv[1:]
for k,(v,sp,t,ph) in L.items():
    if only and k not in only: continue
    ph=P.get(k,ph); miss=[c for c in ph if c not in V]; 
    if miss: print(k,'missing',miss)
    ids=[V[c] for c in ph if c in V]
    sty=np.fromfile(f'model/{v}.bin',np.float32).reshape(-1,256)[len(ids)][None]
    a=s.run(None,{'input_ids':np.array([[0,*ids,0]],np.int64),'style':sty,'speed':np.array([sp],np.float32)})[0][0]
    a=trim(a); a=a/np.abs(a).max()*.85
    w=wave.open(f'vo/{k}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((a*32767).astype(np.int16).tobytes()); w.close()
    print(k,round(len(a)/24000,2),t)
