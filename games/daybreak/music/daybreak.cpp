// The music of Daybreak: four pieces that loop (early, storm, clockwork, aurora) and the sunrise. 96 beats a minute, all of it synthesised here
// One tune in D major runs through everything, and is played in full when the sun comes up
// g++ -O3 -march=native -ffast-math daybreak.cpp -o daybreak && ./daybreak early|storm|clock|aurora|dawn out.wav
#include <cstdio>
#include <cmath>
#include <vector>
#include <cstdint>
#include <cstring>
#include <algorithm>
#include <string>
using namespace std;
const double SR=48000, SPB=60./96, PI=M_PI; double NB=96; size_t N=0;
enum{DRY,DUCK,RS,RL,DL,NBUS}; vector<float> L[NBUS],R[NBUS];
static uint32_t sd=1234567; inline double rn(){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return sd/4294967296.0;} inline double nz(){return rn()*2-1;}
inline double hz(double m){return 440*pow(2,(m-69)/12);} inline size_t at(double b){return size_t(max(0.,b)*SPB*SR);}
struct Out{int bus=DUCK;double rs=0,rl=0,dl=0;};
inline void put(size_t i,double l,double r,const Out&o){if(i>=N)return;L[o.bus][i]+=l;R[o.bus][i]+=r;if(o.rs){L[RS][i]+=l*o.rs;R[RS][i]+=r*o.rs;}if(o.rl){L[RL][i]+=l*o.rl;R[RL][i]+=r*o.rl;}if(o.dl){L[DL][i]+=l*o.dl;R[DL][i]+=r*o.dl;}}
inline double blep(double t,double d){if(t<d){t/=d;return t+t-t*t-1;}if(t>1-d){t=(t-1)/d;return t*t+t+t+1;}return 0;}
struct SVF{double a=0,b=0,g=.1,k=1,a1=1,a2=0,a3=0;void set(double f,double q){f=min(f,SR*.45);g=tan(PI*f/SR);k=1/q;a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2;}
  double lp,bp,hp;void run(double v){double v3=v-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;lp=v2;bp=v1;hp=v-k*v1-v2;}};
struct Env{double A=.005,D=.2,S=.7,Rl=.15;double at(double t,double len)const{double e;if(t<A)e=t/A;else e=S+(1-S)*exp(-(t-A)/D);if(t>len)e*=exp(-(t-len)/(Rl*.35));return e;}};
struct SS{int n=7;double det=.14,spread=.85,cA=2500,cB=2500,ce=0,ct=.15,Q=.75;Env e;double vib=0,vibD=.4,sub=0,drive=0,sq=0,glide=0,from=0,hp=0;};
void saw(double b,double len,double m,double v,const SS&p,const Out&o){
  size_t s=at(b);double T=len*SPB,tot=T+p.e.Rl*2.2;size_t n=tot*SR;vector<double>ph(p.n),dt(p.n),gl(p.n),gr(p.n);
  for(int i=0;i<p.n;i++){double u=p.n>1?2.*i/(p.n-1)-1:0;ph[i]=rn();dt[i]=pow(2,u*p.det/12*(1+.1*nz()));double pan=u*p.spread*(i%2?1:-1);gl[i]=sqrt(.5*(1-pan));gr[i]=sqrt(.5*(1+pan));}
  SVF fl,fr,hl,hr;double sph=rn(),f0=hz(m),fg=p.from?hz(p.from):f0;double nrm=v/sqrt((double)p.n);if(p.hp){hl.set(p.hp,.7);hr.set(p.hp,.7);}
  for(size_t i=0;i<n;i++){double t=i/SR;if(i%16==0){double c=p.cA+(p.cB-p.cA)*min(1.,t/T)+p.ce*exp(-t/p.ct);c=max(60.,c);fl.set(c,p.Q);fr.set(c,p.Q);}
    double f=p.glide&&p.from?fg*pow(f0/fg,min(1.,t/p.glide)):f0;if(p.vib)f*=1+p.vib*.01*sin(2*PI*5.6*t)*min(1.,max(0.,(t-p.vibD*.3)/p.vibD));
    double l=0,r=0;for(int k=0;k<p.n;k++){double d=f*dt[k]/SR;ph[k]+=d;if(ph[k]>=1)ph[k]-=1;double x=2*ph[k]-1-blep(ph[k],d);if(p.sq){double q=ph[k]+.5;if(q>=1)q-=1;x=x*(1-p.sq)+p.sq*(x-(2*q-1-blep(q,d)));}l+=x*gl[k];r+=x*gr[k];}
    fl.run(l);fr.run(r);l=fl.lp;r=fr.lp;if(p.sub){sph+=f*.5/SR;if(sph>=1)sph-=1;double x=sin(2*PI*sph)*p.sub*1.6;l+=x;r+=x;}
    if(p.drive){l=tanh(l*p.drive)/pow(p.drive,.6);r=tanh(r*p.drive)/pow(p.drive,.6);}if(p.hp){hl.run(l);hr.run(r);l=hl.hp;r=hr.hp;}
    double e=p.e.at(t,T)*nrm;put(s+i,l*e,r*e,o);}
}
void piano(double b,double len,double m,double v,const Out&o){
  size_t s=at(b);double f0=hz(m),T=len*SPB;size_t n=min(5.5,T+1.2)*SR;double pan=(m-66)/60,gl=sqrt(.5*(1-pan)),gr=sqrt(.5*(1+pan));SVF h;h.set(1800+v*2500,.7);
  double ph[12]={},am[12],ta[12],fr[12];int K=0;for(int k=1;k<=11;k++){double f=k*f0*sqrt(1+.0004*k*k);if(f>9000)break;fr[K]=f;am[K]=pow(k,-1.25-(1-v)*.7)*(k==1?1:.9);ta[K]=2.6/(1+.3*k)*pow(220/f0,.45);ph[K]=rn();K++;}
  for(size_t i=0;i<n;i++){double t=i/SR,x=0;for(int k=0;k<K;k++){ph[k]+=fr[k]/SR;x+=am[k]*sin(2*PI*ph[k])*exp(-t/ta[k]);}h.run(nz());x+=h.lp*.25*exp(-t/.008);
    double e=min(1.,t/.003)*(t>T?exp(-(t-T)/.28):1)*v*.42;double w=sin(2*PI*.7*t)*.08;put(s+i,x*e*(gl+w),x*e*(gr-w),o);}
}
void bell(double b,double m,double v,double dec,const Out&o,double ratio=3.5,double idx=2.2,double pan=0){
  size_t s=at(b);size_t n=dec*4*SR;double f=hz(m),p1=0,p2=0,gl=sqrt(.5*(1-pan)),gr=sqrt(.5*(1+pan));
  for(size_t i=0;i<n;i++){double t=i/SR;p2+=f*ratio/SR;p1+=f/SR;double x=sin(2*PI*p1+idx*exp(-t/(dec*.35))*sin(2*PI*p2))+.35*sin(4*PI*p1)*exp(-t/(dec*.5));x*=exp(-t/dec)*min(1.,t/.002)*v*.3;put(s+i,x*gl,x*gr,o);}
}
void choir(double b,double len,double m,double v,const Out&o,double bright=1,double A=.5){
  size_t s=at(b);double T=len*SPB;size_t n=(T+1.6)*SR;const int K=7;double ph[K],d[K],lf[K];for(int i=0;i<K;i++){ph[i]=rn();d[i]=pow(2,nz()*.14/12);lf[i]=rn()*6;}
  SVF fl[4],fr[4];double F1[4]={420,780,2500,3300},F2[4]={720,1180,2650,3400},ga[4]={1,.62,.26*bright,.14*bright};double f=hz(m);
  for(size_t i=0;i<n;i++){double t=i/SR;if(i%32==0){double u=.5-.5*cos(min(1.,t/(T*.7))*PI);for(int k=0;k<4;k++){double c=F1[k]+(F2[k]-F1[k])*u;c*=m>72?1.12:1;fl[k].set(c,k<2?5:8);fr[k].set(c*1.012,k<2?5:8);}}
    double l=0,r=0;for(int k=0;k<K;k++){double q=f*d[k]*(1+.0055*sin(2*PI*(4.7+.25*k)*t+lf[k])*min(1.,t/.8))/SR;ph[k]+=q;if(ph[k]>=1)ph[k]-=1;double x=2*ph[k]-1-blep(ph[k],q);double pn=(k-3)/3.5;l+=x*(1-pn)*.5;r+=x*(1+pn)*.5;}
    double br=nz()*.10;l+=br;r+=br;double ol=0,or_=0;for(int k=0;k<4;k++){fl[k].run(l);fr[k].run(r);ol+=fl[k].bp*ga[k]*fl[k].k;or_+=fr[k].bp*ga[k]*fr[k].k;}
    double e=min(1.,t/A);e=e*e*(3-2*e);if(t>T)e*=exp(-(t-T)/.45);e*=v*.62;put(s+i,ol*e,or_*e,o);}
}
void taiko(double b,double v,double tone=1,double pan=0){size_t s=at(b);Out o{DRY,.12,.34,0};SVF q;q.set(700*tone,.8);double p=0;double gl=1-pan*.5,gr=1+pan*.5;for(size_t i=0;i<SR*1.1;i++){double t=i/SR;p+=(58*tone+62*tone*exp(-t/.045))/SR;q.run(nz());double x=sin(2*PI*p)*exp(-t/.30)+q.lp*1.1*exp(-t/.035)+sin(2*PI*p*1.62)*.3*exp(-t/.09);x=tanh(x*1.5)*.62*v;put(s+i,x*gl,x*gr,o);}}
struct Ch{int root;vector<int> n;};
Ch ch(const string&s,int tr=0){static const char*nm="C D EF G A B";Ch c;int i=1,r=0;for(int k=0;k<12;k++)if(nm[k]==s[0])r=k;if(s[i]=='#'){r++;i++;}else if(s[i]=='b'){r--;i++;}string q=s.substr(i),bs;auto sl=q.find('/');if(sl!=string::npos){bs=q.substr(sl+1);q=q.substr(0,sl);}
  vector<int>iv={0,4,7};if(q=="m")iv={0,3,7};else if(q=="m7")iv={0,3,7,10};else if(q=="M7")iv={0,4,7,11};else if(q=="m9")iv={0,3,7,14};else if(q=="add9")iv={0,4,7,14};else if(q=="sus")iv={0,5,7};else if(q=="7")iv={0,4,7,10};int root=r;if(!bs.empty()){for(int k=0;k<12;k++)if(nm[k]==bs[0])root=k;if(bs.size()>1)root+=bs[1]=='#'?1:-1;}
  c.root=36+((root+tr+12)%12);if(c.root>43)c.root-=12;for(int v:iv){int m=60+((r+tr+12)%12)+v;while(m>71)m-=12;c.n.push_back(m);}sort(c.n.begin(),c.n.end());return c;}

struct Nt{double m,l;};
// A plucked string: a burst of noise running round a delay line, duller every time
void pluck(double b,double m,double v,double dec,double br,const Out&o,double pan=0){size_t s=at(b);double f=hz(m),D=SR/f-.5;int n=int(D);double fr=D-n;vector<double>q(n+2,0);double lp=0;for(auto&x:q){lp+=(nz()-lp)*br;x=lp;}double mx=0;for(double x:q)mx=max(mx,fabs(x));for(auto&x:q)x/=mx+1e-9;
  double g=pow(.001,1/(f*dec)),z=0,gl=sqrt(.5*(1-pan)),gr=sqrt(.5*(1+pan)),bz=0,by=0;int w=0,sz=q.size();size_t T=min(5.,dec*1.1)*SR;for(size_t i=0;i<T;i++){int a=(w-n+sz*2)%sz,c=(a-1+sz)%sz;double x=q[a]*(1-fr)+q[c]*fr;double y=(x*(.5+br*.42)+z*(.5-br*.42))*g;z=x;q[w]=y;w=(w+1)%sz;by=x-bz+.995*by;bz=x;double e=min(1.,i/40.)*v*.5*(i>T*.85?1-(i-T*.85)/(T*.15):1);put(s+i,by*e*gl,by*e*gr,o);}}
void marimba(double b,double m,double v,const Out&o,double pan=0){size_t s=at(b);double f=hz(m),gl=sqrt(.5*(1-pan)),gr=sqrt(.5*(1+pan)),t0=.55*pow(262/f,.6);SVF h;h.set(2200,.8);for(size_t i=0;i<SR*t0*5;i++){double t=i/SR;h.run(nz());double x=sin(2*PI*f*t)*exp(-t/t0)+.26*sin(2*PI*f*3.98*t)*exp(-t/(t0*.16))+.10*sin(2*PI*f*9.4*t)*exp(-t/(t0*.06))+h.bp*.30*exp(-t/.006);x*=v*.42*min(1.,t/.0015);put(s+i,x*gl,x*gr,o);}}
void flute(double b,double len,double m,double v,const Out&o,double from=0){size_t s=at(b);double T=len*SPB,ph=0,f0=hz(m),fg=from?hz(from):f0;SVF n1;n1.set(f0*2.2,2.2);for(size_t i=0;i<(T+.35)*SR;i++){double t=i/SR,f=fg*pow(f0/fg,min(1.,t/.05));f*=1+.0045*sin(2*PI*5.1*t)*min(1.,max(0.,(t-.25)/.5));ph+=f/SR;double e=min(1.,t/.075);e=e*e*(3-2*e)*(t>T?exp(-(t-T)/.09):1)*(.9+.1*sin(2*PI*5.1*t)*min(1.,t));n1.run(nz());double x=sin(2*PI*ph)+.30*sin(4*PI*ph+.3)*e+.13*sin(6*PI*ph)*e+.04*sin(8*PI*ph)+n1.bp*(.10+.25*exp(-t/.05));x*=e*v*.37;put(s+i,x*.96,x*1.04,o);}}
void shaker(double b,double v,double pan){size_t s=at(b);SVF h;h.set(6200,.8);for(size_t i=0;i<SR*.12;i++){double t=i/SR;h.run(nz());double x=h.hp*min(1.,t/.012)*exp(-t/.030)*v*.22;put(s+i,x*(1-pan),x*(1+pan),{DRY,.12,0,0});}}
void bass(double b,double len,double m,double v){size_t s=at(b);double T=len*SPB,p=0;SVF q;q.set(420,.8);for(size_t i=0;i<(T+.2)*SR;i++){double t=i/SR;p+=hz(m)/SR;q.run(nz());double x=sin(2*PI*p)+.35*sin(4*PI*p)*exp(-t/.25)+.12*sin(6*PI*p)*exp(-t/.12)+q.lp*.5*exp(-t/.01);x=tanh(x*1.1)*min(1.,t/.006)*exp(-t/1.3)*(t>T?exp(-(t-T)/.05):1)*v*.30;put(s+i,x,x,{DRY,.06,.05,0});}}
// The tick of a clock: a short knock
void tick(double b,double f,double v,double pan){size_t s=at(b);SVF q;q.set(f,6);double gl=sqrt(.5*(1-pan)),gr=sqrt(.5*(1+pan));for(size_t i=0;i<SR*.09;i++){double t=i/SR;q.run(nz()*exp(-t/.004));double x=(q.bp*2.4+.5*sin(2*PI*f*t)*exp(-t/.011))*v*min(1.,t/.0006);put(s+i,x*gl,x*gr,{DRY,.20,.05,0});}}
int main(int c,char**v){
  string k=v[1];bool loop=k!="dawn";NB=loop?96:60;double TAIL=9;N=size_t((NB*SPB+TAIL)*SR);for(int i=0;i<NBUS;i++){L[i].assign(N,0);R[i].assign(N,0);}vector<Ch>C;auto CH=[&](const string&s){size_t p=0;while(p<s.size()){size_t q=s.find(' ',p);if(q==string::npos)q=s.size();C.push_back(ch(s.substr(p,q-p)));p=q+1;}};
  auto mel=[&](double b,const vector<Nt>&v,auto f,double st=1,double tr=0){double t=b,pr=0;for(auto&n:v){if(n.m>0)f(t+(rn()-.5)*.015,n.l*st,n.m+tr,pr);pr=n.m>0?n.m+tr:0;t+=n.l*st;}};
  auto nt=[&](int k,int i){auto&n=C[k].n;int s=n.size();int o=i/s;return n[i%s]+12*o;};
  auto pad=[&](int a,int b,double g,double cut,double rl){for(int k=a;k<b;k++){SS p;p.n=6;p.det=.13;p.spread=.9;p.cA=cut;p.cB=cut*1.15;p.e={.7,1,.95,1.1};p.hp=150;for(int m:C[k].n)saw(k*4,4,m-(m>67?12:0),g*.24,p,{DRY,0,rl,0});}};
  auto harp=[&](int a,int b,double g,const vector<int>&pt,double st,double br){for(int k=a;k<b;k++)for(size_t j=0;j<pt.size();j++)if(pt[j]>=0)pluck(k*4+j*st+(rn()-.5)*.02,nt(k,pt[j])-12,g*(.75+.35*(j%4==0))*(.88+.24*rn()),1.9,br,{DRY,.10,.28,.10},(pt[j]-3)*.10);};
  // The tune
  vector<Nt>TD={{78,1},{81,1},{86,2},{85,1.5},{81,.5},{76,2},{78,1},{79,1},{81,2},{83,1.5},{81,.5},{78,2},{76,1},{78,1},{79,2},{78,1.5},{76,.5},{74,2},{71,1},{76,1},{74,1},{73,1},{74,4}};
  if(k=="early"){
    CH("Dadd9 A/C# Bm7 GM7 Em7 D/F# A7 Dadd9 GM7 D/F# Em7 Bm7 GM7 A Bm7 A Dadd9 A/C# Bm7 GM7 Em7 D/F# A7 Dadd9");
    vector<Nt>B={{83,3},{81,1},{78,3},{74,1},{76,1.5},{78,.5},{79,2},{78,4},{83,1.5},{85,.5},{86,2},{85,1.5},{83,.5},{81,2},{78,1},{81,1},{83,2},{81,2},{76,2}};
    pad(0,24,.44,900,.40);harp(0,8,.28,{0,-1,4,-1,3,-1,5,-1},.5,.60);harp(8,16,.36,{0,2,4,3,5,4,2,3},.5,.66);harp(16,24,.38,{0,2,4,3,6,4,5,3},.5,.68);
    for(int k=0;k<24;k++){int r=C[k].root;bass(k*4,2.6,r,k<8?.44:.54);if(k>=8)bass(k*4+2.5,1.2,r+7,.30);if(k%2==0&&k>=8)choir(k*4,8.2,C[k].n[1]-12,.07,{DRY,0,.6,0},.5,1.6);
      static const double M[4]={0,1.5,2.5,3.5};static const int I[4]={4,5,3,6};if(k>=8)for(int j=0;j<4;j++)marimba(k*4+M[j]+(rn()-.5)*.01,nt(k,I[j]),.20,{DRY,.14,.22,.08},j%2?.4:-.4);if(k>=16)for(int j=0;j<8;j++)shaker(k*4+j*.5,j%2?.30:.14,-.15);}
    mel(0,TD,[&](double q,double l,double m,double){bell(q,m+12,.25,1.5,{DRY,.04,.5,.22},2,.7,-.15);piano(q,l+.6,m,.22,{DRY,.05,.40,.12});});
    mel(32,B,[&](double q,double l,double m,double p){flute(q,l*.96,m,.52,{DRY,.06,.40,.12},p);});
    mel(64,TD,[&](double q,double l,double m,double p){piano(q,l+.8,m,.40,{DRY,.05,.38,.14});bell(q,m+12,.15,1.2,{DRY,.04,.5,.2},2,.8,.2);flute(q,l*.96,m,.30,{DRY,.06,.40,.05},p);});
  }else if(k=="storm"){
    CH("Dadd9 Dadd9 GM7 GM7 Bm7 Bm7 A A Em7 Em7 D/F# D/F# GM7 GM7 A A Dadd9 A/C# Bm7 GM7 Em7 D/F# A7 Dadd9");
    pad(0,24,.40,760,.40);
    for(int k=0;k<24;k++){int r=C[k].root;double g=k<8?.75:k<16?.9:1;static const int A[8]={1,0,0,1,0,0,1,0};for(int j=0;j<8;j++)bass(k*4+j*.5,.42,r+(j==6&&k%2?12:0),(A[j]?.50:.26)*g);
      static const int P[16]={0,3,2,4,1,3,2,5,0,3,2,4,1,4,3,5};for(int j=0;j<16;j++)pluck(k*4+j*.25,nt(k,P[j])-12,(.14+.09*(j%4==0)+.05*(j%16==6))*g*(.85+.3*rn()),.42,.58,{DRY,.14,.14,.03},j%2?.45:-.45);
      taiko(k*4,.26*g,1);if(k%2)taiko(k*4+2.5,.17*g,1.25,.35);if(k%4==3){taiko(k*4+3,.15*g,1.3,-.3);taiko(k*4+3.5,.20*g,1.2,.3);}for(int j=0;j<8;j++)shaker(k*4+j*.5,j%2?.34:.16,.15);
      static const double M[5]={.5,1.25,2,2.75,3.5};if(k>=8)for(int j=0;j<5;j++)marimba(k*4+M[j]+(rn()-.5)*.008,nt(k,(j*2+k)%6+1),.24*g,{DRY,.18,.14,.06},j%2?.4:-.4);if(k%4==0)choir(k*4,8.2,C[k].n[1]-12,.08*g,{DRY,0,.6,0},.5,1.6);}
    vector<Nt>H={{78,3},{76,1},{74,4},{71,3},{74,1},{76,4},{0,16}},Q={{79,1},{76,1},{83,2},{81,1.5},{79,.5},{78,2},{74,1},{78,1},{81,2},{78,1.5},{76,.5},{74,2},{78,1.5},{79,.5},{83,2},{81,1},{79,1},{78,2},{76,4},{81,2},{85,2}};
    auto horn=[&](double q,double l,double m,double p){SS s;s.n=3;s.det=.05;s.spread=.35;s.cA=1050;s.cB=1500;s.vib=.3;s.vibD=.4;s.e={.09,1,.92,.3};s.hp=90;if(p>0){s.from=p;s.glide=.05;}saw(q,l*.98,m-12,.40,s,{DRY,.12,.46,.06});saw(q,l*.98,m-24,.10,s,{DRY,.10,.40,0});};
    mel(0,H,horn);mel(32,Q,horn);mel(64,TD,[&](double q,double l,double m,double p){horn(q,l,m,p);flute(q,l*.96,m,.34,{DRY,.06,.42,.16},p);bell(q,m+12,.10,1.,{DRY,.04,.4,.1},3,.8,.2);});
  }else if(k=="clock"){
    CH("Bm7 Bm7 GM7 GM7 D/F# D/F# A A Em9 Em9 A/C# A/C# Dadd9 GM7 Em7 A Dadd9 A/C# Bm7 GM7 Em7 D/F# A7 Dadd9");
    pad(0,24,.30,820,.30);
    for(int k=0;k<24;k++){int r=C[k].root;bass(k*4,1.2,r,.60);bass(k*4+1.5,.5,r+12,.28);bass(k*4+2.5,1.1,r+(k%2?7:0),.42);
      static const double M[7]={0,.75,1.5,2,2.75,3.25,3.75};static const int I[7]={2,4,3,5,4,3,1};for(int j=0;j<7;j++)if(k>=4||j%2==0)marimba(k*4+M[j]+(rn()-.5)*.008,nt(k,I[j]),(.33-.02*j)*(k<4?.7:1),{DRY,.20,.12,.06},j%2?.38:-.28);
      static const double U[5]={.5,1.25,2.25,3,3.5};static const int V[5]={6,5,7,6,4};if(k>=8)for(int j=0;j<5;j++)pluck(k*4+U[j]+(rn()-.5)*.01,nt(k,V[j])-12,.26*(.85+.3*rn()),.50,.75,{DRY,.16,.16,.08},j%2?-.5:.5);
      for(int j=0;j<4;j++)tick(k*4+j,j%2?1250:1700,.20,j%2?.30:-.30);if(k>=8)for(int j=0;j<8;j++)shaker(k*4+j*.5,j%2?.42:.20,.10);if(k%8==7)for(int j=0;j<4;j++)tick(k*4+3+j*.25,2100+j*250,.16,.1*j);}
    vector<Nt>B={{79,1.5},{78,.5},{76,1},{74,1},{71,3},{0,1},{73,1.5},{76,.5},{81,1},{79,1},{76,3},{0,1},{78,1.5},{76,.5},{74,1},{78,1},{83,2},{81,1},{78,1},{79,1.5},{76,.5},{74,1},{71,1},{73,2},{76,2}};
    mel(16,vector<Nt>{{78,.5},{0,.5},{81,.5},{0,.5},{86,1},{85,1},{81,2},{0,2},{76,.5},{0,.5},{78,.5},{0,.5},{81,1},{78,1},{76,2},{0,2}},[&](double q,double l,double m,double){bell(q,m+12,.22,.7,{DRY,.08,.30,.18},3,.9,.2);});
    mel(32,B,[&](double q,double l,double m,double p){flute(q,l*.92,m,.50,{DRY,.08,.28,.10},p);});
    mel(64,TD,[&](double q,double l,double m,double p){bell(q,m+12,.20,.8,{DRY,.08,.30,.16},3,.9,-.2);marimba(q,m,.42,{DRY,.16,.16,.08},.1);piano(q,l+.4,m,.26,{DRY,.06,.26,.10});});
  }else if(k=="aurora"){
    CH("GM7 GM7 A/G A/G F#m7 F#m7 Bm9 Bm9 Dadd9 Dadd9 A/C# A/C# Bm7 Bm7 GM7 GM7 Em7 Em7 D/F# D/F# G A Dadd9 Dsus");
    pad(0,24,.70,640,.50);for(int k=0;k<24;k+=2){int r=C[k].root;bass(k*4,7,r,.48);choir(k*4,8.2,C[k].n[1]-12,.15,{DRY,0,.6,0},.55,1.6);choir(k*4,8.2,C[k].n[2]-12,.13,{DRY,0,.6,0},.55,1.8);if(k>=8)choir(k*4,8.2,C[k].n[0],.08,{DRY,0,.65,0},.7,2.);}
    for(int k=0;k<24;k++){static const int P[6]={0,2,4,5,4,3};for(int j=0;j<6;j++)pluck(k*4+j*2/3.,nt(k,P[j]+(k%2&&j==3?1:0)),(k<8?.15:.20)*(.8+.4*rn()),2.4,.46,{DRY,.08,.5,.16},(j-2.5)*.22);
      static const int S[8]={86,88,90,93,95,98,100,102};for(int j=0;j<4;j++)if(rn()<.42)bell(k*4+j+(rn()<.5?.5:0),S[int(rn()*8)]+0,.050+.03*rn(),1.3,{DRY,0,.7,.35},2,.6,nz()*.8);}
    mel(4,vector<Nt>{{83,1.5},{85,.5},{86,2},{85,4},{0,4},{81,1.5},{83,.5},{85,2},{81,4}},[&](double q,double l,double m,double){bell(q,m+12,.24,1.9,{DRY,.04,.6,.28},2,.7,.15);piano(q,l,m,.26,{DRY,.04,.5,.2});});
    mel(32,TD,[&](double q,double l,double m,double p){piano(q,l+1,m,.36,{DRY,.04,.46,.16});bell(q,m+12,.18,1.8,{DRY,.04,.6,.25},2,.7,-.15);flute(q,l*.97,m,.24,{DRY,.05,.5,.08},p);},2);
  }else{
    CH("GM7 A/G F#m7 Bm9 D A/C# Bm7 G Em7 D/F# A7 D G A D");
    // Four bars while the ring brightens, then the tune in major as the sun clears the clouds
    for(int k=0;k<15;k++){double g=k<4?.34+.13*k:1;SS p;p.n=7;p.det=.13;p.cA=(k<4?900+330*k:2300+70*k);p.cB=p.cA+420;p.vib=.3;p.e={k<4?.5:.12,1,.94,.6};p.hp=150;double ln=k==14?10:4;for(int m:C[k].n){saw(k*4,ln,m,g*.24,p,{DRY,.05,.36,0});if(k>3)saw(k*4,ln,m-12,g*.18,p,{DRY,.05,.30,0});}saw(k*4,ln,C[k].root+12,g*.24,p,{DRY,.03,.2,0});bass(k*4,3.6,C[k].root,.72*g);if(k>=4)bass(k*4+2.5,1.2,C[k].root+(k%2?7:0),.40);
      choir(k*4,ln,C[k].n[0],.24*g,{DRY,0,.55,0},.9,k<4?1.:.4);if(k>=2)choir(k*4,ln,C[k].n[1]+12,.18*g,{DRY,0,.55,0},1,k<4?1.:.4);
      if(k<14)for(int j=0;j<16;j++){static const int P[16]={0,2,4,5,7,5,4,2,3,5,6,8,6,5,3,2};if(k>=1||j%2==0)pluck(k*4+j*.25,nt(k,P[j]),.27*g*(.85+.3*rn()),1.5,.72,{DRY,.08,.35,.10},(j%8-3.5)*.12);}
      if(k>=4&&k<14){taiko(k*4,.58);taiko(k*4+2.5,.34,1.2,.3);taiko(k*4+3.5,.28,1.3,-.3);}}
    for(int j=0;j<12;j++)taiko(13+j*.25,.05+.030*j,1.1,j%2?.3:-.3);      // a roll into the fifth bar
    mel(2,vector<Nt>{{78,1},{81,1},{85,3},{0,1},{81,1},{83,1},{85,1.5},{86,.5},{88,1.5}},[&](double q,double l,double m,double p){flute(q,l*.96,m,.46,{DRY,.06,.42,.12},p);bell(q,m+12,.14,1.4,{DRY,.04,.5,.2},2,.8,.2);});
    vector<Nt>E={{83,1},{86,1},{90,2},{88,1.5},{86,.5},{85,2},{86,9}};auto lead=[&](double q,double l,double m,double p){SS s;s.n=5;s.det=.09;s.cA=2600;s.cB=3000;s.vib=.4;s.e={.06,1,.95,.3};s.hp=220;saw(q,l,m,.30,s,{DRY,.06,.4,.08});flute(q,l*.97,m,.62,{DRY,.06,.36,.08},p);piano(q,l+1,m,.46,{DRY,.05,.36,.12});piano(q,l+1,m+12,.28,{DRY,.05,.36,.12});bell(q,m+12,.16,1.2,{DRY,.05,.45,.15},3,.9,.2);};mel(16,TD,lead);mel(48,E,lead);
    for(int i=0;i<14;i++)bell(56+i*.25,(int[]){74,78,81,86,90,93,98,102,105,110,105,102,98,93}[i],.16,1.6,{DRY,0,.6,.3},2,1.,i%2?.5:-.5);taiko(16,.9,.9);taiko(56,.95,.85);
  }
  // Ping-pong delay, a dotted eighth
  {size_t d=.75*SPB*SR;SVF a,b;a.set(3400,.7);b.set(3400,.7);vector<float>dl(N,0),dr(N,0);for(size_t i=0;i<N;i++){double il=(L[DL][i]+R[DL][i])*.5,l=il,r=0;if(i>=d){l+=dr[i-d]*.46;r+=dl[i-d]*.92;}a.run(l);b.run(r);dl[i]=a.lp;dr[i]=b.lp;}for(size_t i=0;i<N;i++){L[DRY][i]+=dl[i]*.8;R[DRY][i]+=dr[i]*.8;L[RL][i]+=dl[i]*.2;R[RL][i]+=dr[i]*.2;}}
  auto rev=[&](int bus,double size,double t60,double damp,double pre,double gain){const int K=8;double len[K]={1433,1699,1999,2237,2617,2927,3251,3571};vector<vector<double>>q(K);vector<size_t>w(K,0);double lp[K]={},g[K];for(int k=0;k<K;k++){len[k]=floor(len[k]*size)*SR/44100;q[k].assign(len[k]+64,0);g[k]=pow(10,-3*(len[k]/SR)/t60);}size_t pd=pre*SR;
    double apb[4][2400]={};int apw=0;int apl[4]={347,521,787,1123};
    for(size_t i=0;i<N;i++){double il=i>=pd?L[bus][i-pd]:0,ir=i>=pd?R[bus][i-pd]:0;for(int a=0;a<4;a++){double&x=a%2?ir:il;int rp=(apw-apl[a]+2400)%2400;double d=apb[a][rp],y=-.62*x+d;apb[a][apw]=x+.62*y;x=y;}apw=(apw+1)%2400;
      double o[K],sm=0;for(int k=0;k<K;k++){size_t sz=q[k].size();double md=6+5*sin(2*PI*(.13+.05*k)*i/SR+k);double rp=w[k]+sz-len[k]+md;size_t r0=(size_t)rp;double f=rp-r0;double v=q[k][r0%sz]*(1-f)+q[k][(r0+1)%sz]*f;lp[k]+=(v-lp[k])*damp;o[k]=lp[k]*g[k];sm+=o[k];}
      sm*=2./K;double ol=0,or_=0;for(int k=0;k<K;k++){size_t sz=q[k].size();q[k][w[k]]=(k%2?ir:il)*.5+(o[k]-sm);w[k]=(w[k]+1)%sz;(k%2?or_:ol)+=o[k]*(k%4<2?1:-1);}
      L[DRY][i]+=ol*gain;R[DRY][i]+=or_*gain;}};
  rev(RS,.62,1.1,.62,.008,.55);rev(RL,1.75,3.6,.42,.028,.62);
  vector<float>A=L[DRY],B=R[DRY];size_t LN=size_t(NB*SPB*SR+.5);
  if(loop){for(size_t i=LN;i<N;i++){A[i-LN]+=A[i];B[i-LN]+=B[i];}A.resize(LN);B.resize(LN);}      // the tail is laid over the beginning, so the loop has no seam
  // Mastering: cut the lowest bass, compress gently, clip softly. Loops run through once beforehand, so that the compressor is continuous at the seam
  size_t M=A.size();vector<float>oa(M),ob(M);SVF hl,hr,sl,sr;hl.set(30,.7);hr.set(30,.7);sl.set(5200,.7);sr.set(5200,.7);double env=0,G=loop?1.0:1.25;for(int ps=loop?0:1;ps<2;ps++)for(size_t i=0;i<M;i++){hl.run(A[i]*G);hr.run(B[i]*G);double l=hl.hp,r=hr.hp;sl.run(l);sr.run(r);l+=sl.hp*.35;r+=sr.hp*.35;double p=max(fabs(l),fabs(r));env=p>env?env+(p-env)*.0010:env+(p-env)*.00004;double g=env>.38?pow(env/.38,-.5):1;l*=g;r*=g;auto kn=[&](double x){double a=fabs(x);return a<.62?x:(x>0?1:-1)*(.62+.36*(1-exp(-(a-.62)/.36)));};oa[i]=kn(l);ob[i]=kn(r);}
  if(loop){size_t e=SR;for(size_t i=0;i<e;i++){oa.push_back(oa[i]);ob.push_back(ob[i]);}}else{size_t fo=4*SR;for(size_t i=0;i<fo;i++){double g=double(i)/fo;oa[M-1-i]*=g*g;ob[M-1-i]*=g*g;}}      // loops carry one extra second of their beginning, and the game loops in the middle, so the silence added by the encoder does no harm
  double s=0,pk=0;for(size_t i=0;i<oa.size();i++){s+=oa[i]*oa[i]+ob[i]*ob[i];pk=max(pk,(double)max(fabs(oa[i]),fabs(ob[i])));}fprintf(stderr,"%s  %.3f s  rms %.1f dB  peak %.2f\n",v[1],LN/SR,10*log10(s/(2*oa.size())),pk);
  FILE*f=fopen(v[2],"wb");uint32_t dl=oa.size()*4;auto w32=[&](uint32_t v){fwrite(&v,4,1,f);};auto w16=[&](uint16_t v){fwrite(&v,2,1,f);};fwrite("RIFF",1,4,f);w32(36+dl);fwrite("WAVEfmt ",1,8,f);w32(16);w16(1);w16(2);w32(SR);w32(SR*4);w16(4);w16(16);fwrite("data",1,4,f);w32(dl);
  for(size_t i=0;i<oa.size();i++){int16_t q[2]={(int16_t)lrint(max(-1.f,min(1.f,oa[i]))*32200),(int16_t)lrint(max(-1.f,min(1.f,ob[i]))*32200)};fwrite(q,2,2,f);}fclose(f);
}
