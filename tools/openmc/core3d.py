"""Turn the OpenMC run into the design desk 3D cores (src/game/core3dData.json).

  python3 tools/openmc/core3d.py <game_data.json> <folder that holds gen/>

game_data.json: reference/openmc/ on the branch g/openmc-results (run of 20 December 2026).
gen/:           tools/mcnp/ on the branch c/mcnp-models (core layouts and dimensions).

PWR and BWR maps are averaged over their four quarters: the loading is symmetric, so the 3 % tilt in the raw maps is
Monte Carlo noise. The BWR comes from two longer runs at each blade position (bwr_even.py). Molten salt and pebble maps are corrected for map squares only partly inside the core.
"""
import json,math,os,sys
sys.path.insert(0,sys.argv[2])
from gen import pwr,bwr
d=json.load(open(sys.argv[1])); M=d['maps_and_spectra']; C=d['cases']
def rad(c,t):
    m=M[c][t]; nx=len(m['x'])-1; x0=m['x'][0]; w=m['x'][1]-m['x'][0]
    g=[[0]*nx for _ in range(nx)]; e=[[0]*nx for _ in range(nx)]
    for x,y,z,v,r in m['cells']:
        i=int((x-x0)/w); j=int((y-x0)/w); g[j][i]=v; e[j][i]=r
    return g,e,x0,w,nx
def rot4(g):
    n=len(g); a=[[0]*n for _ in range(n)]
    for j in range(n):
        for i in range(n):
            p=(i,j); s=0
            for _ in range(4): s+=g[p[1]][p[0]]; p=(n-1-p[1],p[0])
            a[j][i]=s/4
    return a
def ax(c,t): return [q[3] for q in sorted(M[c][t]['cells'],key=lambda q:q[2])]
def frac(x,y,w,R):
    n=20; return sum(math.hypot(x+(a+.5)/n*w,y+(b+.5)/n*w)<R for a in range(n) for b in range(n))/n/n
def nz(v):
    m=sum(v)/len(v); return [round(q/m,3) for q in v]
def st(c,label,**k): return dict(label=label,k=round(C[c]['keff'],4),s=round(C[c]['sigma'],5),**k)
O={}
P=pwr.ASSY_PITCH; pos=pwr.core_positions(); load=pwr.loading(); bk=pwr.banks()
S=[]
for f,c in [(0,'hzp_aro')]+[(f/100,'hzp_bankD_%03d'%f) for f in(25,50,75,100)]:
    c='pwr/pwr_core_'+c; g=rot4(rad(c,'mesh_f4')[0])
    S.append(st(c,'%d%% in'%(f*100) if f else 'Rods out',rod=f,r=nz([g[14-r][q] for r,q in pos]),a=nz(ax(c,'mesh_f14'))))
O['pwr']=dict(xy=[[(q-7)*P,(7-r)*P] for r,q in pos],tag=[load[p] for p in pos],rods=[[(q-7)*P,(7-r)*P] for r,q in bk['D']],w=P,h=pwr.H,states=S)
A=bwr.ASSY; cells,b=bwr.core_layout(); b=sorted(b); S=[]
for f,c in [(0,'hot_aro')]+[(f/100,'hot_blades_%03d'%f) for f in(25,50,75,100)]:
    c='bwr/bwr_core_'+c; g,_,x0,w,n=rad(c,'mesh_f4'); g=rot4(g)
    S.append(st(c,'%d%% in'%(f*100) if f else 'Blades out',rod=f,r=nz([g[int(((j+.5)*A-x0)/w)][int(((i+.5)*A-x0)/w)] for i,j in b]),a=nz(ax(c,'mesh_f14'))))
E=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../reference/openmc/bwr_even_map.json')))
for s,e in zip(S,E['states'],strict=True):
    assert round(s['rod']*100)==e['blades']
    s.update(k=round(e['k'],4),s=e['s'],r=nz([e['grid'][int(((j+.5)*A-x0)/w)][int(((i+.5)*A-x0)/w)] for i,j in b]),a=nz(e['axial']))
O['bwr']=dict(xy=[[(i+.5)*A,(j+.5)*A] for i,j in b],rods=[[gx*2*A,gy*2*A] for gx,gy in cells],w=A,h=bwr.H,states=S)
P=5.08;R=70.485;S=[];I=[(i,j) for i in range(-14,15) for j in range(-14,15) if math.hypot(i*P,j*P)<R-1.5 and (i,j) not in[(1,1),(-1,1),(1,-1)]]
for f,c in [(0,'base')]+[(f/100,'rods_%03d'%f) for f in(25,50,75,100)]:
    c='msr/msr_core_'+c; g,_,x0,w,n=rad(c,'mesh_f14')
    def at(i,j):
        v=a=0
        for p in(i+13,i+14):
            for q in(j+13,j+14):
                if 0<=p<28 and 0<=q<28: v+=g[q][p]; a+=frac(x0+p*w,x0+q*w,w,R)
        return v/max(a,.3)
    a=ax(c,'mesh_f24')[3:35]
    S.append(st(c,'%d%% in'%(f*100) if f else 'Rods out',rod=f,r=nz([at(i,j) for i,j in I]),a=nz(a)))
O['msr']=dict(xy=[[round(i*P,2),round(j*P,2)] for i,j in I],rods=[[P,P],[-P,P],[P,-P]],w=P,h=160,states=S)
S=[]
for h,f,c,l in [(h,0,'h%03d'%h,'%d cm'%h) for h in(60,80,100,125,150,175)]+[(175,.5,'h175_rods_050','Rods 50%'),(175,1,'h175_rods_100','Rods 100%')]:
    c='pebble/pebble_core_'+c; g,_,x0,w,n=rad(c,'mesh_f14')
    F=[[frac(x0+i*w,x0+j*w,w,90) for i in range(18)] for j in range(18)]
    # radius profile, area corrected
    N=9; v=[0]*N; q=[0]*N
    for j in range(18):
        for i in range(18):
            k=min(8,int(math.hypot(x0+(i+.5)*w,x0+(j+.5)*w)/10)); v[k]+=g[j][i]; q[k]+=F[j][i]
    p=[v[k]/q[k] for k in range(N)]; m=sum(p[k]*(2*k+1) for k in range(N))/81
    S.append(st(c,l,rod=f,h=h,p=[round(t/m,3) for t in p],a=nz(ax(c,'mesh_f24'))))
O['pebble']=dict(h=175,states=S)
json.dump(O,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/game/core3dData.json'),'w'),separators=(',',':'))
for k,v in O.items():
    for s in v['states']: print(k,s['label'],s['k'],'n',len(s.get('r',s.get('p'))),'min/max',min(s.get('r',s.get('p'))),max(s.get('r',s.get('p'))),'ax',min(s['a']),max(s['a']))
