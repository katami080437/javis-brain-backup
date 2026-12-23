import subprocess,numpy as np
EQ="format=yuv420p,eq=contrast=1.12:gamma=1.12:saturation=1.12"
S="../C2765.MP4";R="../../TFB030.mp4"
def fr(f,t,vf,w,h):
  d=subprocess.run(["ffmpeg","-v","error","-ss",str(t),"-i",f,"-map","0:v:0","-frames:v","1","-vf",vf+f",scale={w}:{h}:flags=area,format=gbrp,format=rgb24","-f","rawvideo","-"],capture_output=True).stdout
  return np.frombuffer(d,np.uint8).reshape(h,w,3).astype(float)
def samp(im,X,Y):
  x0=np.clip(np.floor(X).astype(int),0,im.shape[1]-2);y0=np.clip(np.floor(Y).astype(int),0,im.shape[0]-2)
  a=np.clip(X-x0,0,1);b=np.clip(Y-y0,0,1)
  if im.ndim==3:a=a[...,None];b=b[...,None]
  return (im[y0,x0]*(1-a)+im[y0,x0+1]*a)*(1-b)+(im[y0+1,x0]*(1-a)+im[y0+1,x0+1]*a)*b
def grad(g): gy,gx=np.gradient(g); return np.hypot(gx,gy)
W,H=270,480
pairs=[(79,90.31,'B'),(81,92.31,'B'),(86,97.31,'W'),(31,23.74,'W'),(84,95.31,'W'),(37,31.28,'K'),(97,123.18,'K'),(129,174.68,'W'),(177,296.71,'B')]
P=[];Q=[]
for rt,st,k in pairs:
  r=fr(R,rt,"null",W,H); s=fr(S,st,EQ,W*2,H*2)  # nguon 2x
  y0,y1=40,290; g=np.log1p(grad(np.log1p(r.mean(2)))*20)[y0:y1]
  gs=np.log1p(grad(np.log1p(samp(s,*[v*2 for v in np.meshgrid(np.arange(W),np.arange(H))]).mean(2)))*20)
  best=(-9,)
  yy,xx=np.mgrid[y0:y1,0:W]
  gz=g-g.mean()
  def sc(z,ox,oy,st_=1):
    X=xx[::st_,::st_]*z+ox;Y=yy[::st_,::st_]*z+oy
    if X.max()>W or Y.max()>H or ox<-1 or oy<-1:return -9
    v=samp(gs,X,Y);v=v-v.mean();u=gz[::st_,::st_];return (u*v).sum()/np.sqrt((u*u).sum()*(v*v).sum()+1e-9)
  for z in np.arange(.5,1.001,.02):
    for ox in np.arange(0,W*(1-z)+1,2):
      for oy in np.arange(0,H*(1-z)+1,2):
        c=sc(z,ox,oy,3)
        if c>best[0]:best=(c,z,ox,oy)
  for d in (1,.5,.25,.12):
    for _ in range(4):
      c0,z,ox,oy=best
      for dz in (-.01*d,0,.01*d):
        for dx in (-d,0,d):
          for dy in (-d,0,d):
            c=sc(z+dz,ox+dx,oy+dy)
            if c>best[0]:best=(c,z+dz,ox+dx,oy+dy)
  c,z,ox,oy=best; print(rt,st,k,"khop %.3f zoom %.3f %.1f %.1f"%(c,1/z,ox,oy),flush=True)
  if c<.6: continue
  yy,xx=np.mgrid[36:305,0:W]; v=samp(s,(xx*z+ox)*2,(yy*z+oy)*2); u=r[36:305]
  m=(grad(u.mean(2))<4)&(grad(v.mean(2))<4)&~((yy<45)&(xx<110))
  if k=='W': m&=~((xx<125)&(yy<200))
  if k=='K': m&=~((xx<170)&(yy<215))
  P.append(v[m]);Q.append(u[m])
P=np.concatenate(P)/255;Q=np.concatenate(Q)/255
b=(P*16).astype(int);key=b[:,0]*400+b[:,1]*20+b[:,2];u,i,n=np.unique(key,return_inverse=True,return_counts=True)
# gop theo o mau, lay trung vi -> loai diem lech
pp=[];qq=[];w=[]
for j in range(len(u)):
  if n[j]<12:continue
  m=i==j;pp.append(P[m].mean(0));qq.append(np.median(Q[m],0));w.append(min(n[j],400)**.5)
pp=np.array(pp);qq=np.array(qq);w=np.array(w);np.savez("pq.npz",pp=pp,qq=qq,w=w);print("o mau",len(pp))
