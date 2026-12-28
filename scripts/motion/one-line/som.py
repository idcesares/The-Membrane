# Som original do filme, sintetizado do zero. python3 som.py saida.wav
import json, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
E=json.load(open('eventos.json')); T=E['T']; SR=48000; D=T['fim']; N=int(D*SR); R=np.random.default_rng(28)
seco=np.zeros((N+SR*4,2)); molh=np.zeros((N+SR*4,2))
nt=lambda n:440*2**((n-69)/12)                     # nota MIDI para Hz
def poe(s,t,g=1,pan=.5,mol=.3):
    i=int(t*SR); s=np.asarray(s)
    if s.ndim==1: s=np.stack([s*np.cos(pan*np.pi/2),s*np.sin(pan*np.pi/2)],1)
    if i<0: s=s[-i:]; i=0
    s=s[:len(seco)-i]; seco[i:i+len(s)]+=s*g; molh[i:i+len(s)]+=s*g*mol
tt=lambda d:np.arange(int(d*SR))/SR
def filt(s,f,tipo='low',o=2): return sosfilt(butter(o,np.clip(np.asarray(f)/(SR/2),1e-4,.99),tipo,output='sos'),s,axis=0)
def marimba(n,d=1.6,br=.5):                         # madeira macia
    x=tt(d); f=nt(n); a=np.minimum(x/.003,1)
    return a*(np.sin(2*np.pi*f*x)*np.exp(-x*3.2)+br*.35*np.sin(2*np.pi*f*3.93*x)*np.exp(-x*13)+br*.12*np.sin(2*np.pi*f*9.2*x)*np.exp(-x*30))*np.minimum(1,(d-x)/.05)
def piano(n,d=5):                                   # corda suave, parciais levemente esticados
    x=tt(d); f=nt(n); s=0
    for k in range(1,9): s=s+np.sin(2*np.pi*f*k*np.sqrt(1+.00035*k*k)*x+k)*np.exp(-x*(.55+.42*k))/k**1.55
    return s*np.minimum(x/.006,1)*np.minimum(1,(d-x)/.4)*.6
def manto(ns,d,at=1.,so=1.5,corte=900):             # acorde sustentado
    x=tt(d); o=np.zeros((len(x),2))
    for n in ns:
        for c,de in ((0,-.05),(1,.06),(0,.02),(1,-.03)):
            f=nt(n+de); fase=R.uniform(0,6.28); o[:,c]+=sum(np.sin(2*np.pi*f*k*x+fase*k)/k**1.7 for k in range(1,6))
    env=np.clip(x/at,0,1)**1.5*np.clip((d-x)/so,0,1)**1.3; o*=env[:,None]*(1+.08*np.sin(2*np.pi*.23*x))[:,None]
    return filt(o,corte)/len(ns)*.5
def ruido(d): return R.standard_normal((int(d*SR),2))
def sopro(d,f0,f1,curva=1.,o=2,q=1.1):              # ruído com banda que anda
    s=ruido(d); n=len(s); out=np.zeros_like(s); B=2048; h=B//2; w=np.hanning(B)[:,None]
    fr=np.fft.rfftfreq(B,1/SR)[:,None]
    for i in range(0,n-B,h):
        f=f0*(f1/f0)**((i/n)**curva); H=np.exp(-(np.log2(np.maximum(fr,1)/f)/q)**2); out[i:i+B]+=np.fft.irfft(np.fft.rfft(s[i:i+B]*w,axis=0)*H,axis=0)
    return out
def gota(f,d=.35,sobe=1.7):                         # pingo
    x=tt(d); fi=f*(1+(sobe-1)*(1-np.exp(-x*22))); return np.sin(2*np.pi*np.cumsum(fi)/SR)*np.exp(-x*17)*np.minimum(x/.002,1)
def pele(f,d=.7,m=1.):                              # membrana de tambor
    x=tt(d); fi=f*(1+.55*np.exp(-x*26)); return (np.sin(2*np.pi*np.cumsum(fi)/SR)*np.exp(-x*7)+.4*np.sin(2*np.pi*np.cumsum(fi*1.59)/SR)*np.exp(-x*13)+.2*m*np.sin(2*np.pi*np.cumsum(fi*2.14)/SR)*np.exp(-x*20))*np.minimum(x/.003,1)
px=lambda x:float(np.clip(x/1080,.08,.92))
m0=T['mar0']
# 1. a pergunta e o ponto
poe(piano(74,4),.03,.16,.45,.6); poe(gota(520,.25,1.3),T['solta'],.10,.62,.4); poe(marimba(81,.9),T['quica'],.22,.66,.4)
for i,n in enumerate([78,76,74]): poe(marimba(n,.6,.2),T['quica']+.32+i*.17,.07,.7+.05*i,.4)
poe(gota(250,.6,1.9),m0,.42,.84,.5); poe(pele(74,.9,.2),m0,.3,.7,.4)
# 2. o mar e o sol: ré maior com nona
d=T['mem1']-m0+.6; x=tt(d); s=filt(ruido(d),[180,1500],'band',1); lfo=.55+.45*np.sin(2*np.pi*.21*x-1.3); poe(s*(np.clip(x/1.4,0,1)*np.clip((d-x)/1.6,0,1)*lfo)[:,None],m0,.06,mol=.25)
poe(manto([38,50,57,62,66],4.9,1.3,1.6,1100),T['enche0']-.15,.34,mol=.5); poe(manto([64,69,74],3.6,1.2,1.6,1800),T['enche0']+.6,.15,mol=.7)
for i,n in enumerate([62,66,69,74,76]): poe(piano(n,5),T['enche0']+.12+i*.19,.13,.35+.07*i,.6)
# 3. a membrana sobe
s=sopro(2.3,240,1500,.8); x=tt(len(s)/SR); poe(s*(np.sin(np.pi*np.clip(x/2.3,0,1))**1.6)[:,None],T['mem0']-.05,.20,mol=.4)
poe(pele(55,1.6,0),T['mem0']+1.05,.34,.5,.5)
# 4. chuva: si menor; cada gota soa quando bate
dd=T['iris0']-T['quebra0']; x=tt(dd); s=filt(ruido(dd),[1800,7000],'band',1); poe(s*(np.clip(x/1.2,0,1)*np.clip((dd-x)/.12,0,1))[:,None],T['quebra0'],.02,mol=.4)
esc=[71,74,76,78,81,83,86,88]
for e in E['gotas']:
    r=R.random(); g=.028*min(1.4,e['k'])*(1.5 if e['arco'] else .8)
    if e['arco'] and (r>.38 or e['k']<.75): continue
    if e['arco']: poe(marimba(R.choice(esc)+(12 if r<.1 else 0),.35,.9),e['t'],g*.8,px(e['x']),.5)
    elif r<.5: poe(gota(R.uniform(900,2600),.09,1.5),e['t'],g*.8,px(e['x']),.35)
poe(manto([35,47,54,62,66],T['iris0']-7.3,1.4,1.1,700),7.3,.32,mol=.5)
for i,n in enumerate([59,66,69,74]): poe(piano(n,5),T['cabo0']+.25+i*.2,.13,.6-.08*i,.6)
for t,n in ((T['leg1'],78),(T['leg2'],76),(T['leg2']+.3,74)): poe(piano(n,4),t+.1,.10,.4,.7)
# 5. a câmera sobe
s=sopro(1.7,1800,320,1.); x=tt(len(s)/SR); poe(s*(np.sin(np.pi*np.clip(x/1.7,0,1))**2)[:,None],T['orb0']-.05,.13,mol=.6)
poe(manto([43,55,62,67,71],2.2,.8,.3,900),T['orb0']+.5,.26,mol=.5)
x=tt(.5); poe(np.sin(2*np.pi*np.cumsum(900*np.exp(-x*2.6))/SR)*(x/.5)**2*np.minimum(1,(.5-x)/.01),T['iris0']-.5,.05,.4,.5)
# 6. a gota abre o lado claro
poe(gota(190,.9,2.1),T['iris0'],.5,.4,.6); poe(pele(49,1.6,.2),T['iris0'],.5,.45,.5)
poe(manto([38,50,57,64,66,69],5.6,.5,2.2,1500),T['iris0']+.02,.34,mol=.6)
for i,n in enumerate([62,69,74,78,81]): poe(piano(n,5),T['iris0']+.05+i*.09,.12,.3+.09*i,.7)
penta=[62,64,66,69,71,74,76,78,81,83,86]
for l in E['letras']: poe(marimba(penta[int(np.clip((830-l['y'])/360*10,0,10))],.8,.3),l['t']+.05,.046,px(l['x']),.45)
for i in range(12): poe(marimba(penta[10-i%11],.4,.2),T['bar0']-.2+i*.035,.03,.3+.03*i,.6)
# 7. a frase, depois o mapa
for i,n in enumerate([(57,66),(59,67),(62,69)]):
    for k in n: poe(piano(k,4),T['bar1']-.2+i*.14,.13,.4+.05*i,.5)
poe(manto([43,50,59,62],3.3,1.0,1.2,900),T['bar1']-.4,.22,mol=.5)
for i in range(16): poe(marimba(74+[0,2,5,7][i%4],.12,1.),T['mapa0']+.1+i*.075,.045,.15+.045*i,.1)
poe(marimba(81,.7),T['mapa0']+.1+.62,.12,.4,.3); poe(marimba(81,.5),T['mapa0']+1.0,.05,.4,.3)
poe(manto([45,52,57,64],3.2,.8,.5,650),T['mapa1']-.5,.18,mol=.4)
poe(piano(69,3),T['leg3']+.1,.09,.4,.5); poe(piano(64,3),T['leg3']+.35,.09,.45,.5)
# a membrana do mapa cede
poe(pele(98,.6),T['toque1'],.30,.38,.3); poe(pele(110,.7),T['toque2'],.38,.38,.35); poe(pele(82,1.1),T['entra']+.05,.5,.38,.5)
poe(gota(330,.6,2.0),T['entra']+.25,.32,.38,.6)
# 8. o desenho guarda
poe(manto([43,50,59,62,66,69],3.4,.7,1.3,1700),T['dentro'],.36,mol=.6)
for i,n in enumerate([55,62,66,71,74,78]): poe(piano(n,5),T['dentro']+.03+i*.12,.13,.35+.05*i,.7)
s=sopro(1.25,2600,260,1.); x=tt(len(s)/SR); poe(s*((x/1.25)**2.2*np.minimum(1,(1.25-x)/.06))[:,None],T['suga0'],.20,mol=.4)
poe(gota(210,.6,.6),T['suga1']-.05,.30,.4,.5)
# 9. o mesmo arco, três vezes: sol, chuva, nome
def acorde(t,g,ns,ps): poe(pele(ns[0]*0+52,1.3,.1),t,.36,.5,.5); poe(manto(ns,2.2,.25,1.0,1500),t,g,mol=.6); [poe(piano(n,6),t+.02+i*.03,.13,.3+.08*i,.7) for i,n in enumerate(ps)]
poe(marimba(78,1.2),T['arco1']-.1,.14,.5,.6)
acorde(T['p1'],.30,[38,50,57,62,66],[62,66,69,76]); acorde(T['p2'],.30,[35,47,54,62,66],[59,66,71,74])
for e in E['gotas']:
    if 9.2<e['t']<10.6 and R.random()<.5: poe(marimba(R.choice(esc),.3,.9),e['t']-9.2+T['p2'],.022,px(e['x']),.5)
poe(pele(49,2,.1),T['p3'],.46,.5,.5); poe(manto([38,50,57,62,66,69],3.6,.35,2.6,1500),T['p3'],.36,mol=.7)
for i,n in enumerate([50,57,62,66,69,74,78]): poe(piano(n,7),T['p3']+.02+i*.045,.15,.25+.08*i,.8)
poe(piano(86,4),T['p3']+1.15,.09,.55,.9)
# sala
d=2.8; x=tt(d); ir=R.standard_normal((len(x),2))*np.exp(-x*2.4)[:,None]; ir=filt(ir,[160,5200],'band',1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(molh[:,c],ir[:,c]) for c in (0,1)],1)[:len(seco)]
m=filt(seco+rev*.75,35,'high')[:N]
fim=np.ones(N); k=int(1.1*SR); fim[-k:]=np.linspace(1,0,k)**1.5; m*=fim[:,None]
m=np.tanh(m/np.percentile(np.abs(m),99.95)*.75); m*=10**(-4.5/20)/np.abs(m).max()
wavfile.write(sys.argv[1],SR,(m*32767).astype(np.int16)); print('pico',np.abs(m).max())
