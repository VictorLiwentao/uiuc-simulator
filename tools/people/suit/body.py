# shapes the suit's body out of real people (half body, x >= 0), then marching cubes
import numpy as np, sys, json
from vox import *
from skimage import measure
X,Y,Z=axes(); GX,GY,GZ=np.meshgrid(X,Y,Z,indexing='ij'); G=np.stack([GX,GY,GZ]).astype('f4')
def sdf(a): return (nd.distance_transform_edt(~a)-nd.distance_transform_edt(a)).astype('f4')*S      # metres, + outside
def mirror(V):
    V[:12]=V[24:12:-1]; return V
def samp(V,P,cval): return nd.map_coordinates(V,[(P[k]-LO[k])/S for k in range(3)],order=1,mode='nearest')
def T(tab,x): k=sorted(tab); return np.interp(x,k,[tab[i] for i in k])
def limb(V,A,B,t0,t1,target,rmax,fade=.08):
    """bring a limb (axis A->B) to the radii in target {t: r}, t along the axis"""
    d=B-A; L=np.linalg.norm(d); d=d/L; q=G-A[:,None,None,None]; t=np.einsum('i,ijkl->jkl',d,q)/L; ax=A[:,None,None,None]+d[:,None,None,None]*t*L; r=np.linalg.norm(G-ax,axis=0)
    ts=np.linspace(t0-fade,t1+fade,40); meas=[]; dt=(ts[1]-ts[0])/2
    # the limb's own middle and size at each step
    cen=[]
    for a in ts:
        s=(np.abs(t-a)<dt)&(r<rmax)&(V<0); vol=s.sum()*S**3; meas.append(np.sqrt(vol/(2*dt*L)/np.pi)); cen.append([(G[k][s]-ax[k][s]).mean() if s.any() else 0 for k in range(3)])
    meas=nd.gaussian_filter1d(np.array(meas),1.2,mode='nearest'); cen=nd.gaussian_filter1d(np.array(cen),2,axis=0,mode='nearest')
    print('  limb',' '.join(f'{a:.2f}:{m*1000:.0f}>{T(target,a)*1000:.0f}' for a,m in list(zip(ts,meas))[::5]))
    w=smooth(t0-fade,t0+fade*.2,t)*(1-smooth(t1-fade*.2,t1+fade,t))*(1-smooth(rmax*.95,rmax*1.25,r))
    s=T(target,t)/np.interp(t,ts,meas); s=1+(s-1)*w; C=ax+np.stack([np.interp(t,ts,cen[:,k]) for k in range(3)])
    return samp(V,C+(G-C)/s,1.).astype('f4')
def ball_open(a,r): e=nd.distance_transform_edt(a)*S>r; return nd.distance_transform_edt(~e)*S<=r
def ball_close(a,r): e=nd.distance_transform_edt(~a)*S<=r; return nd.distance_transform_edt(e)*S>r
def bump(c,r,h): return h*np.exp(-(((GX-c[0])/r[0])**2+((GY-c[1])/r[1])**2+((GZ-c[2])/r[2])**2)).astype('f4')
def build(sex):
    main,legs,head=('m29','m22','m29') if sex=='m' else ('f22','f17','f22')
    M=load(main); W=M['WP']; b=M['bi']; J=lambda n:W[b[n]]
    up=sdf(np.load(f'raw/{main}_body.npy')); lo=sdf(np.load(f'raw/{legs}_body.npy'))
    for V in (up,lo): mirror(V)
    hip,knee,ank=J('L_Thigh'),J('L_Calf'),J('L_Foot')
    if sex=='m':
        up=limb(up,hip,knee,.12,1.05,{0:.093,.12:.091,.3:.085,.5:.076,.7:.067,.85:.061,1:.058},.115)
        cut=(.50,.58)
    else: cut=(.90,1.0)
    k=smooth(cut[0],cut[1],GY); V=lo*(1-k)+up*k
    # waist and hips to the figure
    tab=({.76:(1,1),.86:(.94,.90),.95:(.88,.84),1.05:(.84,.81),1.13:(.85,.83),1.25:(.94,.91),1.35:(1.01,.99),1.48:(1,1)} if sex=='m' else {.80:(1,1),.90:(.98,.98),1.0:(.98,.97),1.1:(1,.98),1.25:(1,1)})
    ys=sorted(tab); sx=np.interp(GY,ys,[tab[y][0] for y in ys]); sz=np.interp(GY,ys,[tab[y][1] for y in ys]); aw=smooth(.19,.25,GX); sx=sx+(1-sx)*aw; sz=sz+(1-sz)*aw
    zc=.017 if sex=='m' else -.02
    V=samp(V,np.stack([GX/sx,GY,zc+(GZ-zc)/sz]),1.).astype('f4')
    ua,fa,ha=J('L_UpperArm'),J('L_Forearm'),J('L_Hand')
    V=limb(V,ua,fa,.34,1.0,({.2:.054,.34:.053,.55:.050,.75:.046,1:.041} if sex=='m' else {.3:.043,.5:.040,.75:.037,1:.034}),.088 if sex=='m' else .07)
    V=limb(V,fa,ha,.05,.82,({0:.041,.2:.044,.4:.041,.6:.036,.85:.030} if sex=='m' else {0:.034,.2:.036,.4:.033,.6:.029,.85:.025}),.07)
    mirror(V)
    # a sole: straight down under the foot
    foot=(V<0); f=foot[:,:int((.05-LO[1])/S)].any(1); i0=int(round((0-LO[1])/S)); i1=int((.05-LO[1])/S)
    for i in range(i0,i1): foot[:,i]|=f if i<int((.022-LO[1])/S) else foot[:,i]&f
    foot[:,:i0]=False; low=GY<.12; Fs=sdf(foot); V=np.where(low,Fs*(1-smooth(.09,.12,GY))+V*smooth(.09,.12,GY),V)
    # smooth cloth folds away; hands keep their fingers
    hw=J('L_Hand'); hd=np.linalg.norm(G-(hw+(J('L_Finger2')-hw)*1.0)[:,None,None,None],axis=0); keep=1-smooth(.12,.17,hd)
    V=nd.gaussian_filter(V,.9)*keep+nd.gaussian_filter(V,2.1)*(1-keep)
    # the mask: the head with ears, lips and eye sockets smoothed over, a hint of the nose and the brow left
    h=np.load(f'raw/{head}_head.npy'); h=mirror(h.copy()); hj=J('Head')
    hs=.95 if sex=='f' else .985
    if sex=='f': h=samp(sdf(h),np.stack([GX/(1-.07*smooth(1.56,1.64,GY)),GY,-.03+(GZ+.03)/(1-.05*smooth(1.56,1.64,GY))]),1.)<0
    o=ball_open(h,.022 if sex=='f' else .028); c=ball_close(o,.03); So=nd.gaussian_filter(sdf(c),3.0); Sh=nd.gaussian_filter(sdf(ball_close(h,.012)),2.0)
    front=smooth(.03,.08,GZ-hj[2])*smooth(.02,.0,np.abs(GX)-.035); front=np.clip(front,0,1)
    H=So*(1-.55*front)+Sh*.55*front-.002
    # the neck, and one body: soft joins
    nk=J('Neck'); a=nk+[0,-.07,-.012 if sex=='m' else .0]; bb=hj+[0,.05,-.005 if sex=='m' else .012]; dd=bb-a; tt=np.clip(np.einsum('i,ijkl->jkl',dd/np.dot(dd,dd),G-a[:,None,None,None]),0,1)
    Nk=np.linalg.norm(G-a[:,None,None,None]-dd[:,None,None,None]*tt,axis=0)-(T({0:.072,.35:.060,1:.058},tt) if sex=='m' else T({0:.060,.35:.049,1:.047},tt)); q=.03; m=np.clip(.5+.5*(Nk-H)/q,0,1); H=Nk*(1-m)+H*m-q*m*(1-m)
    kk=.03; m=np.clip(.5+.5*(H-V)/kk,0,1); V=H*(1-m)+V*m-kk*m*(1-m)
    MU=1.7
    # a little muscle
    if sex=='m':
        d=bump((.078,1.345,.12),(.06,.045,.06),.006)+bump((0,1.33,.13),(.012,.06,.05),-.003)
        for y,r in ((1.225,.045),(1.155,.043),(1.085,.043)): d+=bump((.036,y,.13),(.026,.026,.05),.0035)
        d+=bump(ua+[.02,-.02,0],(.05,.055,.06),.004)+bump((.12,1.28,-.10),(.05,.09,.05),.004)+bump((0,1.25,-.12),(.014,.2,.05),-.004)
        d+=bump((.115,.70,.085),(.045,.13,.05),.004)+bump((.085,.90,-.10),(.06,.06,.05),.005)
    else:
        d=bump((0,1.12,.08),(.012,.1,.05),-.002)+bump((0,1.2,-.10),(.012,.16,.05),-.003)+bump((.11,.70,.04),(.04,.13,.05),.002)+bump(ua+[.01,-.01,0],(.04,.045,.05),.002)
    d=d*MU
    if sex=='m': d=d-.03*np.exp(-((GX/.03)**2+((GY-.735)/.045)**2+((GZ-.02)/.09)**2)).astype('f4')   # (what is left of the shorts between the legs)
    # boots, gloves and belt stand proud of the cloth
    e=.0016
    top=.335+ .02*np.clip(-(GZ-ank[2])/.06,-1,1); d+=.0035*(1-smooth(top-e,top+e,GY))*smooth(.02,.04,GY)
    ft=np.einsum('i,ijkl->jkl',(ha-fa)/np.linalg.norm(ha-fa)**2,G-fa[:,None,None,None]); near=np.linalg.norm(G-(fa+(ha-fa)*.8)[:,None,None,None],axis=0)<.3
    gl=smooth(.42-.008,.42+.008,ft)*(GX>.25); d+=.0028*gl*np.where(keep>.5,.45,1)
    by=.935 if sex=='m' else .965; d+=.0035*smooth(by-.017-e,by-.017+e,GY)*(1-smooth(by+.017-e,by+.017+e,GY))*(GX<.25)
    V=nd.gaussian_filter(V-d,.6); mirror(V); V[:,:1]=1; np.save(f'raw/sdf_{sex}.npy',V.astype('f4'))
    v,f,n,_=measure.marching_cubes(V[12:],0); v=v*S+LO+np.array([12*S,0,0]); v[np.abs(v[:,0])<1e-6,0]=0
    # the largest piece only
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    q=coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2); _,lab=connected_components(q,False); big=np.argmax(np.bincount(lab)); f=f[lab[f[:,0]]==big]
    u,inv=np.unique(f,return_inverse=True); v=v[u]; f=inv.reshape(-1,3)
    print(sex,len(v),len(f)); v.astype('f4').tofile(f'raw/suit_{sex}.pos'); f.astype('u4').tofile(f'raw/suit_{sex}.idx'); return V
if __name__=='__main__':
    build(sys.argv[1])
