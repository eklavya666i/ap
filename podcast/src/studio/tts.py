"""Voice wrapper around the open Kokoro speech model: text -> phonemes -> audio."""
import os, pathlib, numpy as np, onnxruntime as ort
from misaki import en, espeak
from kokoro_onnx.config import DEFAULT_VOCAB
SR=24000
MODELS=pathlib.Path(os.environ.get('PP_WORK',pathlib.Path.home()/'pp-work'))/'models'
class Voice:
    def __init__(s, threads=2):
        so=ort.SessionOptions(); so.intra_op_num_threads=threads; so.inter_op_num_threads=1
        so.add_session_config_entry('session.intra_op.allow_spinning','1' if threads>1 else '0')
        s.sess=ort.InferenceSession(str(MODELS/'kokoro-v1.0.onnx'),so,providers=['CPUExecutionProvider'])
        s.names=[i.name for i in s.sess.get_inputs()]; s.types={i.name:i.type for i in s.sess.get_inputs()}
        s.voices=np.load(MODELS/'voices-v1.0.bin')
        s.g2p=en.G2P(trf=False,british=False,fallback=espeak.EspeakFallback(british=False))
    def phon(s,text): return s.g2p(text)[0]
    def style(s,voice):
        if isinstance(voice,str):
            parts=[p.split(':') for p in voice.split('+')]
            w=[float(p[1]) if len(p)>1 else 1. for p in parts]; t=sum(w)
            return sum(s.voices[p[0]]*(q/t) for p,q in zip(parts,w))
        return voice
    def raw(s,ph,voice,speed=1.0,row=None):
        ids=[DEFAULT_VOCAB[c] for c in ph if c in DEFAULT_VOCAB]
        assert len(ids)<=508,len(ids)
        st=s.style(voice); r=len(ids) if row is None else row
        feed={}
        for n in s.names:
            if 'style' in n: feed[n]=st[r].astype(np.float32).reshape(1,-1)
            elif 'speed' in n: feed[n]=np.array([speed],dtype=np.float32 if 'float' in s.types[n] else np.int32)
            else: feed[n]=np.array([[0,*ids,0]],dtype=np.int64)
        return s.sess.run(None,feed)[0].reshape(-1)
def trim(x,thr=0.006,pad=0.03):
    """cut leading/trailing near-silence, keep a short pad"""
    w=int(.01*SR); n=len(x)//w; e=np.sqrt((x[:n*w].reshape(n,w)**2).mean(1)); k=np.nonzero(e>thr)[0]
    if not len(k): return x
    a=max(0,k[0]*w-int(pad*SR)); b=min(len(x),(k[-1]+1)*w+int(pad*2*SR)); return x[a:b]
