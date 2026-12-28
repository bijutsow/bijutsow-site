# The camera of the render starts its push-in abruptly at frame 310. Its path is measured on the two lower pieces, rounded off, and the small difference is saved.
import numpy as np; from cam import track
A,B=286,349
R=track('hero_v6.mp4',A,B,lambda i:(480,720,1400,1000)); c0=np.array([940.,860.])
logS=np.zeros(B-A); u=np.zeros((B-A,2)); u[0]=c0
for n,(i,s,dx,dy) in enumerate(R,1): k=1+s/100; logS[n]=logS[n-1]+np.log(k); u[n]=c0+k*(u[n-1]-c0)+(dx,dy)
v=np.column_stack([logS,u]); pad=40; t=np.arange(-pad,len(v)+pad)
w=np.column_stack([np.interp(t,range(len(v)),v[:,j]) for j in range(3)])
for j in range(3):                                            # carry the ends on in a straight line, so only the kink changes
    a=np.polyfit(range(8),v[:8,j],1)[0]; b=np.polyfit(range(8),v[-8:,j],1)[0]; w[:pad,j]=v[0,j]+a*t[:pad]; w[-pad:,j]=v[-1,j]+b*(t[-pad:]-len(v)+1)
g=np.exp(-.5*(np.arange(-30,31)/9)**2); g/=g.sum(); w=np.column_stack([np.convolve(w[:,j],g,'same') for j in range(3)])[pad:-pad]
x=np.clip(np.minimum(np.arange(len(v))/10,(len(v)-1-np.arange(len(v)))/18),0,1); x=(x*x*(3-2*x))[:,None]; d=(w-v)*x
print('largest shift px',np.abs(d[:,1:]).max(0).round(1),'zoom %',(np.abs(d[:,0]).max()*100).round(2))
np.savez('steady.npz',a=A,k=np.exp(d[:,0]),u=v[:,1:],n=v[:,1:]+d[:,1:])
