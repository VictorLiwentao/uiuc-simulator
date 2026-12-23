# skin weights from the people the body was shaped on, normals from the smooth volume, one small file
import numpy as np, sys, json, struct
from vox import *
from scipy.spatial import cKDTree
s=sys.argv[1]; out=sys.argv[2]
P=np.fromfile(f'raw/suit_{s}_s.pos','f4').reshape(-1,3).astype('f8'); I=np.fromfile(f'raw/suit_{s}_s.idx','u4').reshape(-1,3).astype('i8'); n=len(P)
main,legs,head=('m29','m22','m29') if s=='m' else ('f22','f17','f22'); cut=.54 if s=='m' else .95
M,Lg,Hd=load(main),load(legs),load(head); bi=M['bi']; nb=len(M['WP']); W=M['WP']
def dense(m,vs):
    w=np.zeros((len(vs),nb)); 
    for k in range(4): np.add.at(w,(np.arange(len(vs)),m['si'][vs,k]),m['sw'][vs,k])
    return w
pts=[];wts=[]
for m,g,f in ((M,'body',lambda q:q[:,1]>cut),(Lg,'body',lambda q:q[:,1]<=cut),(Hd,'head',lambda q:q[:,1]>-9)):
    vs=np.unique(m['g'][g]); vs=vs[f(m['p'][vs])]; pts.append(m['p'][vs]); wts.append(dense(m,vs))
pts=np.concatenate(pts); wts=np.concatenate(wts); names=json.load(open(f'raw/{main}.json'))['bones']; keep={'Head','Neck'}
core=set('Pelvis Spine Spine1 Spine2 Neck Head'.split())
for i,b in enumerate(names):
    k=b.replace('Bip01_','')
    if b=='Bip01': wts[:,bi['Pelvis']]+=wts[:,i]; wts[:,i]=0
    elif not(k in core or k.startswith(('L_','R_'))): wts[:,bi['Head']]+=wts[:,i]; wts[:,i]=0
d,j=cKDTree(pts).query(P,k=10); w=1/(d+.004)**2; w/=w.sum(1,keepdims=True); K=np.einsum('ij,ijk->ik',w,wts[j])
# even out across the mesh (the cloth's own weights jump at hems); fingers stay their own
E=np.unique(np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1),axis=0); deg=np.bincount(E.ravel(),minlength=n)[:,None]
hw=W[bi['L_Finger2']]; soft=np.clip((np.linalg.norm(P-hw,axis=1)-.09)/.05,0,1)[:,None]*.6
LR=np.arange(nb)
for i,b in enumerate(names):
    if 'Bip01_L_' in b: r=names.index(b.replace('Bip01_L_','Bip01_R_')); LR[i]=r; LR[r]=i
midv=P[:,0]<1e-6
def sym(K): K[midv]=(K[midv]+K[midv][:,LR])/2; return K
sym(K)
for _ in range(5):
    A=np.zeros_like(K); np.add.at(A,E[:,0],K[E[:,1]]); np.add.at(A,E[:,1],K[E[:,0]]); K=sym(K*(1-soft)+A/deg*soft)
far=[i for i,b in enumerate(names) if 'Bip01_R_' in b]; K[:,far]*=1-np.clip((P[:,0]-.01)/.055,0,1)[:,None]; K/=K.sum(1,keepdims=True)   # (the other leg does not pull this one's cloth along)
o=np.argsort(-K,1)[:,:4]; w4=np.take_along_axis(K,o,1)
for v in np.where(midv)[0]: pass
w4/=w4.sum(1,keepdims=True); q=np.round(w4*255).astype(int); q[:,0]+=255-q.sum(1)
V=np.load(f'raw/sdf_{s}.npy'); g=[nd.map_coordinates(nd.gaussian_filter1d(V,1.0,axis=k,order=1),[(P[:,a]-LO[a])/S for a in range(3)],order=1) for k in range(3)]; N=np.stack(g,1); N[midv,0]=0; N/=np.linalg.norm(N,axis=1,keepdims=True)
# how open to the sky each point is (0.5-8 cm out along its normal)
ao=np.zeros(n)
for d,k in ((.012,.35),(.03,.35),(.07,.3)):
    e=P+N*d; ao+=k*np.clip(nd.map_coordinates(V,[(e[:,a]-LO[a])/S for a in range(3)],order=1,mode='nearest')/d,0,1)
ao=np.clip((ao-.35)/.6,0,1); print('ao',np.percentile(ao,[1,10,50,90]))
# triangles face outward
fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); flip=(fn*N[I].sum(1)).sum(1)<0; print('turned',flip.mean()); 
if flip.mean()>.5: I=I[:,::-1]
# order for the vertex cache-ish: by height, which also keeps index bytes similar
bb=[P.min(0).tolist(),P.max(0).tolist()]; u=np.round((P-bb[0])/(np.array(bb[1])-bb[0])*65535).astype('u2')
J=lambda k:[round(float(x),4) for x in W[bi[k]]]
hdr=dict(v=1,sex=s,n=n,t=len(I),bb=bb,j={a:J(b) for a,b in dict(sh='L_UpperArm',el='L_Forearm',ha='L_Hand',hip='L_Thigh',kn='L_Calf',an='L_Foot',neck='Neck',head='Head',eye='LEye').items()},belt=.935 if s=='m' else .965)
h=json.dumps(hdr,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
blob=struct.pack('<I',len(h))+h+u.astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(ao*255).astype('u1').tobytes()+o.astype('u1').tobytes()+q.astype('u1').tobytes(); blob+=b'\0'*(-len(blob)%2)+I.astype('<u2').tobytes()
open(out,'wb').write(blob); print(s,n,'verts',len(I),'tris',len(blob),'bytes')
