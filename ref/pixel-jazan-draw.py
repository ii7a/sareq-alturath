from PIL import Image, ImageDraw
import math, random
W,H=320,180
R='#C0272D';B='#2346A8';Y='#E3B02A';G='#1F7A45';P='#F3EEE6';K='#1B1B1B';KH='#C49A62'
SKY=['#2f6fd0','#3a80da','#4b92e3','#62a6ec','#7fb9f2','#a3d0f7']
def scene():
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im); px=im.load()
    hz=118
    for y in range(hz):
        b=y/hz*6; i=min(5,int(b)); f=b-i
        for x in range(W):
            c=SKY[i]
            if f>.7 and i<5 and (x+y)%2==0: c=SKY[i+1]
            d.point((x,y),c)
    def disc(x,y,r,c):
        for dy in range(-r,r+1):
            w=int(math.sqrt(r*r-dy*dy)); d.line((x-w,y+dy,x+w,y+dy),fill=c)
    # sun
    disc(270,26,9,'#ffe066')
    # clouds
    for cx,cy,s in [(60,30,1),(150,20,.8),(215,44,.7)]:
        for dx,dy,r in [(0,0,6),(7,1,5),(-7,2,4),(13,3,3),(-12,3,3)]:
            disc(int(cx+dx*s),int(cy+dy*s+2),max(1,int(r*s)),'#d6e9fb')
        for dx,dy,r in [(0,0,6),(7,1,5),(-7,2,4),(13,3,3),(-12,3,3)]:
            disc(int(cx+dx*s),int(cy+dy*s),max(1,int(r*s)),'#ffffff')
    # far mountains (Fayfa)
    for x in range(W):
        yy=int(96+math.sin(x*.035+1)*10+math.sin(x*.011)*8)
        d.line((x,yy,x,hz),fill='#6f9c8e'); d.point((x,yy),'#8fb8a9')
    for x in range(W):
        yy=int(108+math.sin(x*.05+.4)*5+math.sin(x*.02+2)*4)
        d.line((x,yy,x,hz+4),fill='#3f8a4a'); d.point((x,yy),'#5aa35a')
    for i,c in enumerate(['#4f9a4c','#5aa352','#66ab58','#73b35e','#d2b07a']):
        d.rectangle((0,118+i*7,W,125+i*7),fill=c)
    d.rectangle((0,146,W,150),fill='#d2b07a')
    # ground
    gr=['#c8a26a','#b89058','#a7804a','#96713f']
    for i,c in enumerate(gr): d.rectangle((0,150+i*8,W,158+i*8),fill=c)
    d.line((0,150,W,150),fill=K)
    rnd=random.Random(4)
    for _ in range(260):
        x=rnd.randrange(W);y=rnd.randrange(152,H); d.point((x,y),rnd.choice(['#d8b47c','#8a6738']))
    # palm
    def palm(x,base,h):
        for k in range(h):
            c='#7a4e2d' if (k//3)%2 else '#8e5e36'
            d.line((x-1,base-k,x+1,base-k),fill=c)
        top=base-h
        for ang in [-150,-120,-60,-30,-90,-170,-10]:
            a=math.radians(ang)
            for t in range(16):
                xx=int(x+math.cos(a)*t); yy=int(top+math.sin(a)*t*0.7+t*t*0.03)
                d.point((xx,yy),G); d.point((xx,yy+1),'#155c33')
        disc(x,top,2,'#155c33')
    palm(18,150,42); palm(300,150,36)
    # houses
    def tri_band(x0,x1,y):
        d.line((x0,y+5,x1,y+5),fill=K)
        cols=[R,B,Y,G]; i=0
        for x in range(x0,x1-5,6):
            c=cols[i%4]; i+=1
            d.polygon([(x,y+5),(x+5,y+5),(x+2.5,y)],fill=c,outline=K)
    def house(x,w,h,door,win=True):
        top=150-h
        d.rectangle((x,top,x+w,150),fill=P,outline=K)
        d.rectangle((x-2,top-3,x+w+2,top),fill=P,outline=K)
        # crenels
        for cx in range(x-1,x+w+1,6):
            d.rectangle((cx,top-6,cx+2,top-3),fill=P,outline=K)
        tri_band(x+2,x+w-1,top+3)
        dw=10; dx=x+w//2-dw//2
        d.rectangle((dx-2,150-20,dx+dw+2,150),fill=Y,outline=K)
        d.rectangle((dx,150-18,dx+dw,150),fill=door,outline=K)
        d.line((dx+dw//2,150-18,dx+dw//2,150),fill=K)
        if win:
            for wx in [x+5, x+w-12]:
                if wx+7<dx-2 or wx>dx+dw+2:
                    d.rectangle((wx,top+14,wx+7,top+22),fill=KH,outline=K)
                    d.line((wx,top+18,wx+7,top+18),fill=K)
        # wall pattern: diamonds band near bottom
        for vx in range(x+3,x+w-3,5):
            if not (dx-3<vx<dx+dw+3):
                d.polygon([(vx,140),(vx+2,138),(vx+4,140),(vx+2,142)],fill=[R,B,G,Y][(vx//5)%4],outline=K)
    house(34,40,46,B); house(80,30,58,R); house(150,44,40,G); house(232,46,52,B)
    # market shade
    mx=114
    for px_ in [mx,mx+30]: d.rectangle((px_,122,px_+1,150),fill='#7a4e2d')
    d.rectangle((mx-2,116,mx+33,122),fill=R,outline=K)
    for x in range(mx-2,mx+31,5):
        d.polygon([(x,122),(x+5,122),(x+2.5,127)],fill=Y,outline=K)
    d.rectangle((mx+2,138,mx+29,142),fill=KH,outline=K); d.rectangle((mx+4,142,mx+6,150),fill='#7a4e2d'); d.rectangle((mx+25,142,mx+27,150),fill='#7a4e2d')
    # clay jars (hawasi)
    for jx in [mx+8,mx+16]:
        disc(jx,134,4,'#b5653a'); d.rectangle((jx-2,128,jx+2,130),fill='#8f4a28')
    # fire + pot near right house
    fx=210
    d.polygon([(fx,150),(fx+4,140),(fx+8,150)],fill=Y,outline=K); d.polygon([(fx+2,150),(fx+4,145),(fx+6,150)],fill=R)
    for k in range(3): d.rectangle((fx-4+k*5,149,fx-1+k*5,151),fill='#6b4226')
    # hero
    hx=60
    d.rectangle((hx,136,hx+5,150),fill='#ffffff',outline=K)  # thobe
    d.rectangle((hx+1,130,hx+4,135),fill='#c68a5a',outline=K)
    d.rectangle((hx,128,hx+5,131),fill='#ffffff',outline=K)
    d.line((hx,129,hx+5,129),fill=R)
    return im
c=scene()
g=c.convert('L').convert('RGB')
S=3
c2=c.resize((W*S,H*S),Image.NEAREST); g2=g.resize((W*S,H*S),Image.NEAREST)
out=Image.new('RGB',(W*S,H*S*2+12),'#222'); out.paste(g2,(0,0)); out.paste(c2,(0,H*S+12))
out.save('pixel-jazan.png')
