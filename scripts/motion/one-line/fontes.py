import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from pathlib import Path
AQUI=Path(__file__).resolve().parent
S=str(AQUI/'../../../fonts')+'/'
(AQUI/'fontes').mkdir(exist_ok=True)
def mk(src,axes,out):
    f=TTFont(S+src); print(src,[(a.axisTag,a.minValue,a.maxValue) for a in f['fvar'].axes])
    axes={k:v for k,v in axes.items() if k in [a.axisTag for a in f['fvar'].axes]}
    f=instancer.instantiateVariableFont(f,axes); f.flavor=None; f.save(AQUI/'fontes'/out)
mk('fraunces-latin-opsz-normal.woff2',dict(opsz=144,wght=560),'display.ttf')
mk('fraunces-latin-opsz-italic.woff2',dict(opsz=144,wght=560),'display-it.ttf')
mk('fraunces-latin-opsz-normal.woff2',dict(opsz=72,wght=520),'texto.ttf')
mk('fraunces-latin-opsz-italic.woff2',dict(opsz=60,wght=480),'texto-it.ttf')
mk('instrument-sans-latin-wght-normal.woff2',dict(wght=500),'sans.ttf')
