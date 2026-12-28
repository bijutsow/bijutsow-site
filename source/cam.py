import cv2,numpy as np,sys
def track(path,a,b,box):
    c=cv2.VideoCapture(path); c.set(1,a); pg=None; R=[]
    for i in range(a,b):
        ok,f=c.read(); g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)
        if pg is not None:
            m=np.zeros_like(pg); x0,y0,x1,y1=box(i); m[y0:y1,x0:x1]=255
            p=cv2.goodFeaturesToTrack(pg,500,.01,8,mask=m); q,st,_=cv2.calcOpticalFlowPyrLK(pg,g,p,None,winSize=(25,25),maxLevel=4); k=st[:,0]==1
            M,_=cv2.estimateAffinePartial2D(p[k],q[k],ransacReprojThreshold=.7); s=np.hypot(M[0,0],M[1,0]); cx,cy=(x0+x1)/2,(y0+y1)/2; R.append((i,(s-1)*100,M[0,0]*cx+M[0,1]*cy+M[0,2]-cx,M[1,0]*cx+M[1,1]*cy+M[1,2]-cy))
        pg=g
    return np.array(R)
if __name__=='__main__':
    R=track('/mnt/user-data/outputs/site/hero.mp4',262,348,lambda i:(480,720,1400,1000))
    for r in R[::1]: print(int(r[0]),*(f'{v:6.2f}' for v in r[1:]))
