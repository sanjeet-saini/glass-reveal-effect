// Hero effect: 12 Voronoi glass panes that clear on hover, then fly apart.
// step() moves time forward, draw() paints with WebGL, draw2() paints without it.
// To change the big name behind the head, edit NAME below.
{
const $=i=>document.getElementById(i),root=document.documentElement,hero=$('top');
let cv=$('c'),gl=cv.getContext('webgl2',{antialias:true,alpha:false})||cv.getContext('webgl2'),ctx=null,quality=1;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAME=['AU','REA'];                          // the name behind her head, split left | right
const N=12,IW=1632,IH=918,HEAD=806;             // picture size, and the x of her face in it
const WIDE=[.09,.15,.29,.09,.52,.07,.77,.11,.94,.28,.10,.50,.36,.40,.585,.42,.77,.53,.19,.86,.51,.86,.86,.85];
const TALL=[.15,.09,.55,.06,.89,.15,.27,.27,.71,.30,.11,.45,.48,.46,.89,.50,.24,.64,.67,.65,.18,.87,.75,.89];
const rnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
let W=0,H=0,dpr=1,panes=[],tall=0,base,time=0;
let phase='asleep',shat=0,fin=0,seam=1,zoom=0,wait=0;
let mx=.5,my=.5,tx=.5,ty=.5;

const start=async()=>{
  const load=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return createImageBitmap(await r.blob())};
  const pics=await Promise.all(['images/asleep.webp','images/alive.webp','images/mask.png'].map(load));
  await Promise.race([document.fonts.load('600 80px Cinzel',NAME.join('')),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  let bg,pg,quad;
  const setup=()=>{
  const com=SHADERS.common.trim();
  const make=(v,f)=>{const p=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,SHADERS[v].trim()],[gl.FRAGMENT_SHADER,com+SHADERS[f]]]){
      const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
      if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    gl.bindAttribLocation(p,0,'pos');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}
    return{p,u}};
  bg=make('bgv','bgf');pg=make('pv','pf');
  const tex=(unit,src)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
    for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(src){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D)}return t};
  pics.forEach((p,i)=>tex(i,p));tex(3);
  quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  };
  // No WebGL, or too slow a machine for it: the same scene is drawn with plain 2D canvas instead
  const plain=()=>{gl=null;const n=cv.cloneNode();cv.replaceWith(n);cv=n;ctx=cv.getContext('2d',{alpha:false})};
  if(gl)try{setup()}catch(e){console.warn(e);plain()}else plain();

  // The big name, painted in blue on its own sheet so the shader can put it behind her head
  const text=document.createElement('canvas'),g=text.getContext('2d');let words=[];
  const titles=()=>{
    words=[];const put=(t,x,y)=>{words.push({t,x,y,font:g.font,align:g.textAlign,c:g.fillStyle});g.fillText(t,x,y)};
    const k=Math.min(2,2048/Math.max(W,H));text.width=W*k;text.height=H*k;g.scale(k,k);
    g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';
    const font=s=>g.font=`600 ${s}px Cinzel,Georgia,serif`,pad=Math.min(52,Math.max(20,W*.034));
    let s;g.textBaseline='alphabetic';const foot=H-$('pitch').offsetHeight-Math.max(24,Math.min(56,H*.055)); // top of the headline block
    // one half on either side of the head (or the neck, on tall screens)
    const px=x=>(x/IW-base[2])/base[0],py=v=>(v/IH-base[3])/base[1];
    const l=px(tall?700:590),r=px(tall?918:1036),in_=tall?0:(r-l)*.07;
    font(100);const a=g.measureText(NAME[0]).width,b=g.measureText(NAME[1]).width;
    s=100*Math.min((l+in_-pad)/a,(W-pad-r+in_)/b);s=Math.min(s,H*.52);font(s);
    if(tall>1){font(100);s=100*(W-pad*2)/g.measureText(NAME.join('')).width;font(s);g.fillStyle='#00f';put(NAME.join(''),pad,foot-22)}
    else{const yy=Math.min(py(tall?600:400)+s*.35,foot-14);g.fillStyle='#00f';
    g.textAlign='right';put(NAME[0],l+in_,yy);g.textAlign='left';put(NAME[1],r-in_,yy)}
    g.globalCompositeOperation='source-over';
    if(gl){gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,text);gl.generateMipmap(gl.TEXTURE_2D)}
  };

  const build=()=>{
    W=hero.clientWidth;H=hero.clientHeight;
    dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((gl?2.6e6:1.3e6)/(W*H)))*quality;   // keeps phones and 4K screens smooth
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    tall=W/H<.62?2:W/H<1.15?1:0;   // 2 = phone: title goes under the picture
    // cover the screen; on tall screens show 700 picture-pixels across and let the rest fall into shadow
    let s=Math.max(W/IW,H/IH);if(tall)s=Math.max(W/IW,Math.min(s,W/610));
    const vw=W/s,vh=H/s,ox=Math.max(0,Math.min(IW-vw,HEAD-vw/2)),oy=tall?0:Math.max(0,(IH-vh)*.3);
    base=[1/s/IW,1/s/IH,ox/IW,oy/IH];
    const src=tall?TALL:WIDE,old=panes;
    panes=[...Array(N)].map((_,i)=>{
      const x=src[i*2]*W,y=src[i*2+1]*H,o=old[i];
      let poly=[[0,0],[W,0],[W,H],[0,H]],edges=[[1,0,W],[-1,0,0],[0,1,H],[0,-1,0]];
      for(let j=0;j<N;j++){if(j===i)continue;
        const X=src[j*2]*W,Y=src[j*2+1]*H,L=Math.hypot(X-x,Y-y),nx=(X-x)/L,ny=(Y-y)/L,d=nx*(x+X)/2+ny*(y+Y)/2,out=[];
        for(let q=0;q<poly.length;q++){const a=poly[q],b=poly[(q+1)%poly.length],da=nx*a[0]+ny*a[1]-d,db=nx*b[0]+ny*b[1]-d;
          if(da<=0)out.push(a);if(da*db<0){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
        if(out.length!==poly.length||out.some((v,q)=>v!==poly[q]))edges.push([nx,ny,d]);poly=out}
      edges=edges.filter(e=>poly.filter(v=>Math.abs(e[0]*v[0]+e[1]*v[1]-e[2])<.01).length>1).slice(0,14);
      const cx=poly.reduce((s,v)=>s+v[0],0)/poly.length,cy=poly.reduce((s,v)=>s+v[1],0)/poly.length;
      let buf;if(gl){buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(poly.flat()),gl.STATIC_DRAW);if(o?.buf)gl.deleteBuffer(o.buf)}
      const e=new Float32Array(42);edges.forEach((v,q)=>e.set(v,q*3));
      const reach=Math.max(...poly.map(v=>Math.hypot(v[0]-cx,v[1]-cy)))*1.5;
      return{x,y,cx,cy,poly,buf,n:poly.length,edges:e,ne:edges.length,reach,from:[cx,cy],on:o?.on||false,prog:o?.prog||0,hover:0}});
    titles();if(!gl)prep();
  };

  // ---- 2D version ----
  let still={},cut;
  const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w*dpr));c.height=Math.max(1,Math.ceil(h*dpr));const x=c.getContext('2d');x.scale(dpr,dpr);return[c,x]};
  const place=(x,p)=>x.drawImage(p,-base[2]/base[0],-base[3]/base[1],1/base[0],1/base[1]);
  const inset=(p,gap,rad)=>{ // the pane's outline, pulled in from the seam, corners rounded
    const o=p.poly,T=Math.min(W,H)*.035,sg=o.reduce((s,v,i)=>{const w=o[(i+1)%o.length];return s+v[0]*w[1]-w[0]*v[1]},0)>0?1:-1;
    const q=[],L=[];o.forEach((v,i)=>{const w=o[(i+1)%o.length],l=Math.hypot(w[0]-v[0],w[1]-v[1]);if(l<T)return; // skip slivers
      const nx=(w[1]-v[1])/l*sg,ny=-(w[0]-v[0])/l*sg;q.push(v);L.push([nx,ny,nx*v[0]+ny*v[1]-gap])});const n=L.length;
    const V=L.map((a,i)=>{const b=L[(i+1)%n],d=a[0]*b[1]-a[1]*b[0];return Math.abs(d)<1e-4?q[(i+1)%n]:[(a[2]*b[1]-a[1]*b[2])/d,(a[0]*b[2]-a[2]*b[0])/d]});
    const P=new Path2D(),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];P.moveTo(...m(V[n-1],V[0]));
    V.forEach((v,i)=>P.arcTo(...v,...m(v,V[(i+1)%n]),rad));P.closePath();return P};
  const prep=()=>{
    if(!cut){cut=document.createElement('canvas');cut.width=IW;cut.height=IH;const x=cut.getContext('2d',{willReadFrequently:true});
      x.drawImage(pics[2],0,0);const m=x.getImageData(0,0,IW,IH).data;x.clearRect(0,0,IW,IH);x.drawImage(pics[1],0,0);
      const d=x.getImageData(0,0,IW,IH);for(let i=0;i<m.length;i+=4)d.data[i+3]=Math.max(m[i],m[i+1]);x.putImageData(d,0,0)}
    const shade=(x,far)=>{if(tall){const h=1/base[1],y=-base[3]/base[1],f=x.createLinearGradient(0,y+h*.76,0,y+h*.98);f.addColorStop(0,far+'0)');f.addColorStop(1,far+'1)');x.fillStyle=f;x.fillRect(0,y+h*.75,W,H)}
      const f=x.createLinearGradient(0,H*.72,0,H);f.addColorStop(0,'#0000');f.addColorStop(1,'#000a');x.fillStyle=f;x.fillRect(0,0,W,H)};
    const full=(src,far)=>{const[c,x]=sheet(W,H);x.fillStyle='#14110e';x.fillRect(0,0,W,H);src(x);shade(x,far);return c};
    // soft focus without filters: shrink, then enlarge
    const tiny=document.createElement('canvas');tiny.width=IW/6;tiny.height=IH/6;const tx=tiny.getContext('2d');tx.imageSmoothingQuality='high';tx.drawImage(pics[0],0,0,tiny.width,tiny.height);
    const grey=full(x=>{x.imageSmoothingQuality='high';place(x,tiny);x.globalAlpha=.35;place(x,pics[0]);x.globalAlpha=1;x.fillStyle='rgba(74,80,92,.22)';x.fillRect(0,0,W,H)},'rgba(38,38,40,');
    still.alive=full(x=>place(x,pics[1]),'rgba(52,40,28,');
    const[fr,fx]=sheet(W,H);place(fx,cut);still.front=fr;
    const small=Math.min(W,H),gap=Math.max(3,small*.0062),bev=Math.max(9,small*.02);
    panes.forEach(p=>{
      const path=inset(p,gap,bev*1.3),xs=p.poly.map(v=>v[0]),ys=p.poly.map(v=>v[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
      const face=(img,hi,k)=>{const[c,x]=sheet(w,h);x.translate(-x0,-y0);x.save();x.clip(path);
        x.drawImage(img,p.cx-p.cx*1.015,p.cy-p.cy*1.015,W*1.015,H*1.015);
        const l=x.createLinearGradient(x0,y0,x0+w,y0+h);l.addColorStop(0,hi+k+')');l.addColorStop(.45,hi+'.06)');l.addColorStop(1,hi+'.45)');
        x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=bev*1.6;x.stroke(path);x.strokeStyle=l;x.lineWidth=bev*.55;x.stroke(path);
        x.globalAlpha=.07;x.fillStyle='#fff';x.beginPath();const sx=x0+w*.3;x.moveTo(sx,y0);x.lineTo(sx+w*.16,y0);x.lineTo(sx-h*.5+w*.16,y0+h);x.lineTo(sx-h*.5,y0+h);x.fill();
        x.restore();return c};
      Object.assign(p,{path,x0,y0,w,h,grey:face(grey,'rgba(215,226,245,','.95'),gold:face(still.alive,'rgba(255,236,196,','.95')})});
  };
  const say=(x,o,col)=>{x.font=o.font;x.textAlign=o.align;x.textBaseline='alphabetic';x.fillStyle=col;x.fillText(o.t,o.x,o.y)};
  const draw2=()=>{
    const x=ctx,f=ease(fin);x.setTransform(dpr,0,0,dpr,0,0);x.globalAlpha=1;
    if(seam<=0||shat>0){
      const z=1+.03*f+zoom*(tall?.7:1.05),ox=W*(1-z)*(zoom>.01?mx:.5),oy=H*(1-z)*(zoom>.01?my:.45);
      if(zoom>.01){x.fillStyle='#14110e';x.fillRect(0,0,W,H);x.save();x.translate(ox,oy);x.scale(z,z);place(x,pics[1]);x.restore();if(tall){x.globalAlpha=1-ease(zoom);x.drawImage(still.alive,0,0,W,H);x.globalAlpha=1}}
      else x.drawImage(still.alive,ox,oy,W*z,H*z);
      const a=f*(1-ease(zoom*1.5));if(a>0){x.globalAlpha=a;words.filter(o=>o.c==='#0000ff').forEach(o=>say(x,o,'#f7edd9'));if(tall<2)x.drawImage(still.front,ox,oy,W*z,H*z);x.globalAlpha=1}
    }
    if(seam>0){x.globalAlpha=ease(seam);
      if(shat<=0){x.fillStyle='#8b877f';x.fillRect(0,0,W,H)}
      const lw=Math.max(7,Math.min(W,H)*.0135);
      panes.forEach(p=>{if(!p.prog&&shat<=0)return;x.save();x.globalAlpha=ease(seam)*ease(p.prog*1.4-.3);x.lineWidth=lw;const sh=(time*.12+p.x/W)%1,l=x.createLinearGradient(p.x0,p.y0,p.x0+p.w,p.y0+p.h);
        l.addColorStop(0,'#c58322');l.addColorStop(Math.max(.02,sh*.96),'#ffdf8e');l.addColorStop(1,'#b26f16');x.strokeStyle=l;x.beginPath();p.poly.forEach((v,i)=>i?x.lineTo(...v):x.moveTo(...v));x.closePath();x.stroke();x.restore()});
      x.globalAlpha=1}
    if(shat<1)panes.forEach((p,i)=>{
      const D=Math.max(W,H),dx=p.cx-W/2,dy=p.cy-H*.45,far=Math.hypot(dx,dy)/D,q=Math.max(0,Math.min(1,(shat-far*.27)/.7));if(q>=1)return;
      const e=calm?0:q*q*(1.4-.4*q),a=rnd(i),b=rnd(i+20),c=rnd(i+40),k=1+e*(.5+1.4*b);
      x.save();x.globalAlpha=1-ease((q-.35)/.65);
      x.translate(p.cx+dx*e*2.2+(a-.5)*D*.12*e,p.cy+dy*e*2+D*.16*e*e);x.rotate((c-.5)*2.2*e);x.transform(k*Math.cos((b-.5)*2.6*e),(a-.5)*.7*e,(c-.5)*.7*e,k*Math.cos((a-.5)*2.6*e),0,0);x.translate(-p.cx,-p.cy);
      if(p.prog<1)x.drawImage(p.grey,p.x0,p.y0,p.w,p.h);
      if(p.hover>.01){x.save();x.globalAlpha*=p.hover*.16;x.fillStyle='#dfe8ff';x.fill(p.path);x.restore()}
      if(p.prog>=1)x.drawImage(p.gold,p.x0,p.y0,p.w,p.h);
      else if(p.prog>0){ // smoke edge: ragged, soft, gold-lit
        const blob=o=>{const P=new Path2D();for(let j=0;j<=72;j++){const t=j/72*Math.PI*2,n=.78+.13*Math.sin(t*3+i)+.08*Math.sin(t*7+i*2+time)+.05*Math.sin(t*13-i),R=Math.max(0,p.prog*p.reach*1.75*n+o);P.lineTo(p.from[0]+Math.cos(t)*R,p.from[1]+Math.sin(t)*R)}return P};
        x.save();x.clip(p.path);[[14,.25],[6,.3],[-3,.45],[-12,1]].forEach(([o,v])=>{x.save();x.clip(blob(o));x.globalAlpha=v;x.drawImage(p.gold,p.x0,p.y0,p.w,p.h);x.restore()});
        x.globalCompositeOperation='lighter';x.strokeStyle='#f0a838';[[34,.10],[20,.14],[8,.3]].forEach(([w,v])=>{x.lineWidth=w;x.globalAlpha=v*(1-p.prog*.6);x.stroke(blob(0))});x.restore()}
      x.restore()});
    if(fin>.1||panes.some(p=>p.on)){x.fillStyle='#ffc65c';const live=fin>.1;for(let i=0;i<46;i++){const X=(rnd(i+60)*W+Math.sin(time*.3+i)*18),Y=H-((rnd(i+120)*H+time*(9+10*rnd(i+9)))%H);
      if(!live){const p=panes[at(X,Y)];if(p.prog<1)continue}x.globalAlpha=.3+.45*Math.sin(time*2+i)**2;x.beginPath();x.arc(X,Y,.9+1.3*rnd(i),0,7);x.fill()}x.globalAlpha=1}
  };

  const clear=(i,x,y)=>{
    const p=panes[i];if(phase!=='asleep'||p.on)return;
    p.on=true;p.from=x==null?[p.cx,p.cy]:[x,y];if(panes.every(q=>q.on)){phase='full';wait=0}
  };
  const at=(x,y)=>panes.reduce((b,p,i)=>{const d=Math.hypot(p.x-x,p.y-y);return d<b[1]?[i,d]:b},[0,1e9])[0];
  const listen=()=>{
  const sweep=e=>{const b=cv.getBoundingClientRect();for(const q of e.getCoalescedEvents?.().concat(e)||[e]){const x=q.clientX-b.left,y=q.clientY-b.top;clear(at(x,y),x,y)}};
  cv.addEventListener('pointerdown',sweep);
  cv.addEventListener('pointermove',e=>{sweep(e);tx=e.clientX/W;ty=e.clientY/H});
  cv.addEventListener('pointerleave',()=>tx=ty=.5);
  };listen();
  // the studio's name in the menu closes the glass again
  $('brand').addEventListener('click',()=>{if(phase==='alive')phase='return'});

  const go=(v,to,step)=>v<to?Math.min(to,v+step):Math.max(to,v-step);
  const step=dt=>{
    time+=dt;
    mx+=(tx-mx)*Math.min(1,dt*5);my+=(ty-my)*Math.min(1,dt*5);
    panes.forEach((p,i)=>{p.prog=go(p.prog,p.on?1:0,dt/(p.on?1.25:.7))});
    if(phase==='full'&&(wait+=dt)>1.35){phase='open'}
    if(phase==='open'){shat=go(shat,1,dt/(calm?.5:2.1));if(shat===1&&fin===1)phase='alive'}
    if(phase==='return'){shat=go(shat,0,dt/(calm?.4:1.3));
      if(shat===0){panes.forEach(p=>p.on=false);phase='asleep'}}
    const open=phase==='open'||phase==='alive';
    fin=go(fin,open&&shat>.3?1:0,dt/(open?1.1:.6));seam=go(seam,open?0:1,dt/(open?.8:1.1));
  };
  const draw=()=>{
    if(!gl)return draw2();
    // gentle push-in as the glass goes, plus pointer drift and the closer look
    const z=1+.035*ease(fin)+zoom*(tall?.7:1.05)+.018,k=1/z,px=.5+(mx-.5)*(.25+zoom*.95),py=.45+(my-.5)*(.25+zoom*1.0);
    const view=[base[0]*k,base[1]*k,base[2]+base[0]*W*(1-k)*px,base[3]+base[1]*H*(1-k)*Math.max(0,Math.min(1,py))];
    gl.viewport(0,0,cv.width,cv.height);
    const share=u=>{gl.uniform1i(u.A,0);gl.uniform1i(u.B,1);gl.uniform1i(u.M,2);gl.uniform1i(u.T,3);
      gl.uniform2f(u.S,W,H);gl.uniform4fv(u.V,view);gl.uniform1f(u.time,calm?0:time);
      gl.uniform1f(u.fin,ease(fin));gl.uniform1f(u.portrait,tall);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.life,1-ease(zoom*1.5))};
    gl.disable(gl.BLEND);gl.useProgram(bg.p);share(bg.u);
    gl.uniform3fv(bg.u.seeds,panes.flatMap(p=>[p.x,p.y,p.prog]));gl.uniform1f(bg.u.seam,seam);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
    if(shat>=1)return;
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);
    const u=pg.u;gl.useProgram(pg.p);share(u);const D=Math.max(W,H),small=Math.min(W,H);
    gl.uniform1f(u.gap,Math.max(3,small*.0062));gl.uniform1f(u.bevel,Math.max(11,small*.024));gl.uniform2f(u.mouse,mx,my);
    panes.forEach((p,i)=>{
      const dx=p.cx-W/2,dy=p.cy-H*.45,far=Math.hypot(dx,dy)/D,late=far*.45,q=Math.max(0,Math.min(1,(shat-late*.6)/(1-.3)));
      if(q>=1)return;const f=calm?0:q*q*(1.4-.4*q),a=rnd(i),b=rnd(i+20),c=rnd(i+40);
      gl.uniform2f(u.mid,p.cx,p.cy);gl.uniform2f(u.push,dx*f*1.5+(a-.5)*D*.12*f,dy*f*1.3+(D*.16)*f*f);
      gl.uniform1f(u.depth,D*(.2+.55*b)*f+p.hover*6);
      gl.uniform3f(u.rot,(a-.5)*4.4*f+p.hover*(my-.5)*.05,(b-.5)*4.4*f-p.hover*(mx-.5)*.05,(c-.5)*2.2*f);
      gl.uniform1f(u.alpha,1-ease((q-.45)/.55));gl.uniform1f(u.prog,p.prog);gl.uniform1f(u.reach,p.reach);gl.uniform1f(u.hover,p.hover);
      gl.uniform1f(u.id,i);gl.uniform2fv(u.from,p.from);gl.uniform3fv(u.edges,p.edges);gl.uniform1i(u.ne,p.ne);
      gl.bindBuffer(gl.ARRAY_BUFFER,p.buf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_FAN,0,p.n)});
  };
  build();const ro=new ResizeObserver(()=>{if(hero.clientWidth!==W||hero.clientHeight!==H){build();draw()}});ro.observe(hero);
  let seenNow=true;const io=new IntersectionObserver(e=>seenNow=e.at(-1).isIntersecting);io.observe(hero);   // rest while scrolled past
  let last=0,run=true,slow=0,seen=0;
  const loop=t=>{if(!run)return;if(!seenNow){last=0;return void requestAnimationFrame(loop)}step(Math.min(.05,(t-last)/1000||0));
    // still slow after a moment? draw fewer pixels, then switch to the 2D version
    if(gl&&last&&++seen>5&&t-last<1500){slow+=t-last;if(seen===17){const ms=slow/12;seen=slow=0;
      if(ms>45){if(quality>.5&&ms<140)quality*=.7;else{quality=1;plain();listen()}build()}}}
    last=t;draw();requestAnimationFrame(loop)};
  requestAnimationFrame(loop);
  self.wall={clear,step,draw,stop:()=>run=false};   // handy for recording it frame by frame
};
start().catch(e=>{console.error(e);root.classList.add('flat')});
}
