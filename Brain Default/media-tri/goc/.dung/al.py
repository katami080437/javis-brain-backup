import wave,numpy as np
def L(f):
  w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)
a=L('a8.wav');r=L('r8.wav');n=1<<22;A=np.fft.rfft(a,n);c=np.concatenate([[0],np.cumsum(a*a)])
for t in range(0,185,3):
  x=r[t*8000:t*8000+12000]; y=np.fft.irfft(A*np.conj(np.fft.rfft(x,n)),n)[:len(a)-12000]
  e=np.sqrt((c[12000:12000+len(y)]-c[:len(y)])*(x@x)+1e3); z=y/e; i=z.argmax(); print(t,round(i/8000,2),round(z[i],2),end=' | ')
