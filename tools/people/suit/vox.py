# people to solid voxels (half a body, x > 0), and the grid the other steps share
import numpy as np, json, sys
from numba import njit
from scipy import ndimage as nd
S=0.0035; LO=np.array([-0.042,-0.021,-0.21]); N=(218,540,130)   # half body, x>0
def load(id):
    j=json.load(open(f'raw/{id}.json')); p=np.fromfile(f'raw/{id}.pos','f4').reshape(-1,3); i=np.fromfile(f'raw/{id}.idx','u4').reshape(-1,3)
    si=np.fromfile(f'raw/{id}.si','u1').reshape(-1,4); sw=np.fromfile(f'raw/{id}.sw','f4').reshape(-1,4)
    g={x['mat']:i[x['start']//3:(x['start']+x['count'])//3] for x in j['groups']}
    return dict(p=p.astype('f8'),g=g,si=si,sw=sw,WP=np.array(j['WP']),bi={b.replace('Bip01_',''):k for k,b in enumerate(j['bones'])})
@njit(cache=True)
def rays(P,I,D,ax,n):
    a1=(ax+1)%3; a2=(ax+2)%3
    for t in range(len(I)):
        a=P[I[t,0]]; b=P[I[t,1]]; c=P[I[t,2]]
        den=(b[a1]-a[a1])*(c[a2]-a[a2])-(b[a2]-a[a2])*(c[a1]-a[a1])
        if abs(den)<1e-9: continue
        u0=max(0,int(np.ceil(min(a[a1],b[a1],c[a1])))); u1=min(n[a1]-1,int(np.floor(max(a[a1],b[a1],c[a1]))))
        v0=max(0,int(np.ceil(min(a[a2],b[a2],c[a2])))); v1=min(n[a2]-1,int(np.floor(max(a[a2],b[a2],c[a2]))))
        for u in range(u0,u1+1):
            for v in range(v0,v1+1):
                l1=((u-a[a1])*(c[a2]-a[a2])-(v-a[a2])*(c[a1]-a[a1]))/den; l2=((b[a1]-a[a1])*(v-a[a2])-(b[a2]-a[a2])*(u-a[a1]))/den
                if l1<0 or l2<0 or l1+l2>1: continue
                w=a[ax]+l1*(b[ax]-a[ax])+l2*(c[ax]-a[ax]); k=int(np.ceil(w)); k=0 if k<0 else k
                if k>=n[ax]: continue
                q=np.zeros(3,np.int64); q[ax]=k; q[a1]=u; q[a2]=v
                D[q[0],q[1],q[2]]+= -1 if den>0 else 1     # entering where the face looks back along the ray
def solid(m,groups):
    P=(m['p']-LO)/S+np.array([1.3e-4,2.1e-4,1.7e-4]); I=np.concatenate([m['g'][g] for g in groups]).astype('i8'); votes=np.zeros(N,'i1')
    for ax in range(3):
        for flip in (0,1):
            D=np.zeros(N,'i2')
            if flip:
                Q=P.copy(); Q[:,ax]=N[ax]-1-Q[:,ax]; J=I[:,::-1].copy(); rays(Q,J,D,ax,np.array(N)); W=np.flip(np.cumsum(D,axis=ax),ax)
            else: rays(P,I,D,ax,np.array(N)); W=np.cumsum(D,axis=ax)
            votes+=(W>0)
    return votes>=4
def axes(): return [LO[k]+S*np.arange(N[k]) for k in range(3)]
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def pic(vols,file):
    from PIL import Image
    ims=[]
    for v in vols:
        full=np.concatenate([np.flip(v[13:],0),v[12:]],0)      # mirror
        for ax in (2,0):
            for back in ((0,1) if ax==2 else (0,)):
                w=full if not back else np.flip(full,2)
                d=np.argmax(np.flip(w,ax),axis=ax).astype('f4'); hit=w.any(axis=ax); d[~hit]=np.nan
                h=nd.gaussian_filter(np.where(hit,d,60),0.8); gx,gy=np.gradient(h)
                nz=1/np.sqrt(gx**2+gy**2+1); nx=gx*nz; ny=gy*nz
                sh=np.clip(0.25+0.75*(nz*0.7-nx*0.4-ny*0.5*-1*-1),0,1); im=np.where(hit,sh,0.93)
                ims.append(np.flipud(im.T))
    H=max(i.shape[0] for i in ims); Image.fromarray((np.concatenate([np.pad(i,((H-i.shape[0],0),(0,6)),constant_values=.93) for i in ims],1)*255).astype('u1')).save(file)
if __name__=='__main__':
    V=[]
    for id in ('m22','m29','f22','f17'):
        m=load(id); a=solid(m,['body']); h=solid(m,['head']); print(id,a.sum()*S**3*2*1000,h.sum()*S**3*2*1000); np.save(f'raw/{id}_body.npy',a); np.save(f'raw/{id}_head.npy',h); V.append(a|h)
    pic(V,'vox.jpg')
