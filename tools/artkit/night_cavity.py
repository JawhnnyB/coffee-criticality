#!/usr/bin/env python3
"""
The refueling cavity on an outage night: two problems and a loop, made from the one approved picture of it.

  python3 tools/artkit/night_cavity.py low-water.jpg     writes reference/night-cameras/repairs/out-f-level.jpg, out-f-wrench.jpg
                                                         and reference/night-cameras/loops/out-2-cavity.mp4

low-water.jpg is Grok Imagine's out-f-level (g/image-originals, 9f1c291). Only its water and bare walls are used: everything outside
the pool is the approved picture's own pixels, so the camera never gives the problem away. Its mast went dry down to the vessel, so
the wet part of the mast is the approved picture's, moved to the new water line.

Sizes come from a true-scale layout (reference/night-cameras/cavity-water.png is where the water is in it, cavity-dry.png the wall
above it): the pool is 7.1 m over the vessel flange, and the low water is 8 ft (2.4 m) down. The NRC's standard tech specs ask for
23 ft over the flange while fuel moves. The wrench is 1.5 m, a stud wrench, and lies on fuel 3.37 m across.
"""
import os
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "reference", "night-cameras")
NORMAL, MASK, DRY = (os.path.join(HERE, p) for p in ("repairs/out-2-cavity.jpg", "cavity-water.png", "cavity-dry.png"))


def read(path):
    return cv2.imread(path).astype(np.float32)


def level(low):
    N, L = read(NORMAL), read(low)
    m=cv2.imread(MASK, 0); n,lab,st,_=cv2.connectedComponentsWithStats(255-m)
    for i in range(1,n):
        if st[i,4]<3000: m[lab==i]=255
    m[380:600,725:790]=np.where(cv2.dilate(m,np.ones((1,61),np.uint8))[380:600,725:790]>0,255,0)   # the mast in front of the water
    M=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3),np.uint8)).astype(np.float32)/255,(0,0),1.6)[...,None]
    out=N*(1-M)+L*M
    # The mast below the new water line: the normal picture's own wet mast, moved to where the lower water puts it.
    W=595.0
    src=np.float32([(738.9,481),(766,481),(775.4,722),(749.2,722)]); dst=np.float32([(741.2,W),(770.6,W),(777.6,757),(745.0,757)])
    H=cv2.getPerspectiveTransform(src,dst); wet=cv2.warpPerspective(N,H,(1792,1008),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    q=np.zeros((1008,1792),np.uint8); P=np.array([(741.2,W),(770.6,W),(777.6,752),(745.0,752)])
    S=16
    cv2.fillConvexPoly(q,np.round(P*S).astype(int),255,cv2.LINE_AA,4)
    cv2.ellipse(q,(762*S,752*S),(int(15.7*S),int(5.0*S)),2,0,360,255,-1,cv2.LINE_AA,4)
    q[:int(W)]=0
    yy,xx=np.mgrid[0:1008,0:1792].astype(np.float32)
    # the water line itself curves round the front of the mast
    cx=756.1; curve=W+4.2*np.sqrt(np.clip(1-((xx-cx)/14.6)**2,0,1))
    qm=cv2.GaussianBlur(q.astype(np.float32)/255,(0,0),.8)*np.clip(yy-curve+.5,0,1)
    t=np.clip((yy-W)/60,0,1)[...,None]                          # just under the surface it still has the water's own colour, not the fuel's
    water=np.array([58,44,20],np.float32)
    wet=wet*(0.78+0.22*t)+water*0.22*(1-t)
    out=out*(1-qm[...,None])+wet*qm[...,None]
    # a thin bright line where the water climbs the steel, and one faint ring
    r=np.hypot((xx-cx)/16.4,(yy-W-0.4)/4.9); front=yy>=W-1.5
    line=np.exp(-((r-1)/.075)**2)*np.where(front,1,.35); ring=np.exp(-((np.hypot((xx-cx)/30,(yy-W-1)/8.6)-1)/.09)**2)*.28
    out+=(line*46+ring*22)[...,None]*np.array([1.0,.86,.62],np.float32)
    out=np.clip(out,0,255).astype(np.uint8)
    return out


def wrench():
    N = read(NORMAL)
    # The floor of the cavity: the flange is 5.3 m across and shows as an ellipse 284 x 196 px round (761, 677).
    PXM=166/3.37; PYM=PXM*.66; LEN=1.55                           # on top of the fuel, which is 3.37 m across: a long-handled stud wrench, to scale
    s=700; w,h=int(LEN*s*1.2),int(.42*s); a=np.zeros((h,w),np.uint8); cy=h//2; x0=int(.1*LEN*s); x1=x0+int(LEN*s)
    cv2.line(a,(x0+90,cy),(x1-95,cy),255,74,cv2.LINE_AA)
    cv2.circle(a,(x0+80,cy),86,255,-1,cv2.LINE_AA); cv2.circle(a,(x0+80,cy),40,0,-1,cv2.LINE_AA)
    cv2.ellipse(a,(x1-75,cy),(100,96),0,0,360,255,-1,cv2.LINE_AA)
    R=cv2.getRotationMatrix2D((x1-75,cy),-15,1); jaw=np.zeros_like(a); cv2.rectangle(jaw,(x1-70,cy-36),(x1+80,cy+36),255,-1); cv2.circle(jaw,(x1-72,cy),36,255,-1); jaw=cv2.warpAffine(jaw,R,(w,h)); a=cv2.subtract(a,jaw)
    d=cv2.GaussianBlur(cv2.distanceTransform((a>127).astype(np.uint8),cv2.DIST_L2,5),(0,0),3); d=np.minimum(d,15)
    gx=cv2.Sobel(d,cv2.CV_32F,1,0,ksize=5)/60; gy=cv2.Sobel(d,cv2.CV_32F,0,1,ksize=5)/60
    lit=np.clip(.62+.30*(gx*.8-gy*.55),.2,1.2); lit[(np.abs(np.arange(h)-cy)<5)&True,:]*=.86      # light from the open vessel, on the right
    rng=np.random.default_rng(4); lit*=1+.10*cv2.GaussianBlur(rng.standard_normal((h,w)).astype(np.float32),(0,0),6)*6
    def place(at,deg):
        t=np.deg2rad(deg); c,z=np.cos(t),np.sin(t); K=np.array([[PXM/s*c,-PXM/s*z,0],[PYM/s*z,PYM/s*c,0]],np.float64); m=K[:,:2]@np.array([w/2,h/2]); K[:,2]=np.array(at)-m; return K
    def draw(at,deg,lift=(4,3)):
        K=place(at,deg); k=4; Kk=K*k; box=(1792*k//4,1008*k//4)   # work on a crop, four times finer
        ox,oy=int(at[0]-70),int(at[1]-60); T=K.copy(); T[:,2]-=(ox,oy); T*=k; W,H=140*k,120*k
        al=cv2.warpAffine(a,T,(W,H),flags=cv2.INTER_AREA); li=cv2.warpAffine(lit.astype(np.float32),T,(W,H),flags=cv2.INTER_LINEAR)
        al=cv2.resize(cv2.GaussianBlur(al,(0,0),2.2),(140,120),interpolation=cv2.INTER_AREA).astype(np.float32)/255; li=cv2.resize(li,(140,120),interpolation=cv2.INTER_AREA)
        rim=np.clip(cv2.GaussianBlur(al,(0,0),1.1)*(1-cv2.erode(al,np.ones((2,2)))) ,0,1)*al
        out=N.copy(); p=out[oy:oy+120,ox:ox+140]
        sh=cv2.GaussianBlur(np.roll(al,(lift[1],-lift[0]),(0,1)),(0,0),1.8)[...,None]; p*=1-.55*sh
        steel=np.array([50,32,13],np.float32)*li[...,None]+np.array([92,58,20],np.float32)*rim[...,None]   # dark against the glow, which comes round its edges
        p[:]=p*(1-al[...,None]*.93)+steel*al[...,None]*.93
        return np.clip(out,0,255).astype(np.uint8)
    return draw((766, 738), 9)


def loop(out):
    N = cv2.imread(NORMAL)
    m=cv2.imread(MASK, 0); n,lab,st,_=cv2.connectedComponentsWithStats(255-m)
    for i in range(1,n):
        if st[i,4]<3000: m[lab==i]=255
    # Water only: not the dry wall above the line, and not the mast until it is wet.
    W=cv2.erode(m,np.ones((9,9),np.uint8)); dry=cv2.imread(DRY, 0); W=cv2.subtract(W,cv2.dilate(dry,np.ones((7,7),np.uint8))); W[:, :]=np.where(np.arange(1008)[:,None]<360,cv2.erode(W,np.ones((5,5),np.uint8)),W)
    n,lab,st,_=cv2.connectedComponentsWithStats((W>0).astype(np.uint8)); W[lab!=1+int(np.argmax(st[1:,4]))]=0    # the pool in front of the bridge only: the far one has a handrail across it
    w,h,F=960,540,192
    M=cv2.GaussianBlur(cv2.resize(W,(w,h),interpolation=cv2.INTER_AREA),(0,0),5).astype(np.float32)/255
    I=cv2.resize(N,(w,h),interpolation=cv2.INTER_AREA); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); rng=np.random.default_rng(7)
    waves=[(rng.uniform(.03,.11)*np.cos(t),rng.uniform(.05,.17)*np.sin(t),rng.integers(1,4)*rng.choice([-1,1]),rng.uniform(0,6.28)) for t in rng.uniform(0,6.28,9)]
    ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','24','-i','-','-c:v','libx264','-preset','slow','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
    base=I.astype(np.float32); glow=np.clip((base[...,0]-base[...,2]-40)/90,0,1)*M
    for f in range(F):
        a=2*np.pi*f/F; dx=np.zeros((h,w),np.float32); dy=dx.copy(); s=dx.copy()
        for kx,ky,q,ph in waves: c=np.cos(kx*xx+ky*yy+q*a+ph).astype(np.float32); dx+=kx*c*3.1; dy+=ky*c*3.1; s+=c
        s/=len(waves); r=cv2.remap(I,xx+dx*M*1.9,yy+dy*M*1.5,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        r*=(1+M*s*.10+glow*.05*np.sin(a*2+.6))[...,None]
        o=np.clip(r,0,255).astype(np.uint8); ff.stdin.write(cv2.cvtColor(o,cv2.COLOR_BGR2RGB).tobytes())
    ff.stdin.close(); ff.wait()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    for name, img in (("out-f-level", level(sys.argv[1])), ("out-f-wrench", wrench())):
        cv2.imwrite(os.path.join(HERE, "repairs", name + ".jpg"), img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    loop(os.path.join(HERE, "loops", "out-2-cavity.mp4"))
