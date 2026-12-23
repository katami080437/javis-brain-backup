import numpy as np
d=np.load("pq.npz");p,q,w=d["pp"],d["qq"],d["w"]
def F(x,deg):
  r,g,b=x.T;o=[np.ones_like(r)]
  for i in range(deg+1):
    for j in range(deg+1-i):
      for k in range(deg+1-i-j):
        if i+j+k: o.append(r**i*g**j*b**k)
  return np.stack(o,1)
def fit(X,Y,W,deg,l):
  A=F(X,deg);R=np.eye(A.shape[1])*l;R[0,0]=0
  return np.linalg.solve((A*W[:,None]).T@A+R,(A*W[:,None]).T@(Y-X))
c1=fit(p,q,w,1,.3)
rng=np.random.default_rng(1);z=rng.random((1500,3));dist=np.sqrt(((z[:,None]-p[None])**2).sum(2)).min(1);z=z[dist>.12]
X=np.r_[p,z,[[0,0,0],[1,1,1]]];Y=np.r_[q,z+F(z,1)@c1,[[0,0,0],[1,1,1]]];W=np.r_[w,np.full(len(z),.15),[20,20]]
c=fit(X,Y,W,3,.01)
e=p+F(p,3)@c-q;print("sai so TB (/255)",np.round(np.average(abs(e),axis=0,weights=w)*255,1),"truoc khi chinh",np.round(np.average(abs(p-q),axis=0,weights=w)*255,1))
n=64;v=np.linspace(0,1,n);B,G,R=np.meshgrid(v,v,v,indexing="ij");g=np.stack([R.ravel(),G.ravel(),B.ravel()],1)
o=np.clip(g+F(g,3)@c,0,1)
open("lutT.cube","w").write("LUT_3D_SIZE 64\n"+"\n".join("%.5f %.5f %.5f"%tuple(x) for x in o)+"\n")
