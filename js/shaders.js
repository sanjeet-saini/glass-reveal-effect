// GLSL code for the WebGL version of the effect. main.js reads it from window.SHADERS.
window.SHADERS = {};

// Shared by both fragment shaders: noise, the picture (grey or alive), gold dust
SHADERS.common = `#version 300 es
precision highp float;
uniform sampler2D A,B,M,T;
uniform vec2 S;          // screen size, css px
uniform vec4 V;          // image view: uv = p*V.xy + V.zw
uniform float time,fin,portrait,dpr,life;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
const vec3 GOLD=vec3(1.,.72,.27),GROUND=vec3(.078,.066,.055);
// the picture: grey stone or living stone, with the title in or behind it
vec3 scene(vec2 p,float lod,float rev){
  vec2 uv=p*V.xy+V.zw;
  vec3 a=textureLod(A,uv,lod).rgb*1.12;
  vec3 b=textureLod(B,uv,lod).rgb;
  float vein=smoothstep(.35,.75,b.r-b.b)*smoothstep(.7,1.,b.r);
  b+=GOLD*vein*(.22+.2*sin(time*1.7+uv.x*9.+uv.y*5.));
  vec2 m=textureLod(M,uv,max(lod-1.,0.)).rg;
  // finale title sits behind the statue and behind the flowers
  float back=step(portrait,1.5)*textureLod(T,p/S,0.).b*fin*life*(1.-max(m.r,m.g*(1.-portrait)));
  b=mix(b,vec3(.97,.93,.85),back);
  vec3 c=mix(a,b,rev);
  if(portrait>.5&&uv.y>.7){ // below the picture: its own colours, out of focus
    vec2 f=vec2(uv.x,1.-abs(1.-uv.y)*.8);
    vec3 far=vec3(0);
    for(int i=0;i<16;i++){float t=float(i)*2.4,r=sqrt(float(i)+.5)*.03;vec2 q=f+vec2(cos(t)*.56,sin(t))*r;far+=mix(textureLod(A,q,5.).rgb,textureLod(B,q,5.).rgb*1.25,rev);}
    far*=.5/16.;
    c=mix(c,mix(GROUND,far,.85),smoothstep(.78,.985,uv.y));
  }
  c=mix(c,vec3(.97,.93,.85),step(1.5,portrait)*textureLod(T,p/S,0.).b*fin*life);
  // darker foot, so the captions read over the flowers
  c*=1.-.62*life*smoothstep(.74,1.,p.y/S.y);
  return c;
}
vec3 motes(vec2 p){vec3 s=vec3(0);for(int k=0;k<2;k++){float z=k==0?86.:140.;vec2 q=p/z+vec2(sin(time*.2+float(k)*2.)*.3,time*(.10+.05*float(k)));vec2 i=floor(q),f=fract(q)-.5;float r=h1(i+float(k)*31.);if(r>.5){vec2 o=(vec2(h1(i+3.),h1(i+7.))-.5)*.7;float d=length(f-o)*z;s+=GOLD*exp(-d*d*.28)*(.5+.5*sin(time*2.+r*40.))*.9;}}return s;}
`;

// Background: vertex shader (one full-screen triangle)
SHADERS.bgv = `#version 300 es
in vec2 pos;void main(){gl_Position=vec4(pos,0,1);}
`;

// Background: living picture plus the seams that turn from lead to gold
SHADERS.bgf = `
uniform vec3 seeds[12];  // x, y, how far that pane has cleared
uniform float seam;
out vec4 o;
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*dpr-gl_FragCoord.y)/dpr;
  vec3 c=scene(p,0.,1.)+motes(p);
  if(seam>.001){
    float d0=1e9;for(int i=0;i<12;i++)d0=min(d0,distance(p,seeds[i].xy));
    float w=0.,g=0.;for(int i=0;i<12;i++){float k=exp(-(distance(p,seeds[i].xy)-d0)*.06);w+=k;g+=k*seeds[i].z;}
    g/=w;
    float n=fbm(p*.05),f=fbm(p*.35);
    vec3 lead=vec3(.66,.64,.6)*(.55+.6*n)*(.8+.35*f);
    vec3 gold=mix(vec3(.62,.36,.08),vec3(1.,.83,.45),smoothstep(.25,.75,n+.18*sin(time*1.3+p.x*.02+p.y*.013)))*(.82+.35*f);
    vec3 s=mix(lead,gold*1.12,smoothstep(.2,.7,g));
    float keep=smoothstep(0.,.12,seam*1.15-fbm(p*.02+9.));
    c=mix(c,s,keep);
  }
  o=vec4(c,1);
}
`;

// Glass pane: vertex shader, turns and throws each pane in 3D
SHADERS.pv = `#version 300 es
in vec2 pos;
uniform vec2 S,mid,push;uniform vec3 rot;uniform float depth;
out vec2 P;
void main(){
  P=pos;vec3 q=vec3(pos-mid,0);
  float a=rot.x;q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz;
  a=rot.y;q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
  a=rot.z;q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy;
  float D=max(S.x,S.y),z=min(q.z+depth,D*.9);
  vec2 s=(mid+push+q.xy-S*.5)*D/(D-z)+S*.5;
  gl_Position=vec4(s.x/S.x*2.-1.,1.-s.y/S.y*2.,0,1);
}
`;

// Glass pane: smoke, refraction, bevel, light and the reveal
SHADERS.pf = `
in vec2 P;out vec4 o;
uniform vec3 edges[14];uniform int ne;
uniform vec2 from,mouse;uniform vec3 rot;
uniform float gap,bevel,prog,reach,hover,alpha,id;
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*dpr-gl_FragCoord.y)/dpr;
  // distance to the pane's rim, corners rounded by a soft minimum
  float k=5./bevel,sum=0.;vec2 n=vec2(0);
  for(int i=0;i<ne;i++){float e=exp(-k*(edges[i].z-dot(edges[i].xy,P)-gap));sum+=e;n+=edges[i].xy*e;}
  float d=-log(sum)/k;n/=sum;
  float aa=clamp(d*dpr+.5,0.,1.);if(aa<=0.)discard;
  float b=1.-smoothstep(0.,bevel,d),lip=exp(-pow((d-bevel*.2)/(bevel*.13),2.));
  // smoke clears outward from where it was pressed
  float smoke=fbm(P*.011+vec2(time*.05,id*3.)),r=distance(P,from)/reach;
  float front=prog*1.75-(r+smoke*.7);
  float rev=smoothstep(0.,.22,front)*step(.0001,prog);
  float rim=rev*(1.-rev)*4.;
  vec2 bend=n*b*b*bevel*1.5+vec2(rot.y,-rot.x)*26.+(vec2(ns(P*.02),ns(P*.02+50.))-.5)*mix(9.,2.5,rev)+n*rim*8.;
  vec2 rimd=min(P,S-P);bend*=smoothstep(0.,bevel*4.,min(rimd.x,rimd.y));
  vec3 c=scene(p-bend,mix(mix(2.3,1.2,hover),0.,rev),rev);
  float wisps=fbm(P*.006+vec2(-time*.03,time*.02)+id);
  vec3 dull=c*mix(.8,1.05,hover)+vec3(.10,.105,.115)*wisps*1.3;
  c=mix(dull,c*.97+.012,rev)+GOLD*rim*.55;
  // light from the top left, sheen follows the pointer
  vec2 L=normalize(vec2(-.6,-.8)+(mouse-.5)*.7);
  float lit=pow(max(dot(n,L),0.),2.),low=pow(max(dot(n,-L),0.),3.);
  vec3 warm=mix(vec3(.85,.9,1.),vec3(1.,.93,.78),rev);
  c*=1.-b*.28*(1.-lit);
  c+=warm*(lit*lip*.85+low*lip*.4+b*lit*.16+hover*lip*.35*(1.-rev));
  float band=dot(P,vec2(.82,.57))/S.x*2.6+id*.37-mouse.x*.5+rot.y*1.6;
  float sheen=smoothstep(.0,.08,fract(band))*(1.-smoothstep(.13,.2,fract(band)));
  c+=warm*sheen*mix(.035,.06,rev)*(1.+4.*abs(rot.x));
  o=vec4(c+motes(p)*rev*.6,aa*alpha);
}
`;
