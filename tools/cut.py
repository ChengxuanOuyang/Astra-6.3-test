from PIL import Image,ImageDraw,ImageFont
import numpy as np,math,wave,subprocess,json,bisect
from functools import lru_cache
scenes=json.load(open('scenes.json'))
data=json.load(open('takes.json'))
marks=data['marks'];frames=data['frames'];times=[r[0] for r in frames]
fps=30;rate=44100;W,H=1440,810
@lru_cache(None)
def font(size,en=False):
 return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if en else '/System/Library/Fonts/STHeiti Medium.ttc',size)
voices=[]
for i in range(10):
 w=wave.open(str(i)+'.wav')
 voices.append(np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')/32768.)
lengths=[math.ceil((len(v)/rate+.76)*fps) for v in voices]
total=sum(lengths);N=total*1470
audio=np.zeros(N);rng=np.random.default_rng(3)
def tone(start,dur,hz,g,decay=4,slide=0):
 i=round(start*rate);t=np.arange(min(N-i,int(rate*dur)))/rate
 audio[i:i+len(t)]+=g*np.sin(2*np.pi*(hz*t+slide*t*t))*np.minimum(t*100,1)*np.exp(-decay*t)
for i in range(int(N/rate*4)):
 t=i/4;f=[146.83,116.54,174.61,130.81][i//8%4]
 if i%2==0:tone(t,.26,82,.072,18,-88)
 if i%8==0:
  for h in [1,1.5,2]:tone(t,2.4,f*h,.023,1.3)
 tone(t,.58,f*[2,3,4,3,4.5,4,2,3][i%8],.021,8)
for i,v in enumerate(voices):
 t=sum(lengths[:i])/fps
 tone(t,.27,880,.046,12);tone(t+.09,.23,1320,.034,14)
 s=int(t*rate);a=np.arange(12500)/rate
 audio[s:s+len(a)]+=.022*np.sin(np.pi*a/.284)*rng.standard_normal(len(a))
 s+=int(.32*rate);audio[s:s+len(v)]+=v*.86/max(abs(v))
audio[-30000:]*=np.linspace(1,0,30000)
with wave.open('mix.wav','wb') as w:
 w.setparams((1,2,rate,0,'NONE','NONE'));w.writeframes((np.clip(audio,-1,1)*32760).astype('<i2').tobytes())
pipe=subprocess.Popen('./ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1440x810 -r 30 -i - -i mix.wav -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart ../outputs/Astra-film.mp4'.split(),stdin=subprocess.PIPE)
def smooth(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
navy='#07142b';red='#ff503f';blue='#6edafa'
def text(d,x,y,s,size=28,c='white',en=False,anchor='mm'):
 d.text((x,y),s,font=font(size,en),anchor=anchor,fill=c,stroke_width=0 if en else 1,stroke_fill=c)
@lru_cache(3)
def read(path):return Image.open(path).convert('RGB')
for i,(number,title,caption) in enumerate(scenes):
 print(i,flush=True)
 for j in range(lengths[i]):
  u=j/lengths[i];k=smooth(u);t=j/fps
  if i==1:
   src=read('frames/%05d.jpg'%[0,21,45,61,73,79,95][int(7*u)])
   x=y=ct=0
  else:
   ms=marks[str(i)]+u*(marks[str(2 if i==0 else i+1)]-marks[str(i)])
   idx=max(0,bisect.bisect_right(times,ms)-1);_,x,y,ct=frames[idx]
   src=read('live/%d.jpg'%(idx+1))
  z,cx,cy=[(1.02+.12*k,720,455),(1.02+.1*k,655,385),(1+.68*smooth((u-.12)*2),720,450),(1.2+.11*k,895-190*smooth((u-.48)*4),620),(1+.07*smooth((u-.2)*2),720,450),(1.16+.16*k,650,570-145*smooth((u-.42)*4)),(1.04+.03*k,775,397),(1.1+.04*k,815,335),(1.25+.22*k,755,340),(1.05,720,450)][i]
  sw=W/z;sh=674/z;l=max(0,min(1440-sw,cx-sw/2));top=max(0,min(900-sh,cy-sh/2))
  if i in [2,5,7,8]:top*=smooth((u-.06)*4)
  im=Image.new('RGB',(W,H),navy)
  im.paste(src.resize((W,674),Image.Resampling.BILINEAR,(l,top,l+sw,top+sh)),(0,54))
  d=ImageDraw.Draw(im)
  if x and i not in [0,1,9]:
   px=(x-l)*z;py=(y-top)*z+54;r=10+30*max(0,1-(ms-ct)/380)
   d.ellipse((px-r,py-r,px+r,py+r),outline=red,width=4)
   d.ellipse((px-4,py-4,px+4,py+4),fill=red)
  if i==9 and u>.29:
   a=smooth((u-.29)*4);im=Image.blend(im,Image.new('RGB',im.size,navy),a);d=ImageDraw.Draw(im)
   if a>.75:
    for n in range(4):
     r=185+60*n+30*k;d.ellipse((720-r,390-r,720+r,390+r),outline='#12345c',width=2)
    text(d,720,262,'P I L O T    /    0 0',24,blue,True)
    text(d,720,378,'ASTRA',128,'white',True)
    text(d,720,500,'github.com/ChengxuanOuyang/Astra-6.3-test',29,blue,True)
  d.rectangle((0,0,W,53),fill=navy);d.rectangle((0,728,W,H),fill=navy)
  text(d,38,28,'ASTRA   /   00',23,'white',True,'lm')
  text(d,720,28,number+'    '+title,23,blue)
  text(d,1400,28,'SYSTEM    +    ONLINE',17,blue,True,'rm')
  text(d,720,766+int(12*(1-smooth(t*6))),caption,34)
  d.rectangle((0,804,int(W*(sum(lengths[:i])+j)/total),810),fill=red)
  if j<11 and i:
   x=int((W+520)*smooth(j/11))-280
   d.polygon([(x-200,H),(x+80,0),(x+225,0),(x-55,H)],fill=red)
   d.polygon([(x-265,H),(x+15,0),(x+56,0),(x-224,H)],fill='white')
  pipe.stdin.write(im.tobytes())
pipe.stdin.close();assert pipe.wait()==0
