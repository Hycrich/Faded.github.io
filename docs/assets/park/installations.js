// Z-up, in metres. Build the sculptures once in the same packed vertex format
// as the park. Coordinates within each group are relative to its ground anchor.
window.createParkInstallations=function(){
  const vertices=[],indices=[],groups=[],smooth=[];
  const {sin,cos,PI,exp}=Math,tau=2*PI;
  let origin;
  function group(x,y,z,build){
    origin=[x,y,z];
    const start=indices.length,first=vertices.length;
    build();
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=first;i<vertices.length;i+=4)for(let j=0;j<3;j++){
      lo[j]=Math.min(lo[j],vertices[i+j]);hi[j]=Math.max(hi[j],vertices[i+j]);
    }
    const center=lo.map((v,i)=>(v+hi[i])/2);
    groups.push({start,count:indices.length-start,x:center[0],y:center[1],z:center[2],
      r:Math.hypot(...center.map((v,i)=>v-lo[i]))});
  }
  // Hex is sRGB in drawing order. Alpha carries the park's emission value.
  const paint=(hex,light=0)=>(hex>>16)|(hex&0xff00)|((hex&255)<<16)|(light<<24);
  function point([x,y,z],color){
    vertices.push(x+origin[0],y+origin[1],z+origin[2],color);
  }
  function box(cx,cy,cz,w,d,h,color){
    const p=[cx,cy,cz],size=[w,d,h];
    for(let i=0;i<3;i++)for(const s of [-1,1]){
      const j=(i+1)%3,k=(i+2)%3;
      grid(1,1,color,(u,v)=>{
        const q=p.slice();
        q[i]+=s*size[i]/2;q[j]+=(u-.5)*size[j];q[k]+=(v-.5)*size[k];
        return q;
      });
    }
  }
  function grid(cols,rows,color,at){
    const first=vertices.length/4;
    if(color===porcelain||color===bone)smooth.push({first,cols,rows});
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      point(at(u,v),typeof color==='function'?color(u,v):color);
      if(i&&j){
        const d=first+j*(cols+1)+i,a=d-cols-2;
        indices.push(a,a+1,d,a,d,d-1);
      }
    }
  }
  // Use tangents across adjacent rings rather than individual triangle normals.
  // Wrap the seam and borrow the next ring's tangent at a collapsed pole.
  function surfaceNormals(){
    const start=smooth[0].first;
    const last=smooth.at(-1);
    const count=last.first+(last.cols+1)*(last.rows+1)-start;
    const data=new Int8Array(4*512*Math.ceil(count/512));
    for(const {first,cols,rows} of smooth){
      const step=cols+1;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const k=first+j*step+i;
        const left=4*(first+j*step+(i+cols-1)%cols),right=4*(first+j*step+(i+1)%cols);
        const low=4*(j?k-step:k),high=4*(j<rows?k+step:k);
        let dx=vertices[right]-vertices[left],dy=vertices[right+1]-vertices[left+1],dz=vertices[right+2]-vertices[left+2];
        if(dx*dx+dy*dy+dz*dz<1e-12){
          const shift=(j? -4:4)*step;
          dx=vertices[right+shift]-vertices[left+shift];
          dy=vertices[right+shift+1]-vertices[left+shift+1];
          dz=vertices[right+shift+2]-vertices[left+shift+2];
        }
        const n=unit(cross([dx,dy,dz],[vertices[high]-vertices[low],vertices[high+1]-vertices[low+1],vertices[high+2]-vertices[low+2]]));
        for(let c=0;c<3;c++)data[4*(k-start)+c]=Math.round(127*n[c]);
      }
    }
    return {start,count,data};
  }
  function oval(center,scale,color,n=16,m=10){
    if(color===porcelain){n=Math.max(32,n);m=Math.max(18,m);}
    grid(n,m,color,(u,v)=>{
      const a=u*tau,b=(v-.5)*PI;
      return [center[0]+scale[0]*cos(b)*sin(a),center[1]-scale[1]*cos(b)*cos(a),center[2]+scale[2]*sin(b)];
    });
  }
  const unit=v=>{
    const len=Math.hypot(...v)||1;
    return v.map(x=>x/len);
  };
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  function spline(path,t){
    const p=t*(path.length-1),i=Math.min(path.length-2,Math.floor(p)),f=p-i;
    const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
    return b.map((x,k)=>x+.5*f*(c[k]-a[k]+f*(2*a[k]-5*x+4*c[k]-d[k]+f*(3*(x-c[k])+d[k]-a[k]))));
  }
  // Parallel transport the section along a curve so curls and cuffs don't twist.
  function tube(path,color,n=10,steps=4){
    if(color===porcelain){n=Math.max(28,n);steps=Math.max(7,steps);}
    const last=(path.length-1)*steps;
    let right,up,p;
    grid(n,last,color,(u,v)=>{
      if(!u){
        p=spline(path,v);
        const a=spline(path,Math.max(0,v-.001)),b=spline(path,Math.min(1,v+.001));
        const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
        right??=Math.abs(dir[0])<.9?[1,0,0]:[0,1,0];
        up=unit(cross(dir,right));right=cross(up,dir);
      }
      const r=Math.max(0,p[3]);
      return [0,1,2].map(i=>p[i]+r*(right[i]*cos(tau*u)+up[i]*sin(tau*u)));
    });
  }
  function rod(a,b,r,color,n=8){tube([[...a,r],[...b,r]],color,n,1);}
  function lathe(path,color,n=32){
    grid(n,path.length-1,color,(u,v)=>{
      const [z,w,d,y=0]=path[Math.round(v*(path.length-1))];
      return [w*sin(tau*u),y-d*cos(tau*u),z];
    });
  }
  const ink=paint(0x26212e,17),seam=paint(0x484053,17),skin=paint(0xb4a6bb,17);
  const knit=paint(0x79788e,21),band=paint(0x9793ab,17),edge=paint(0x58546b,17);
  const ivory=paint(0xfff9ec,13),brass=paint(0xc48546,14),glow=paint(0xffc46f,81);
  const steel=paint(0x465365,8),red=paint(0xdb3148,14);

  function puppetHead(){
    // The forehead, lids, cheekbones, nose and jaw share one continuous skin.
    // The same surface function locates the seams and inset eyes.
    const profile=[[11.35,.1,.1,-.9],[11.62,1.6,1.6,-.94],[12.3,2.76,2.7,-.51],
      [13.35,3.57,3.28,-.24],[14.8,4.01,3.64,-.08],[16.5,4.14,3.85,0],
      [18,3.83,3.66,.1],[19.4,3.02,3,.15],[20.37,1.53,1.65,.23],[20.66,0,0,.27]];
    const bell=(x,z)=>exp(-x*x-z*z);
    function relief(x,z){
      const dx=Math.abs(x)-1.79;
      return .51*bell(dx/1.02,(z-16.64)/.87)-.23*bell(dx/1.3,(z-17.66)/.47)
        -.32*bell(dx/1.31,(z-15.06)/.87)-.48*bell(x/.41,(z-16.07)/1.08)
        -.75*bell(x/.53,(z-15.54)/.44)-.24*bell(x/1.04,(z-14.23)/.43)
        -.55*bell(x/1.39,(z-12.72)/.74);
    }
    function front(x,z){
      let lo=0,hi=1;
      for(let i=0;i<13;i++){
        const t=(lo+hi)/2;
        if(spline(profile,t)[0]<z)lo=t;else hi=t;
      }
      const [,w,d,y]=spline(profile,(lo+hi)/2);
      return y-d*Math.sqrt(Math.max(0,1-(x/w)**2))+relief(x,z);
    }
    grid(112,80,(u,v)=>{
      const [z,w]=spline(profile,v),x=w*sin(tau*u);
      const k=cos(tau*u)>0?1-.52*bell((Math.abs(x)-1.78)/1.31,(z-16.58)/1.04)
        -.21*bell(x/.76,(z-15.22)/.3)-.25*bell(x/1.24,(z-14.02)/.38):1;
      return paint((Math.round(183*k)<<16)|(Math.round(170*k)<<8)|Math.round(189*k),17);
    },(u,v)=>{
      const [z,w,d,y]=spline(profile,v),x=w*sin(tau*u);
      return [x,y-d*cos(tau*u)+relief(x,z)*Math.max(0,cos(tau*u)),z];
    });
    function line(path,color){
      tube(path.map(([x,z,r])=>[x,front(x,z)-.04,z,r]),color,9);
    }
    for(const s of [-1,1]){
      // Almond-shaped sockets with a raised lid and crossed white stitches.
      const eye=(u,v)=>{
        const a=2*u-1,x=s*(1.79+1.06*a),z=16.65-.18*a+(.67*v-.54*(1-v))*sin(PI*u)**.78;
        return [x,front(x,z)-.072-.19*sin(PI*u)*sin(PI*v),z];
      };
      grid(26,12,paint(0x393543,17),eye);
      for(const v of [0,1]){
        const rim=Array.from({length:19},(_,i)=>[...eye(i/18,v),v?.073:.046]);
        if(v)rim.push([s*3.14,front(s*3.14,16.19),16.19,.006]);
        tube(rim,v?ink:seam,8,2);
      }
      for(const slope of [-1,1]){
        const stitch=Array.from({length:9},(_,i)=>{
          const a=i/4-1,x=s*(1.76+.315*a),z=16.71+slope*.28*a;
          return [x,front(x,z)-.32,z,.056];
        });
        tube(stitch,paint(0xe0ecff,62),8,1);
      }
      oval([s*.32,front(s*.32,15.4)-.025,15.4],[.129,.06,.076],edge);
      oval([s*3.86,-.14,14.51],[.57,.57,.98],skin,22);
      oval([s*4.05,-.53,14.55],[.28,.27,.58],band);
      tube([[s*2.89,front(s*2.89,14.05)-.13,14.05,.21],[s*3.13,-2.05,13.39,.21],
        [s*3.17,-1.03,12.96,.19],[s*2.72,.14,12.4,.17]],ink,12,6);
      line([[s*.94,14.01,.034],[s*1.04,13.48,.04],[s*1,12.66,.034],[s*.74,12.11,.024],[0,11.97,.018]],edge);
    }
    grid(24,5,ink,(u,v)=>{
      const x=(u-.5)*2,z=13.99+sin(u*PI)*(.025+v*.22);
      return [x,front(x,z)-.055,z];
    });
    line([[-1,13.99,.025],[-.52,14.23,.07],[0,14.28,.065],[.52,14.23,.07],[1,13.99,.025]],band);
    line([[-1,13.94,.012],[0,13.95,.09],[1,13.94,.012]],skin);
    // Layered locks and the high, off-centre part, including the back view.
    oval([0,1.37,16.43],[4.64,3.48,4.84],ink,40,25);
    function lock(path){
      tube(path,(u)=>paint([0x211e29,0x2d2836,0x25212e,0x312b39][Math.round(u*24)%4],17),24,6);
    }
    for(const s of [-1,1]){
      const curl=(path)=>lock(path.map(([x,y,z,r])=>[s*x,y,z,r]));
      curl([[0,-1.6,20.48,.58],[1.68,-2.27,20.52,1.24],[3.36,-2.47,19.6,.93],[4.07,-2.82,18.6,.61],[5.26,-3.07,18.04,0]]);
      curl([[1.1,-.3,20.19,.8],[3.09,-1.1,19.44,1.25],[4.23,-1.92,17.72,1.01],[5.31,-2.38,16.73,.62],[6.67,-2.33,16.43,0]]);
      curl([[3.53,-.62,18,.8],[4.03,-1.82,16.6,.62],[3.68,-2.12,16.09,.49],[3.37,-2.11,16.49,0]]);
      curl([[3.82,.1,17.2,.92],[4.43,-.5,15.94,.91],[4.87,-.88,15.2,.61],[6.18,-.96,14.41,0]]);
      curl([[3.81,-.4,15.93,.52],[3.77,-1.04,14.86,.46],[4.02,-1.16,14.12,.36],[3.51,-1.11,13.61,0]]);
      for(let i=0;i<4;i++){
        const h=15.85-i*1.54;
        curl([[2.47,2.22,h+1.17,1.32],[3.31,1.88,h,1.21],[3.97,1.42,h-1.32,.77],
          [5.82-i*.19,.91,h-2.48,0]]);
      }
    }
    for(let i=-3;i<=3;i++)lock([[i*.93,2.6,17.1,1.05],[i*.98,3.09,13.7,1.24],
      [i*1.14,3.42,10.65,.89],[i*1.52,4.17,8.05+.63*sin(i*2),0]]);
    lock([[-.51,-1.62,20.46,.56],[.57,-2.35,21.27,.89],[1.38,-2.89,21.06,.73],[1.77,-3.64,20.13,0]]);
  }

  function giant(){
    lathe([[0,0,0],[.05,4.02,2.75],[.46,4.8,3.33],[3.7,5.36,3.28],[6.65,5.66,3.04],
      [7.42,5.24,2.85],[8,3.41,2.25],[8.39,2.35,2.04],[9.13,2.17,1.96]],knit,64);
    lathe([[8.9,1.84,1.76],[10.92,1.89,1.73],[12.55,1.76,1.79]],skin);
    lathe([[8.61,2.21,2.06],[8.72,2.39,2.23],[9.39,2.37,2.24],[9.67,2.14,2.05],[9.77,1.83,1.78]],band,48);
    lathe([[9.7,2.08,2],[9.8,2.1,2],[9.92,2.03,1.97],[10,1.8,1.75]],edge,48);
    function sash(u,v){
      const x=(u-.5)*10.38,z=4.43+.515*x+(v-.5)*1.52;
      const width=5.23+.41*Math.min(1,z/6);
      return [x,-.21-(3.39-.047*z)*Math.sqrt(1-(x/width)**2),z];
    }
    grid(44,4,band,sash);
    for(const v of [0,1])tube(Array.from({length:24},(_,i)=>[...sash(i/23,v),.083]),edge,8,2);
    grid(10,12,band,(u,v)=>[(u-.5)*1.61,-3.48+.085*v,.28+4*v]);
    for(const s of [-1,1]){
      tube([[s*4.3,0,5.75,2.07],[s*5.69,.07,5.1,1.98],[s*8.32,-.13,2.88,1.74],
        [s*10.16,-.91,1.85,1.76],[s*11.2,-3.11,1.73,1.72],[s*11.6,-5.9,1.64,1.58]],knit,26,6);
      for(const [x,y,z,dx,dy,dz,r] of [[8.51,-.23,2.76,.73,-.16,-.5,1.81],
        [10.54,-1.5,1.8,.41,-.82,-.07,1.89],[11.5,-5.1,1.68,.1,-1,-.03,1.74]]){
        tube([[-.65,r-.24],[-.56,r+.06],[-.46,r], [.45,r],[.54,r+.08],[.65,r-.19]]
          .map(([d,radius])=>[s*(x+d*dx),y+d*dy,z+d*dz,radius]),band,28,2);
      }
      oval([s*11.68,-6.48,1.34],[1.86,2.07,1.37],knit,28,16);
      oval([s*11.72,-7.78,.93],[1.99,2.01,.94],skin,30,17);
      // Knuckles are separate from the tapered phalanges.
      for(let i=0;i<4;i++){
        const dx=i-1.5,len=[3.57,3.89,3.56,2.93][i];
        const finger=t=>[s*(11.78+dx*(.86+.53*t)), -8.68-len*t+.13*dx*dx, .32+.56*(1-t)**2];
        const r=.427-.028*Math.abs(dx);
        for(const t of [0,.42,.77])oval(finger(t),[r,r,r*.94],band,12,8);
        for(const [a,b] of [[0,.42],[.42,.77],[.77,1]]){
          tube([[...finger(a),r*.87],[...finger((a+b)/2),r*(1-.18*a)],[...finger(b),b===1?.17:r*.8]],skin,12,3);
        }
        oval(finger(1),[.18,.18,.17],skin,10,6);
      }
      tube([[s*10.26,-7.47,1,.68],[s*9.37,-8.42,.72,.46],[s*8.83,-9.28,.42,.37],[s*8.82,-9.67,.4,.05]],skin,16);
    }
    // Tilt the face a little toward visitors at ground level.
    const head=vertices.length;
    puppetHead();
    for(let i=head;i<vertices.length;i+=4){
      const y=vertices[i+1]-origin[1],z=vertices[i+2]-origin[2]-12;
      vertices[i+1]=origin[1]+cos(.135)*y-sin(.135)*z;
      vertices[i+2]=origin[2]+12+sin(.135)*y+cos(.135)*z;
    }
  }

  // Tensioned fabric pinwheels, folded away from a lit centre boss.
  function mast(height){
    rod([0,0,0],[0,0,height],.105,steel);
    oval([0,0,.14],[.54,.54,.2],ivory);
    oval([0,-.54,height],[.22,.32,.22],glow);
  }
  function pinwheel(r,angle){
    for(let i=0;i<4;i++){
      const a=angle+i*PI/2;
      for(const side of [-1,1]){
        grid(6,10,side===1?paint(0x579ad5,13):ivory,(u,v)=>{
          const x=r*v*(1-.35*u*u),y=side*r*u*v*(side===1?.76:.45);
          const depth=-.42-r*(.35*sin(v*PI)*(1-u)+.13*u*v*side);
          return [x*cos(a)-y*sin(a),depth,x*sin(a)+y*cos(a)];
        });
      }
    }
  }
  function mushroom(x,y,h,r){
    tube([[x,y,0,.29*r],[x+.08*r,y,h*.56,.18*r],[x,y,h,.21*r]],ivory,14);
    grid(28,8,paint(0x3980bc,15),(u,v)=>{
      const w=r*cos(v*PI/2);
      return [x+w*cos(u*tau),y+w*sin(u*tau),h+r*.69*sin(v*PI/2)+.06*w*sin(7*u*tau)];
    });
    oval([x,y,h],[r*.98,r*.98,.083],ivory,28,8);
    for(let i=0;i<9;i++)oval([x+r*.77*cos(i*tau/9),y+r*.77*sin(i*tau/9),h+r*.427],
      [r*.105,r*.105,r*.066],glow,10,6);
  }
  const porcelain=paint(0xf1f0f8,9),joint=paint(0x2b3240,8),copper=paint(0xe48339,13);
  const blue=paint(0x2477be,14),cobalt=paint(0x183890,13);
  function ring(center,r,thickness,color,vertical=false){
    grid(24,6,color,(u,v)=>{
      const radius=r+thickness*cos(v*tau),a=radius*cos(u*tau),b=radius*sin(u*tau),c=thickness*sin(v*tau);
      return [center[0]+a,center[1]+(vertical?c:b),center[2]+(vertical?b:c)];
    });
  }
  function disc(x,y,z,r,h,color){
    rod([x,y,z-h/2],[x,y,z+h/2],r,color,24);
    oval([x,y,z+h/2],[r,r,.045],color,24,4);
  }
  function hoof(x,y,r,color){
    tube([[x,y,.02,r*1.16],[x,y,.18,r*1.18],[x,y,.39,r],[x,y,.71,.72*r]],color,20);
    oval([x,y,.09],[r*1.18,r*1.18,.12],color);
    ring([x,y,.23],r*1.08,.044,brass);
  }
  // The two hollow animals face each other across the flower. Each carries
  // a different miniature fairground inside its open porcelain shell.
  function giraffe(){
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=s*2.16,y=t*1.06;
      const foot=x+(s===1?1.58:-.64)+t*.47,dy=y*1.3;
      const knee=[x+(s===1?.24:-.62)+t*.18,y*1.13,2.84];
      tube([[foot,dy,.54,.32],[foot*.66+knee[0]*.34,dy,1.28,.235],[...knee,.27],
        [x,y,4.83,.43],[x,y,5.42,.54]],porcelain,18);
      oval([x,y,5.21],[.61,.62,.56],porcelain);
      oval(knee,[.294,.304,.306],joint);
      hoof(foot,dy,.426,porcelain);
    }
    // Open, cut-away bowl with a recessed stair on the visitor side.
    grid(72,16,porcelain,(u,v)=>{
      const a=tau*u,cut=cos(a)>.9&&Math.abs(sin(a))<.26;
      const arc=v*(cut?.83:1.54);
      return [4.02*sin(a)*sin(arc),-1.97*cos(a)*sin(arc),7.14-2.24*cos(arc)];
    });
    oval([0,0,5.91],[3.42,1.67,.34],joint,32);
    tube([[-3.25,0,6.47,.78],[-4.27,.1,7.12,.51],[-5.06,.31,7.88,.18],[-5.33,.4,8.58,0]],porcelain,16);
    // Sloping shoulder socket and bowed, segmented neck.
    tube([[2.65,0,6.35,1.45],[3.23,0,7.1,1.57],[3.79,0,7.38,1.19],[4.02,0,7.28,.91]],porcelain,28);
    for(const s of [-1,1]){
      oval([3.49,s*1.21,7.12],[.49,.22,.53],joint);
      oval([3.49,s*1.39,7.12],[.2,.088,.22],brass);
    }
    tube([[3.7,0,7.25,1.05],[5.01,-.07,6.74,.94],[6.62,-.34,5.67,.75],
      [7.65,-.71,4.33,.59],[8.13,-.91,3.21,.48]],porcelain,28,7);
    for(const [x,z,r] of [[7.33,4.84,.687],[7.79,4.03,.577]]){
      const y=-.71-(x-7.65)*.37;
      rod([x-.038,y,z+.063],[x+.038,y,z-.063],r,joint,24);
    }
    tube([[8,-.84,3.83,.23],[8.22,-1,3.14,.73],[8.51,-1.12,2.62,.65],
      [8.67,-1.21,1.6,.41],[8.81,-1.3,1.29,.32],[8.85,-1.3,1.18,0]],porcelain,24);
    for(const s of [-1,1]){
      oval([8.42,-1.06+s*.656,2.99],[.102,.065,.137],joint);
      tube([[8.18,-.95+s*.24,3.18,.12],[8.08,-.83+s*.73,3.56,.196],[7.84,-.71+s*1.04,3.94,0]],porcelain);
      rod([8.51,-1+s*.27,3.37],[8.57,-.91+s*.37,3.99],.095,porcelain);
      oval([8.57,-.91+s*.37,3.99],[.128,.128,.128],brass);
    }
    // Tiny industrial city, with towers, catwalks and a winding slide.
    for(const [x,y,h,r] of [[-2.62,.12,2.11,.43],[-1.89,.6,3.31,.49],[-1.08,-.11,2.68,.38],
      [.06,.6,2.53,.62],[1.46,.23,2.07,.55],[2.32,-.07,1.79,.41]]){
      disc(x,y,6+h*.5,r,h,steel);
      for(let j=1;j<=4;j++)disc(x,y,6+h*j/4,r+.029,.13,j===4?copper:ivory);
      rod([x,y,6+h],[x,y,6+h+.36],.04,steel);
      oval([x,y,6+h+.36],[.095,.095,.095],glow,10,6);
    }
    for(let i=0;i<10;i++){
      const y=-2.27+.159*i,z=5.55+.204*i;
      rod([-.64,y,z],[.64,y,z],.126,red);
      for(const s of [-1,1])rod([s*.6,y,z],[s*.6,y,z+.46],.026,copper);
    }
    for(const s of [-1,1])rod([s*.6,-2.27,6.01],[s*.6,-.84,7.846],.049,copper);
    rod([-2.41,-.68,7.79],[1.51,-.68,7.79],.145,blue);
    tube([[.09,.29,8.85,.19],[1.43,-.72,8.27,.19],[2.19,-.93,7.63,.19],[2.57,-.59,6.88,.18]],blue);
    // Openwork observation globe.
    disc(1.51,.06,8.15,.46,.82,red);
    for(let j=0;j<10;j++){
      const a=j*PI/5;
      tube(Array.from({length:11},(_,k)=>{
        const t=k*PI/10;
        return [1.51+cos(a)*sin(t),.06+sin(a)*sin(t),9.34+cos(t),.03];
      }),brass,5,1);
    }
    ring([1.51,.06,9.34],1,.038,brass);
    oval([1.51,.06,9.33],[.24,.24,.24],glow);
    // Ivory rose held just above the lawn.
    const stem=paint(0x31724c);
    tube([[9.46,-1.43,0,.07],[9.75,-1.5,.5,.066],[9.86,-1.49,1.01,.08]],stem,10);
    tube([[9.69,-1.49,.31,.026],[9.26,-1.53,.48,.18],[8.76,-1.57,.52,0]],stem);
    tube([[9.76,-1.49,.51,.026],[10.18,-1.59,.62,.2],[10.66,-1.64,.81,0]],stem);
    for(let j=0;j<16;j++){
      const a=j*2.4,r=.16+.049*j;
      grid(10,5,j<5?glow:ivory,(u,v)=>{
        const angle=a+(u-.5)*1.45,d=r*(.37+.67*sin(PI*u))*v;
        return [9.86+d*cos(angle),-1.49+d*sin(angle),.91+v*(.67-.023*j)+.09*sin(PI*u)];
      });
    }
  }
  function pony(){
    // The rounded front haunches and lifted foreleg contrast with the long legs opposite.
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=2.51*s,y=t*1.04;
      const raised=s<0&&t>0;
      const knee=[x+(s<0?-.78:.54),y*1.23,raised?2.55:1.97];
      const foot=[knee[0]+(raised?.73:s*.3),y*1.42,raised?1.02:.12];
      tube([[x,y,4.22,.83],[x+.16*s,y*1.06,3.42,.86],[...knee,.63]],porcelain,22);
      oval(knee,[.646,.646,.65],joint,18);
      tube([[...foot,.69],[(foot[0]+knee[0])*.5,y*1.34,(foot[2]+knee[2])*.5,.655],
        [knee[0],knee[1],knee[2]-.15,.629]],porcelain,20);
      oval(foot,[.7,.7,.22],raised?copper:porcelain);
      if(!raised)ring([foot[0],foot[1],.25],.68,.05,brass);
    }
    oval([0,0,3.48],[3.66,1.66,.73],porcelain,36,18);
    for(const x of [-2.6,2.6])oval([x,0,4.1],[1.23,1.62,1.42],porcelain,24);
    for(const [z,r,x] of [[4.62,1.41,-2.66],[5.75,1.27,-2.74],[6.82,1.09,-2.96]]){
      tube([[x,0,z-.58,r-.17],[x,0,z-.34,r],[x-.06,0,z+.25,r],[x-.18,0,z+.57,r-.15]],porcelain,28);
      oval([x-.17,0,z+.55],[r-.084,r-.084,.32],joint,28);
    }
    // Sculpted poll, tapering muzzle and ears.
    tube([[-3.21,0,7.46,.77],[-3.82,-.12,7.71,1.09],[-4.53,-.27,7.36,.89],
      [-5.32,-.45,6.65,.57],[-5.62,-.47,6.48,.5],[-5.96,-.49,6.46,.02]],porcelain,32,6);
    oval([-5.48,-.45,6.34],[.54,.49,.387],porcelain,24,12);
    for(const s of [-1,1]){
      oval([-4.25,-.21+s*.91,7.62],[.163,.099,.194],joint);
      oval([-4.31,-.21+s*.996,7.67],[.046,.035,.05],ivory,8,6);
      oval([-5.61,-.47+s*.416,6.65],[.108,.076,.082],edge);
      tube([[-3.9,s*.35,8.29,.21],[-3.95+.17*s,s*.52,8.73,.24],[-4.11+.3*s,s*.75,9.26,0]],porcelain,14);
    }
    for(let i=0;i<6;i++){
      const x=-3.34+.23*i,z=8.43-.57*i;
      tube([[x,0,z,.29],[x+.91,0,z+.37,.43],[x+1.83,0,z+.29,.32],[x+2.91-i*.18,0,z+.52,0]],porcelain,16);
      oval([x+.3,-.38,z+.085],[.24,.29,.24],steel);
    }
    // Petal-shaped tail fan.
    for(let i=0;i<5;i++){
      const a=-.87+i*.47;
      tube([[3.42,0,4.44,.21],[3.54+.76*cos(a),-.14,4.45+.76*sin(a),.31],
        [3.67+1.61*cos(a),-.21,4.65+1.6*sin(a),.33],[3.61+2.5*cos(a),-.18,4.96+2.5*sin(a),0]],porcelain,14);
    }
    oval([3.61,-.16,4.48],[.44,.47,.44],brass);
    // Miniature chair swing with alternating scarlet and amber seats.
    disc(.16,0,4.12,1.91,.31,copper);
    disc(.16,0,4.36,1.71,.2,red);
    tube([[.16,0,4.44,.79],[.16,0,5.19,.58],[.16,0,6.07,.23],[.16,0,7.58,.37]],blue,18);
    for(let i=0;i<12;i++){
      const a=i*tau/12,x=cos(a),y=sin(a);
      rod([.16,0,7.55],[.16+1.56*x,1.56*y,7.47],.044,brass);
      oval([.16+1.56*x,1.56*y,7.47],[.19,.19,.19],i%2?red:glow,10,6);
      rod([.16+1.56*x,1.56*y,7.47],[.16+1.77*x,1.77*y,5.59],.021,steel,5);
      oval([.16+1.77*x,1.77*y,5.59],[.18,.18,.22],i%2?cobalt:red,10,6);
    }
    oval([.16,0,7.88],[.53,.53,.53],glow);
    tube([[.16,0,8.35,.18],[.16,0,9.18,.025]],red,12);
    for(const x of [-1.48,1.55]){
      ring([x,-1.59,3.8],.23,.06,copper,true);
      ring([x,-1.64,3.04],.48,.074,brass,true);
    }
  }
  function garden(){
    // Undulating beds leave the central approach and the feet clear.
    const green=paint(0x49774b,2);
    grid(80,14,paint(0x557543),(u,v)=>{
      const a=u*tau;
      return [18.4*v*cos(a),7.42*v*sin(a),.067-.38*v**16];
    });
    let state=184;
    function random(){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return state/4294967296;
    }
    for(const [cx,cy,w,h] of [[-15,3,5,3],[-12,-2.6,3.1,1.3],[-6,3.7,6,2.2],
      [1,5.9,5.4,2.9],[9,4.1,5.7,2.2],[15,-1.6,3.8,2.3],[-5,-4.2,4.4,1.5],[8,-4.1,4.1,1.6],
      [-11,-4.33,3.19,1.39],[1.85,-1.3,2.37,1.1],[12.41,-3.87,2.68,1.51]]){
      const top=(u,v)=>.58*(1-u*u-v*v)+.08*sin(9*u)*cos(9*v);
      grid(36,10,green,(u,v)=>[cx+w*v*sin(u*tau),cy+h*v*cos(u*tau),top(v*sin(u*tau),v*cos(u*tau))-.12*v]);
      for(let j=0;j<96;j++){
        const a=random()*tau,r=Math.sqrt(random())*.98,u=r*sin(a),v=r*cos(a);
        const x=cx+u*w,y=cy+v*h,z=top(u,v),size=.22+.44*random();
        for(let k=0;k<4;k++){
          const b=k*2.4+a,dx=cos(b),dy=sin(b);
          grid(1,2,k%2?paint(0x698336,2):green,(s,t)=>[x+.26*t*t*dx+.08*s*dy,
            y+.26*t*t*dy-.08*s*dx,z-.12+t*size*(k===0?1:.78)]);
        }
        const color=j%5===0?paint(0xfc9764,9):j%3?ivory:glow;
        grid(10,2,color,(s,t)=>{
          const d=.145*t*(1+.34*cos(s*PI*10));
          return [x+.26*cos(a)+d*cos(s*tau),y+.26*sin(a)+d*sin(s*tau),z-.135+size+.073*t];
        });
      }
    }
  }

  const bone=paint(0xf2e6d4,22);
  function rib(i,s){
    // Independent, staggered halves of the rib cage. The foot rolls inward
    // before the flared joint rises into a broad, blunt-ended blade.
    const wave=sin(.83*i+.54*s),low=i%4===(s===1?1:3);
    const h=(low?3.86:6.18)+.52*wave-.058*i;
    const span=(low?2.32:3.45)+.46*wave+.14*s;
    const lean=.58*sin(i*1.67+s);
    const section=[
      [-2.44,-.48,1.16,0,0],[-2.41,-.45,1.05,.144,.19],[-2.19,-.39,.68,.24,.38],
      [-1.62,-.18,.39,.36,.52],[-.97,-.05,.43,.49,.65],[-.33,0,.66,.61,.82],
      [.08,0,1.11,.7,.72],[.19,0,1.67,.56,.57],[.06,0,h*.53+.27,.423,.44],
      [-span*.24,lean*.25,h*.79,.39,.42],[-span*.56,lean*.59,h*.955,.32,.4],
      [-span*.87,lean*.81,h,.225,.35],[-span,lean,h-.053,.152,.29],
      [-span-.09,lean,h-.105,.108,.23],[-span-.148,lean,h-.14,0,0]
    ];
    grid(24,56,bone,(u,v)=>{
      const [x,y,z,w,d]=spline(section,v);
      // Keep the end rings parallel so the blunt cap cannot fold back.
      const t=Math.min(v,.87);
      const a=spline(section,Math.max(0,t-.001)),b=spline(section,t+.001);
      const dx=b[0]-a[0],dz=b[2]-a[2],k=w*cos(tau*u)/Math.hypot(dx,dz);
      return [s*(x+dz*k),y+d*sin(tau*u),z-dx*k];
    });
    // Lateral process and socket, separate from the pointed inward spur.
    tube([[s*.13,.08,1.54,.36],[s*.61,.05,.86,.61],[s*.97,.12,.39,.43],
      [s*1.46,.24,.36,.32],[s*1.71,.33,.64,.24],[s*1.82,.43,.96,0]],bone,16,4);
    if(i%3===1)tube([[s*.12,.18,.64,.47],[s*.35,.64,.88,.37],
      [s*.66,1.02,1.51,.21],[s*.76,1.14,1.76,0]],bone,14);
  }
  function sprout(){
    tube([[0,0,0,.062],[.03,0,.93,.063],[-.06,.07,1.81,.043],[.13,.12,2.68,.013]],paint(0x517034));
    for(let i=0;i<6;i++){
      const a=2.42*i,r=.77-.061*i;
      grid(8,12,paint(i%2?0x7aa835:0x548c39,14),(u,v)=>{
        const d=(u-.5)*sin(v*PI)*.48;
        return [r*v*cos(a)+d*sin(a),r*v*sin(a)-d*cos(a),.97+i*.27+.47*v+.17*sin(v*PI)-Math.abs(d)*.38];
      });
    }
  }

  // The hill lettering is drawn as pairs of contour curves, then extruded.
  // Design coordinates use the 395 × 55 reference crop, top left (15,25).
  function sign(){
    const white=paint(0xfafcff,43),returnFace=paint(0xacbac9,17);
    const pos=([x,y],back=0)=>[(x-212.5)*.18,back*.54,(80-y)*.18];
    const strip=(a,b,n=1)=>{
      function at(u,v,back){
        const p=spline(a,u),q=spline(b,u);
        return pos([p[0]+v*(q[0]-p[0]),p[1]+v*(q[1]-p[1])],back);
      }
      for(const f of [0,1]){
        grid(n,1,white,(u,v)=>at(u,v,f));
        grid(n,1,returnFace,(u,v)=>at(u,f,v));
        grid(1,1,returnFace,(u,v)=>at(f,u,v));
      }
    };
    const bar=(x,y,X,Y,w)=>strip([[x,y],[X,Y]],[[x+w,y],[X+w,Y]]);
    function stem(x,w=8){
      bar(x,25,x,80,w);
      for(const y of [25,79])bar(x-4,y,x-4,y+1,8+w);
    }
    function R(x){
      stem(x);
      strip([[x+6,25],[x+21,25],[x+29,29],[x+31,38],[x+27,47],[x+18,52],[x+7,52]],
            [[x+6,26],[x+16,26.4],[x+21,30],[x+23,38],[x+20,46],[x+15,50],[x+7,51]],32);
      strip([[x+11,51],[x+17,65],[x+26,77],[x+40,80]],
            [[x+20,51],[x+25,63],[x+32,75],[x+40,79]],16);
    }
    function C(x){
      strip([[x+34,26],[x+22,24],[x+9,28],[x+2,40],[x,55],[x+4,71],[x+15,80],[x+27,78],[x+37,62]],
            [[x+32,36],[x+23,25.5],[x+14,31],[x+10,43],[x+9,55],[x+12,70],[x+19,78],[x+26,76],[x+36,61]],48);
      bar(x+34,25,x+30,57,1);
    }
    stem(16,1.5);stem(49);
    bar(16,25,34,80,8);bar(49,25,34,80,1.6);
    bar(73,25,92,80,8);bar(73,25,57,80,1.6);
    bar(64,59,64,60.5,25);bar(69,25,69,26,13);
    R(95);
    strip([[156,35],[151,27],[142,26],[136,32],[139,41],[151,50],[158,59],[158,70],[152,79],[142,82],[131,78]],
          [[157,25],[151,25],[140,25],[130,31],[129,44],[139,54],[149,62],[152,70],[149,78],[141,80],[132,68]],48);
    C(168);
    const ovalLoop=(w,h)=>Array.from({length:25},(_,i)=>[223+w*sin(i*PI/12),53-h*cos(i*PI/12)]);
    strip(ovalLoop(20,29),ovalLoop(11.2,27.5),72);
    stem(245,1.4);bar(245,25,273,80,8);bar(278,25,278,80,1.4);
    C(278);
    stem(316);bar(322,25,322,26.5,22);bar(322,50,322,51.5,16);bar(322,78.5,322,80,22);
    strip([[343,25],[344,35]],[[336,26],[344,35]]);
    strip([[336,79],[344,68]],[[344,79],[344,68]]);
    strip([[334,51],[338,46]],[[338,56],[338,46]]);
    R(346);
    stem(388);
    bar(374,25,374,26.5,36);
    strip([[375,25],[374,37]],[[382,26],[374,37]]);
    strip([[403,26],[410,37]],[[410,25],[410,37]]);
    const rail=paint(0x98a7af,10);
    for(let j=0;j<=7;j++)rod([-35.6,.76,j*1.425],[35.6,.76,j*1.425],.052,rail);
    for(let i=0;i<=20;i++){
      const x=-35.6+i*3.56;
      rod([x,.76,0],[x,.76,10],.054,rail);
      if(i%2===0){
        rod([x,.76,-4],[x,.76,0],.132,steel);
        rod([x,3.01,-4],[x,.76,5.4],.086,steel);
      }
    }
  }

  // Tangshan lakeside wheel. The axle points east (+X), so Y is screen
  // right when seen from the music valley. Only the wheel turns, not the hub sign.
  const wheel={x:-277,y:192,z:33.65,radius:29.4,cabins:30,period:108};
  function ferrisWheel(){
    const {x,y,z,radius:R,cabins}=wheel,step=tau/cabins;
    const enamel=paint(0xe8f3ff,8),marine=paint(0x173352,9),honey=paint(0xffb444,32);
    const vermilion=paint(0xe33938,18),pearl=paint(0xfff4cd,118),aqua=paint(0x58d8ff,84);
    const coral=paint(0xff6043,93),led=paint(0xffddaa,147);
    const polar=(d,r,a)=>[d,r*sin(a),-r*cos(a)];
    function hoop(d,r,w,color,n=120){
      grid(n,8,color,(u,v)=>polar(d+w*cos(v*tau),r+w*sin(v*tau),tau*u));
    }
    function turning(){
      for(const s of [-1,1]){
        const d=s*1.87;
        hoop(d,R,.149,enamel);
        hoop(d,R-1.56,.122,enamel);
        hoop(d+s*.153,R,.086,led);
        hoop(d+s*.12,R-1.56,.065,coral);
        hoop(d,5.93,.135,enamel,60);
        hoop(d,12.8,.085,honey,90);
        for(let i=0;i<cabins;i++){
          const a=i*step;
          // Each bay has a triangular lattice, two tension cables and a light chase.
          rod(polar(d,2.53,a),polar(d,R,a),.102,enamel,7);
          rod(polar(d+s*.112,5.7,a),polar(d+s*.112,R-1.6,a),.057,led,5);
          for(const sign of [-1,1]){
            rod(polar(d,5.93,a),polar(d,R-1.56,a+sign*step*.5),.043,enamel,5);
            rod(polar(d,12.8,a),polar(d,5.93,a+sign*step),.055,enamel,5);
          }
          for(let j=0;j<4;j++){
            const b=a+j*.25*step,t=j%2;
            rod(polar(d,R-t*1.56,b),polar(d,R-(1-t)*1.56,b+.25*step),.082,enamel,6);
            oval(polar(d+s*.17,R-t*1.56,b),[.107,.157,.157],pearl,6,4);
          }
          oval(polar(d,R,a),[.21,.341,.341],honey,10,6);
        }
      }
      for(let i=0;i<cabins;i++){
        const a=i*step;
        rod(polar(-2.04,R,a),polar(2.04,R,a),.124,steel);
        rod(polar(-1.87,R-1.56,a),polar(1.87,R-1.56,a+step),.081,enamel,6);
        rod(polar(1.87,R-1.56,a),polar(-1.87,R-1.56,a+step),.081,enamel,6);
        rod(polar(-1.87,5.93,a),polar(1.87,5.93,a+step),.083,enamel,6);
      }
    }
    // One reusable gondola hanging from the origin. The shader assigns a
    // different enamel finish to every instance and lights the VIP trim.
    function gondola(){
      const lacquer=paint(0xf14037,148),glass=paint(0x2b5575,149),trim=paint(0xffcd72,150);
      const profile=(rows,tint)=>lathe(rows.map(([h,r])=>[h,r,r]),tint,24);
      profile([[-3.04,0],[-3.04,.85],[-2.98,1.02],[-2.84,1.199],[-2.64,1.29],[-2.57,1.31]],lacquer);
      profile([[-2.58,1.315],[-2.49,1.315]],trim);
      profile([[-2.49,1.30],[-1.92,1.37],[-1.44,1.37],[-.98,1.24]],glass);
      profile([[-2.98,0],[-2.98,1.01]],marine);
      box(-.53,0,-2.83,.36,1.44,.35,marine);
      box(-.5,0,-2.625,.46,1.58,.122,honey);
      box(-.78,0,-2.37,.13,1.58,.67,vermilion);
      profile([[-1,1.39],[-.87,1.39]],trim);
      profile([[-.87,1.39],[-.75,1.26],[-.61,.95],[-.54,.58],[-.54,0]],lacquer);
      // A broad picture window faces the venue, clear of the seated rider.
      for(const a of [-2.72,-1.99,-1.32,-.729,.729,1.32,1.99,2.72]){
        tube([[-2.55,1.312],[-1.92,1.378],[-1.44,1.378],[-.96,1.25]]
          .map(([h,r])=>[r*cos(a),r*sin(a),h,.044]),enamel,5,1);
      }
      for(const s of [-1,1]){
        rod([.74*s,0,0],[.74*s,0,-.64],.103,steel);
        rod([.74*s,0,0],[.32*s,0,-.61],.081,steel);
        oval([s*1.26,0,-2.74],[.079,.175,.175],trim,10,6);
        for(const k of [-1,1])rod([s*1.343,k*.081,-2.8],[s*1.343,0,-2.65],.028,marine,5);
      }
      rod([-.96,0,0],[.96,0,0],.177,honey,10);
    }
    function hub(){
      rod([-5.26,0,0],[5.26,0,0],1.28,steel,32);
      rod([-2.15,0,0],[2.15,0,0],2.72,marine,48);
      for(const s of [-1,1])hoop(s*1.9,2.72,.21,honey,60);
      for(const s of [-1,1]){
        const d=s*5.32;
        // Sixteen sculpted sunflower petals around a stationary planet badge.
        for(let i=0;i<16;i++){
          const a=i*tau/16;
          grid(10,10,i%2?honey:coral,(u,v)=>{
            const bulge=sin(v*PI),r=3.94+3.86*v;
            return polar(d+s*.54*bulge*cos(u*tau),r,a+.143*bulge*sin(u*tau)+.105*v);
          });
        }
        grid(64,3,marine,(u,v)=>polar(d+s*.36*v,[4.42,4.47,4.36,0][Math.round(v*3)],tau*u));
        hoop(d+s*.28,4.42,.138,pearl,72);
        hoop(d+s*.35,4.03,.062,honey,72);
        const logo=[
          [[-3.48,-.75],[-3.48,.71],[-2.78,-.22],[-2.1,.71],[-2.1,-.75]],
          [[-1.82,-.75],[-1.16,.71],[-.47,-.75]],[[-1.61,-.34],[-.71,-.34]],
          [[-.06,-.75],[-.06,.71],[.92,.71],[1.19,.47],[1.19,.13],[.92,-.09],[-.06,-.09]],
          [[.58,-.09],[1.24,-.75]],[[3.09,.71],[1.96,.71],[1.7,.5],[1.7,.15],[1.98,0],[2.91,0],[3.18,-.22],[3.18,-.52],[2.94,-.75],[1.7,-.75]]
        ];
        const front=([y,h])=>[d+s*.47,y*s,h];
        for(const path of logo)path.forEach((p,i)=>{
          oval(front(p),[.109,.109,.109],pearl,6,4);
          if(i)rod(front(path[i-1]),front(p),.11,pearl);
        });
        // Tilted orbit and a glint over the lettering.
        grid(72,6,honey,(u,v)=>{
          const a=tau*u,r=.074*cos(v*tau),b=(5.79+r)*cos(a),c=(1.92+r)*sin(a);
          return [d+s*(.72+.074*sin(v*tau)),s*(b*.97-c*.24),b*.24+c*.97];
        });
        for(let i=0;i<4;i++){
          const a=i*PI/2;
          tube([[d+s*.77,1.65*s,2.55,.296],[d+s*.77,1.65*s+.79*cos(a),2.55+.79*sin(a),0]],pearl,8,1);
        }
      }
    }
    function support(){
      for(const s of [-1,1])for(const side of [-1,1]){
        const at=(t,dy=0)=>[s*(7.75-4.18*t),side*(13.2*(1-t)+dy),.81+t*(z-.81)];
        box(s*7.75,side*13.2,.88,3.85,4.1,1.64,marine);
        box(s*7.75,side*13.2,1.7,4,4.25,.22,honey);
        for(const edge of [-1,1]){
          rod(at(0,edge*.98),at(1,edge*.39),.398,enamel,12);
          rod(at(0,edge*.98).map((v,i)=>i?v:v+s*.39),at(1,edge*.39).map((v,i)=>i?v:v+s*.39),.079,pearl);
        }
        for(let j=0;j<12;j++){
          const sign=j%2?1:-1;
          rod(at(j/12,sign*(.98-j*.05)),at((j+1)/12,-sign*(.93-j*.05)),.123,enamel,7);
        }
        rod(at(.04),at(.116),1.21,vermilion,12);
        rod(at(.116),at(.13),1.25,honey,12);
      }
      for(const side of [-1,1])rod([-7.75,side*13.2,1.42],[7.75,side*13.2,1.42],.283,steel);
    }
    function station(){
      box(0,0,.54,20,18,1.15,marine);
      box(0,0,1.11,20.3,18.3,.105,paint(0xd9ab80,3));
      for(const s of [-1,1]){
        for(let j=0;j<7;j++)box(s*(10.35+.48*j),0,.08*(7-j),.494,8,.16*(7-j),enamel);
        for(const side of [-1,1]){
          for(let j=0;j<5;j++)rod([s*(3+j*1.65),side*8.95,1.1],[s*(3+j*1.65),side*8.95,2.31],.062,steel);
          rod([s*3,side*8.95,2.31],[s*9.6,side*8.95,2.31],.082,pearl);
          rod([s*9.24,side*5.6,1.14],[s*9.24,side*5.6,5.1],.169,enamel,10);
        }
        box(s*7.8,0,5.14,5.1,12.8,.38,vermilion);
        box(s*10.41,0,5.13,.16,13,.63,pearl);
        box(s*10.38,0,4.36,.21,12.35,1.06,marine);
        // Illuminated concert dedication on the front of the platform.
        if(s>0)grid(1,1,paint(0xffffff,151),(u,v)=>[10.5,(u-.5)*11.68,3.88+.96*v]);
      }
    }
    function lake(){
      const pool=paint(0x227596,152),paving=paint(0xb99882,3);
      const ellipse=(r,a,h)=>[39+22*r*cos(a),21*r*sin(a),h];
      grid(100,1,pool,(u,v)=>ellipse(v,tau*u,.166));
      grid(100,2,paving,(u,v)=>ellipse(v===0?1:1.16,tau*u,v===1?0:.23));
      for(let i=0;i<40;i++){
        const a=i*tau/40,b=(i+1)*tau/40;
        rod(ellipse(1.025,a,.21),ellipse(1.025,a,1.11),.059,marine);
        rod(ellipse(1.025,a,1.11),ellipse(1.025,b,1.11),.067,honey);
        rod(ellipse(1.025,a,.61),ellipse(1.025,b,.61),.032,steel);
        if(i%2===0)oval(ellipse(1.025,a,1.175),[.14,.14,.16],pearl,8,6);
      }
      for(const s of [-1,1])for(let i=0;i<6;i++){
        const a=s*(.25+i*.511),p=ellipse(1.24,a,.1);
        const end=h=>[p[0],p[1],h];
        rod(p,end(3.45),.078,marine);
        rod(end(.1),end(.67),.153,honey);
        oval(end(3.57),[.315,.315,.357],pearl,12,8);
        oval(end(3.93),[.41,.41,.149],vermilion,12,6);
        rod(end(3.93),end(4.24),.074,honey);
      }
    }
    group(x,y,0,station);
    group(x,y,0,support);
    group(x,y,0,lake);
    group(x,y,z,hub);
    group(x,y,z,turning);
    groups.at(-1).rim=true;
    group(x,y,z,gondola);
    groups.at(-1).cabin=true;
  }
  // Satellite lift and V15's folding 30-step flight, in stage coordinates.
  function moving(name,index,x,y,z,build){
    group(x,y,z,build);
    Object.assign(groups.at(-1),{motion:name,index});
  }
  function slab(w,d,h,color){
    grid(4,3,color,(u,v)=>{
      const k=Math.round(u*4)%4,s=v===0||v===1?0:.5;
      return [(k===1||k===2?1:-1)*w*s,(k>=2?1:-1)*d*s,v<.5?-h:0];
    });
  }
  const dark=paint(0x202333,2),rail=paint(0xb2c0d0,7),lamp=paint(0xffb85a,112);
  moving('platform',0,0,43,5.33,()=>{
    lathe([[-.29,0,0],[-.29,2.11,2.11],[0,2.11,2.11],[0,0,0]],dark,64);
    ring([0,0,-.09],2.1,.061,lamp);
    ring([0,0,0],1.9,.025,brass);
  });
  // The inner piston travels independently through the centre of the deck.
  moving('cupLift',0,0,43,5.33,()=>{
    lathe([[0,0,0],[0,.205,.205],[.08,.205,.205],[.12,.13,.13],
           [.68,.13,.13],[.73,.19,.19],[.77,.19,.19],[.77,0,0]],dark,48);
    for(const z of [.035,.076,.74,.77])ring([0,0,z],z>.5?.19:.205,.012,lamp);
  });
  moving('column',0,0,43,5.33,()=>{
    lathe([[-9.2,1.33,1.33],[-.27,1.33,1.33]],steel);
    for(let i=1;i<=9;i++)ring([0,0,-i],1.35,.045,glow);
  });
  // A recessed sunrise panel moves on the ninth prism's carriage. Its ribs
  // have physical depth so that the edge lights remain visible from the wings.
  const champagne=paint(0xdb9f61,29),pearlLight=paint(0xffdf9e,85),bronze=paint(0x805742,19);
  const tread=paint(0x626077,19);
  moving('mast',0,0,149,7.5,()=>{
    grid(1,1,paint(0xff9049,153),(u,v)=>[(u-.5)*5.72,0,v*25.8]);
    for(const s of [-1,1]){
      for(const [x,y,r,mat] of [[2.84,0,.085,champagne],[2.94,-.02,.037,pearlLight],[3.07,.01,.08,bronze],[3.16,.07,.03,lamp]]){
        rod([s*x,y,0],[s*x,y,25.8],r,mat,12);
      }
      for(let i=0;i<26;i++){
        rod([s*3.08,0,i],[s*3.08,.88,i+.51],.041,champagne);
        rod([s*3.08,.88,i+.51],[s*3.08,0,i+1],.041,champagne);
      }
    }
    for(const z of [0,25.8])rod([-3.12,0,z],[3.12,0,z],.065,pearlLight);
  });
  for(let i=0;i<30;i++){
    moving('tread',i,0,133.14+.27*(i+.5),6+.26*(i+1),()=>{
      slab(3.74,.274,.087,tread);
      rod([-1.85,-.14,-.024],[1.85,-.14,-.024],.018,pearlLight,6);
      for(const s of [-1,1]){
        const x=s*1.89;
        rod([x,-.135,-.26],[x,.135,0],.043,champagne,8);
        rod([x,-.135,-.71],[x,.135,-.45],.036,rail,6);
        rod([x,-.135,-.26],[x,.135,-.45],.032,rail,6);
        rod([s*1.59,-.14,-.05],[s*1.8,-.14,-.05],.026,lamp);
      }
    });
  }
  moving('landing',0,0,142.12,13.8,()=>{
    slab(3.94,1.76,.3,tread);
    rod([-1.96,-.89,-.08],[1.96,-.89,-.08],.04,lamp);
    for(const s of [-1,1])for(const x of [1.79,1.93])
      rod([s*x,-.86,0],[s*x,.8,0],.018,x<1.9?champagne:pearlLight);
  });
  const wheelStart=groups.length;
  ferrisWheel();
  for(let i=wheelStart;i<groups.length;i++)groups[i].wheel=true;

  group(285,138,.19,giant);
  for(let i=0;i<13;i++)for(const s of [-1,1]){
    group(251+s*(5.03+.26*sin(i*.71)),34+3.18*i+s*.48,.11,()=>rib(i,s));
  }
  group(251,77,.19,sprout);
  for(const s of [-1,1])for(let i=0;i<12;i++){
    const r=1.35+.75*(.5+.5*sin(i*43));
    const x=285+s*(35+6*(i%2)),y=110+i*4.86,h=4.2+2.7*r+.74*sin(i*4);
    group(x,y,.2,()=>mast(h));
    group(x,y,h+.2,()=>pinwheel(r,i*2.43));
    groups.at(-1).rotor=[x,h+.2];
  }
  group(241,-79,.12,giraffe);
  group(259,-79,.12,pony);
  group(249,-79,.14,garden);
  groups.at(-1).decorative=true;
  group(249,-79,.12,()=>{
    mushroom(-14.3,2.88,6.5,2.53);
    mushroom(-12,3.4,3.3,1.51);
    mushroom(-1.1,4.03,4.18,1.94);
    mushroom(3.51,6.67,5.81,2.58);
    mushroom(15.2,3.75,7.36,2.42);
    mushroom(14.7,-1.6,2.51,1.43);
  });
  group(68,545.4,21.86,sign);
  // Replace the kilometre-wide lawn triangles with 50 m cells. Keep the
  // patches small enough to cull when tracing footsteps and click targets.
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const w=4250/8,d=3750/8;
    group(350+(i-3.5)*w,-100+(j-3.5)*d,0,()=>{
      grid(10,10,paint(0x415f46),(u,v)=>[(u-.5)*w,(v-.5)*d,0]);
    });
  }
  // Work in counter space first. Its top is 1.255 m above each kiosk's floor.
  // Rotate the display with the same normal used by the market's arrival point.
  function counter({type,n,dx,dy}){
    const first=vertices.length;
    const cream=paint(0xffefd4,24),red=paint(0xd63446,18),leaf=paint(0x297d60,13);
    const flavors=[0xff8250,0x5eca9a,0xcd3658,0xf29169,0xffb9a2,0x706ae8,0xffc659,0xf96471,0x9ee4ad,0xf694c0];
    for(const x of [-3.32,-2.42,-.84,.84,2.42,3.32]){
      if(type<3){
        const hot=type===2,h=hot?.42:type===0?.61:.72;
        const cup=hot?cream:paint(type===0?0xd9801f:flavors[n],18);
        rod([x,0,0],[x,0,h],.193,cup,10);
        rod([x,0,.06],[x,0,.14],.2,hot?paint(0x985331,14):cream,10);
        oval([x,0,h],[.206,.206,hot?.028:.075],hot?paint(0x653927,9):cream,10,4);
        if(type===1){
          rod([x,0,h],[x+.12,0,h+.32],.025,red,6);
          oval([x-.16,-.06,h],[.128,.04,.128],paint(0xffb120,22),8,4);
        }else{
          tube([[x+.17,0,h-.06,.044],[x+.34,0,h-.08,.04],[x+.34,0,.14,.04],[x+.16,0,.1,.044]],cream,6,2);
        }
      }else if(type===3){
        rod([x,0,0],[x,0,.33],.22,paint(0xb44d38,18),9);
        rod([x,0,.29],[x,0,.36],.25,cream,9);
        for(const k of [-1,0,1]){
          const a=x+k*.24,z=.97-.25*Math.abs(k);
          rod([x,0,.3],[a,0,z],.025,leaf,5);
          const petals=paint(parseInt(parkMarket.blooms[n].slice(1),16),21);
          for(let i=0;i<7;i++){
            const t=tau*i/7;
            oval([a+.14*sin(t),0,z+.14*cos(t)],[.091,.065,.091],petals,5,3);
          }
          oval([a,-.06,z],[.108,.066,.108],paint(0x7f4124,15),7,4);
        }
      }else if(type===4){
        box(x,0,.35,.54,.39,.7,red);
        oval([x,0,.69],[.27,.2,.14],red,10,5);
        box(x,-.202,.56,.42,.02,.072,ink);
        box(x,-.208,.28,.34,.02,.19,cream);
        for(const side of [-1,1])rod([x+side*.17,-.224,.37],[x,-.224,.26],.013,red,4);
      }else{
        const h=.37+.19*(x>0?1:0)+.14*cos(4*x+n);
        box(x,0,h/2,.64,.43,h,paint(0xd99154,19));
        box(x,0,h/2,.085,.44,h+.012,cream);
        box(x,0,h/2,.65,.079,h+.013,red);
        box(x-.17,-.222,h*.72,.17,.016,.1,cream);
      }
    }
    for(let i=first;i<vertices.length;i+=4){
      const u=vertices[i]-origin[0],v=2.98-(vertices[i+1]-origin[1]);
      vertices[i]=origin[0]-dy*u+dx*v;
      vertices[i+1]=origin[1]+dx*u+dy*v;
    }
  }
  for(const s of parkMarket.stalls)if(s.type<6){
    group(s.x,s.y,1.255,()=>counter(s));
    groups.at(-1).decorative=true;
  }
  const points=new Float32Array(vertices);
  const packed=new Uint32Array(points.buffer);
  for(let i=3;i<vertices.length;i+=4)packed[i]=vertices[i];
  return {points,indices,groups,wheel,normals:surfaceNormals()};
};
