import sys,glob,os
from PIL import Image
d,ids,out,w,c=sys.argv[1],sys.argv[2].split(','),sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
ims=[]
for i in ids:
    f=sorted(glob.glob(f"{d}/{i}*.png"))
    if f:
        m=Image.open(f[0]).convert('RGB'); ims.append(m.resize((w,round(m.height*w/m.width)),Image.LANCZOS))
h=max(m.height for m in ims); r=(len(ims)+c-1)//c
s=Image.new('RGB',(c*(w+8),r*(h+8)),(40,40,40))
for k,m in enumerate(ims): s.paste(m,((k%c)*(w+8),(k//c)*(h+8)))
s.save(out); print(s.size)
