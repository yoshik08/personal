"""Everything the cartridge shows: three layers of 512x160, one palette, a fox and a coin."""
import random, math, struct
from PIL import Image, ImageDraw
random.seed(7); W,H=512,160
C=dict(n=(22,16,58),sky=[(22,16,58),(38,24,84),(62,32,108),(98,42,126),(142,56,132),(190,78,126),(228,110,112),(246,154,108),(252,198,126)],moon=(255,240,200),moon2=(244,214,168),star=(255,236,210),m1=(76,40,112),m2=(58,30,96),snow=(170,96,150),h1=(44,26,80),h2=(34,22,68),t=(24,18,56),t2=(34,28,72),win=(255,204,96),g=(38,120,92),g2=(60,168,104),g3=(120,212,116),d=(66,38,62),d2=(88,52,72),d3=(48,28,52),fl=(255,120,150),fl2=(255,228,120),wood=(120,76,80))
def wave(x,parts): return sum(a*math.sin(2*math.pi*k*x/W+p) for a,k,p in parts)
far=Image.new('RGB',(W,H)); d=ImageDraw.Draw(far); n=len(C['sky'])
for y in range(H):
    v=min(n-1.001,y/118*(n-1)); i=int(v); f=v-i
    for x in range(W): far.putpixel((x,y),C['sky'][min(n-1,i+(1 if f>[[.2,.7],[.95,.45]][y%2][x%2] else 0))])
for _ in range(70):
    x,y=random.randrange(W),random.randrange(58); far.putpixel((x,y),C['star'])
for cx in (150,406): d.ellipse([cx-19,22,cx+19,60],fill=C['moon']); [d.ellipse([cx+a-r,41+b-r,cx+a+r,41+b+r],fill=C['moon2']) for a,b,r in((-7,-6,4),(6,5,5),(4,-9,2),(-8,8,2))]
for x in range(W):
    y=int(92+wave(x,[(13,3,0),(7,7,1.2),(3,17,2)])); d.line([x,y,x,H],fill=C['m1'])
    if y<86: d.line([x,y,x,y+int(3+abs(wave(x,[(3,40,0)])))],fill=C['snow'])
    y=int(108+wave(x,[(9,4,2),(5,9,.3)])); d.line([x,y,x,H],fill=C['m2'])
KEY=(255,0,255)
mid=Image.new('RGB',(W,H),KEY); d=ImageDraw.Draw(mid)
for x in range(W): d.line([x,int(118+wave(x,[(7,2,.5),(3,5,1)])),x,H],fill=C['h1'])
def pine(x,y,h,c):
    d.rectangle([x-1,y-6,x+1,y+6],fill=c)
    for k in range(4):
        w=int(h*.34*(1-k*.2)); b=y-4-k*h*.2; d.polygon([(x-w,b),(x+w,b),(x,b-h*.36)],fill=c)
for i in range(34):
    x=int(i*15.06+random.randrange(6)); y=int(122+wave(x,[(7,2,.5),(3,5,1)])); pine(x,y,random.randrange(26,46),C['t2'] if i%3 else C['t'])
for x in (70,330):
    y=int(120+wave(x,[(7,2,.5),(3,5,1)])); d.rectangle([x-13,y-16,x+13,y+6],fill=C['t']); d.polygon([(x-17,y-16),(x+17,y-16),(x,y-30)],fill=C['h2']); d.rectangle([x-8,y-11,x-3,y-5],fill=C['win']); d.rectangle([x+3,y-11,x+8,y-5],fill=C['win'])
near=Image.new('RGB',(W,H),KEY); d=ImageDraw.Draw(near); G=136
d.rectangle([0,G,W,H],fill=C['d']); d.rectangle([0,G,W,G+3],fill=C['g2']); d.rectangle([0,G+4,W,G+6],fill=C['g'])
for t in range(64):
    x=t*8; s=t%8
    for a,b in((1,9),(5,15),(3,20)): d.rectangle([x+(a+s*3)%7,G+b,x+(a+s*3)%7+1,G+b],fill=C['d2'] if (s+b)%2 else C['d3'])
    for k in range(3): xx=x+(k*3+s)%8; d.line([xx,G-2-(k+s)%2,xx,G],fill=C['g3'])
    for k in range(2): xx=x+(k*4+1+s)%8; d.line([xx,G+7,xx,G+8+(s+k)%3],fill=C['g'])
    if s in(2,5): d.line([x+4,G-6,x+4,G],fill=C['g']); d.rectangle([x+3,G-8,x+5,G-6],fill=C['fl'] if s==2 else C['fl2'])
for x in (40,168,296,424):
    d.rectangle([x,G-30,x+1,G],fill=C['wood']); d.rectangle([x-3,G-38,x+4,G-30],fill=C['wood']); d.rectangle([x-2,G-37,x+3,G-31],fill=C['win'])
for a in range(6): xx=228+a*8; d.rectangle([xx+2,G-11,xx+4,G],fill=C['wood']); d.rectangle([xx,G-8,xx+7,G-7],fill=C['wood'])
FOX=["""
................
...........o..o.
...........oo.oo
...........ooooo
...........okook
.oo........oowwn
oooo...oooooowww
owooo.oooooooow.
.wwooooooooooo..
..wwoooooooooo..
.....ooowwoooo..
.....ooo..ooo...
.....oo....oo...
.....b......b...
................
................""","""
................
...........o..o.
...........oo.oo
...........ooooo
oo.........okook
ooo........oowwn
woooo..oooooowww
.wwoo.oooooooow.
..wwoooooooooo..
....oooooooooo..
.....ooowwoooo..
....ooo....ooo..
...oo.......oo..
...b.........b..
................
................"""]
JUMP="""
...........o..o.
...........oo.oo
...........ooooo
oo.........okook
oooo.......oowwn
.woooooooooooww.
..wwooooooooooo.
....oooooooooo..
...ooooowwooooo.
..oo........ooo.
.b............b.
................
................
................
................
................"""
COIN="""
.....yyyyyy.....
...yyYYYYYYyy...
..yYYYYYYYYYYy..
..yYYwYYYYYYYy..
.yYYwwYYYYYYYYy.
.yYYwYYYYYYYYYy.
.yYYwYYYYYYYYYy.
.yYYwYYYYYYYYYy.
.yYYYYYYYYYYYYy.
..yYYYYYYYYYYy..
..yYYYYYYYYYYy..
...yyYYYYYYyy...
.....yyyyyy.....
................
................
................"""
SC={'o':(240,126,52),'w':(255,240,220),'k':(30,20,40),'n':(30,20,40),'b':(88,44,40),'y':(196,130,30),'Y':(255,212,84)}
spr=[s.strip('\n').split('\n') for s in (*FOX,JUMP,COIN)]
cols=[]
for im in (far,mid,near):
    for _,c in im.getcolors(99999):
        if c!=KEY and c not in cols: cols.append(c)
assert len(cols)<255,len(cols); idx={c:i+1 for i,c in enumerate(cols)}; idx[KEY]=0
c15=lambda c:(c[0]>>3)|(c[1]>>3)<<5|(c[2]>>3)<<10
pal=[c15(C['n'])]+[c15(c) for c in cols]; pal+=[0]*(256-len(pal)); op=[0]+[c15(c) for c in SC.values()]; oi={k:i+1 for i,k in enumerate(SC)}; op+=[0]*(256-len(op))
tiles=[bytes(64)]; seen={tiles[0]:0}; maps=[]
for im in (near,mid,far):
    px=im.load(); m=[[0]*32 for _ in range(64)]
    for ty in range(20):
        for tx in range(64):
            t=bytes(idx[px[tx*8+x,ty*8+y]] for y in range(8) for x in range(8))
            if t not in seen: seen[t]=len(tiles); tiles.append(t)
            m[(tx//32)*32+ty][tx%32]=seen[t]
    maps.append(b''.join(struct.pack('<32H',*r) for r in m))
print('colours',len(cols),'tiles',len(tiles)); assert len(tiles)<=832
def sp(s):
    s=[r.ljust(16,'.')[:16] for r in s]; return b''.join(bytes(oi.get(s[ty*8+y][tx*8+x],0) for y in range(8) for x in range(8)) for ty in(0,1) for tx in(0,1))
open('pal.bin','wb').write(struct.pack('<512H',*pal,*op)); open('tiles.bin','wb').write(b''.join(tiles)); open('maps.bin','wb').write(b''.join(maps)); open('spr.bin','wb').write(b''.join(sp(s) for s in spr))
