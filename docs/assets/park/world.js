// V18 uses metres, with Z up and the main stage to the north.
window.createWalkWorld = function ({gl, program, camera}, asset) {
  const {batches,flights,lights,extra}=asset;
  const art=window.createParkInstallations();
  const vertices=batches.reduce((n,b)=>n+b[5],0)+extra[1]+art.points.length/4;
  const xyz=new Float32Array(vertices*4);
  const colors=new Uint8Array(xyz.buffer);
  const faces=new Uint32Array(batches.reduce((n,b)=>n+b[6],0)+extra[2]+art.indices.length);
  let vertex=0,start=0,detailed=false;
  // Long spans share a batch with the outer hills. At that scale even the
  // fine grid merges the 18 mm plaza and the painted stripes into their base.
  // Restore the original layer order before building shadows and walk surfaces.
  function separatePaving(first,end){
    for(let i=first;i<end;i++){
      const a=4*i,z=xyz[a+2],k=4*a+12;
      if(z<0||z>.1)continue;
      const rgb=(colors[k]<<16)|(colors[k+1]<<8)|colors[k+2];
      // Keep the original skirt below the tiled grass in installations.js.
      if(rgb===0x415f46)xyz[a+2]=-1;
      if(rgb===0x3c4a5e)xyz[a+2]=.018;            // concert plaza
      if(rgb===0x2f3a4a&&z>.05)xyz[a+2]=.07;     // asphalt
      if(rgb===0xffecd1&&z>.05)xyz[a+2]=.104;    // lane paint
      if(rgb===0x5a4f6b&&z>.05)xyz[a+2]=.098;    // paths
    }
  }
  // Reverse the byte-lane and signed delta encoding from tools/pack_walk.py.
  // Fine and coarse copies have identical integer origins but slightly
  // different radii. Share one decision so they cannot overlap or leave gaps.
  const cells=new Map();
  function append({batches,bytes}){
    let offset=0;
    function decode(count,width){
      const out=new Uint16Array(count*width);
      for(let lane=0;lane<width;lane++){
        let value=0;
        for(let i=0,j=lane;i<count;i++,j+=width){
          const code=bytes[offset+i]|(bytes[offset+count+i]<<8);
          value+=(code>>>1)^-(code&1);
          out[j]=value;
        }
        offset+=2*count;
      }
      return out;
    }
    const data=decode(batches.reduce((n,b)=>n+b[5],0),5);
    const pos=new Int16Array(data.buffer),rgba=new Uint8Array(data.buffer);
    const ids=decode(batches.reduce((n,b)=>n+b[6],0),1);
    let p=0,index=0;
    const groups=batches.map(([kind,x,y,z,step,n,count])=>{
      let radius=0;
      for(let i=0;i<n;i++,p++){
        const j=4*(vertex+i),a=pos[p*5]*step,b=pos[p*5+1]*step,c=pos[p*5+2]*step;
        xyz[j]=x+a;xyz[j+1]=y+b;xyz[j+2]=z+c;
        radius=Math.max(radius,a*a+b*b+c*c);
        for(let k=0;k<4;k++)colors[4*j+12+k]=rgba[p*10+6+k];
      }
      for(let i=0;i<count;i++)faces[start+i]=vertex+ids[index++];
      const group={kind,start,count,x,y,z,r:Math.sqrt(radius)};
      if(kind===5)group.motion="trophy";
      if(kind<=0){
        const key=x+4096*(y+4096*z);
        if(!cells.has(key))cells.set(key,{wide:false,far:null});
        group.cell=cells.get(key);
        if(group.r>40)group.cell.wide=true;
        if(kind===0&&group.r>40)separatePaving(vertex,vertex+n);
      }
      vertex+=n;start+=count;
      return group;
    });
    return {groups,tail:bytes.slice(offset).buffer};
  }
  const {groups,tail:buffer}=append(asset);
  const show=window.createStageShow();
  // V18 packs triangles into spatial batches. Repartition once at load so
  // even faces straddling a cell boundary move with their own piece of rigging.
  const stageParts=new Map();
  for(const g of groups){
    if(g.kind!==1&&g.kind!==3)continue;
    const end=g.start+g.count;
    let write=g.start;
    for(let i=g.start;i<end;i+=3){
      const a=faces[i]*4,b=faces[i+1]*4,c=faces[i+2]*4;
      const x=(xyz[a]+xyz[b]+xyz[c])/3,y=(xyz[a+1]+xyz[b+1]+xyz[c+1])/3;
      let name='';
      if(g.kind===3)name=x<0?'west':'east';
      else if(Math.abs(x)<3.8&&y>149&&y<159.3&&Math.min(xyz[a+2],xyz[b+2],xyz[c+2])>6.65)name='mast';
      else if(Math.abs(x)<13&&Math.abs(y-43)<13&&[a,b,c].every(k=>xyz[k+2]>24.39&&xyz[k+2]<25.01)){
        const r=Math.hypot(x,y-43);
        if(r>4.8&&r<12.6)name=r<7?'halo0':r<10?'halo1':'halo2';
      }
      if(name){
        if(!stageParts.has(name))stageParts.set(name,[]);
        stageParts.get(name).push(faces[i],faces[i+1],faces[i+2]);
      }else{
        faces[write++]=faces[i];faces[write++]=faces[i+1];faces[write++]=faces[i+2];
      }
    }
    g.count=write-g.start;
  }
  // Compact the existing index buffer, leaving the streamed detail range intact.
  start=0;
  for(const g of groups){
    faces.copyWithin(start,g.start,g.start+g.count);g.start=start;start+=g.count;
  }
  for(const [name,indices] of stageParts){
    const halo=name.startsWith('halo'),side=name==='west'||name==='east';
    faces.set(indices,start);
    groups.push({kind:side?3:1,start,count:indices.length,motion:halo?'halo':name,index:halo?Number(name[4]):0,
      x:0,y:halo?43:147,z:halo?24.7:20,r:halo?14:side?54:18});
    start+=indices.length;
  }
  stageParts.clear();
  // Static sculptures share the park mesh, shadows, weather and picking.
  const normalStart=vertex+art.normals.start;
  xyz.set(art.points,vertex*4);
  for(let i=0;i<art.indices.length;i++)faces[start+i]=vertex+art.indices[i];
  for(const g of art.groups)groups.push({...g,kind:1,start:start+g.start});
  vertex+=art.points.length/4;start+=art.indices.length;
  let offset=0;
  // Two-sided ray/triangle intersection. Use the same full-resolution geometry
  // for clicks, ground following and third-person camera clearance.
  // 0 ground, 1 shared stage, 2 closed arches, 3 LED prisms, 4 destination emblem, 5 trophy.
  const wheel=art.wheel,rim=groups.find(g=>g.rim),cabin=groups.find(g=>g.cabin);
  const wheelStep=2*Math.PI/wheel.cabins;
  function seatPosition(index){
    const angle=world.wheelAngle+index*wheelStep;
    return [wheel.x-.38,wheel.y+wheel.radius*Math.sin(angle),wheel.z-wheel.radius*Math.cos(angle)-2.98];
  }
  function platformCabin(){
    const nearest=Math.round(-world.wheelAngle/wheelStep);
    const taken=new Set([...world.peers.values()].map(p=>p.seat));
    for(const n of [nearest,nearest-1,nearest+1]){
      const i=(n%wheel.cabins+wheel.cabins)%wheel.cabins;
      if(!taken.has(i))return i;
    }
    return -1;
  }
  let solid=groups.filter(g=>g.kind!==-1&&g.kind!==4&&!g.cabin);
  // Share one cabin mesh across all instances. Transform rays back into the
  // same rest pose used by the vertex shader, including when time is paused.
  for(let i=0;i<wheel.cabins;i++)solid.push({...cabin,phase:i*wheelStep});
  const visibleAt=(kind,night)=>kind<2||kind===5||kind>=9||kind===(night?3:2);
  const rotorAngle=(g,time)=>time*(.67+.17*Math.sin(g.y))+.17*Math.sin(time+g.z);
  function ray(origin,dir,limit,foot=false){
    const [ox,oy,oz]=origin,[du,dv,w]=dir;
    const radius=foot ? .18 : 0;
    let hit=limit;
    for(const g of solid){
      if(g.decorative||!visibleAt(g.kind,world.night))continue;
      // Detailed terrain arrives after the rides. Start every batch in world
      // space so the previous carousel transform cannot move static surfaces.
      let x=ox,y=oy,z=oz,u=du,v=dv,vertical=w;
      if(g.motion){
        const shift=show.offset(g.motion,g.index);
        if(!shift)continue;
        x-=shift[0];y-=shift[1];z-=shift[2];
      }else if(g.cabin){
        if(Math.abs(ox-wheel.x)>limit+2)continue;
        const a=world.wheelAngle+g.phase;
        y-=wheel.radius*Math.sin(a);z+=wheel.radius*Math.cos(a);
      }else if(g.rim){
        if(Math.abs(ox-wheel.x)>limit+2.5)continue;
        const a=world.wheelAngle,c=Math.cos(a),s=Math.sin(a);
        y=wheel.y+c*(oy-wheel.y)+s*(oz-wheel.z);
        z=wheel.z-s*(oy-wheel.y)+c*(oz-wheel.z);
        v=c*dv+s*w;vertical=c*w-s*dv;
      }else if(g.kind>=9){
        // Transform the query into the carousel's local frame, including rider bob.
        const a=world.time*.2856,c=Math.cos(a),s=Math.sin(a);
        x=26+c*(ox-26)+s*(oy-430);
        y=430-s*(ox-26)+c*(oy-430);
        z=oz-(g.kind>=10?.27*Math.sin(world.time*2.3562+(g.kind-10)*1.5708):0);
        u=c*du+s*dv;v=c*dv-s*du;
      }else if(g.rotor){
        const a=rotorAngle(g,world.time),c=Math.cos(a),s=Math.sin(a);
        const [cx,cz]=g.rotor;
        x=cx+c*(ox-cx)+s*(oz-cz);z=cz+c*(oz-cz)-s*(ox-cx);
        u=c*du+s*w;
        vertical=c*w-s*du;
      }
      const dx=g.x-x,dy=g.y-y,dz=g.z-z;
      const t=Math.min(hit,Math.max(0,dx*u+dy*v+dz*vertical));
      if((dx-t*u)**2+(dy-t*v)**2+(dz-t*vertical)**2>(g.r+radius)**2)continue;
      for(let i=g.start;i<g.start+g.count;i+=3){
        const a=faces[i]*4,b=faces[i+1]*4,c=faces[i+2]*4;
        const ax=xyz[a],ay=xyz[a+1],az=xyz[a+2];
        const bx=xyz[b]-ax,by=xyz[b+1]-ay,bz=xyz[b+2]-az;
        const cx=xyz[c]-ax,cy=xyz[c+1]-ay,cz=xyz[c+2]-az;
        if(foot&&!g.rotor&&!g.rim){
          // A small sole spans plank seams and stair edges. Reject vertical faces
          // and use distances to the three actual edges for narrow triangles.
          const rx=x-ax,ry=y-ay;
          if(rx<Math.min(0,bx,cx)-radius||rx>Math.max(0,bx,cx)+radius||
             ry<Math.min(0,by,cy)-radius||ry>Math.max(0,by,cy)+radius)continue;
          const area=bx*cy-by*cx;
          if(Math.abs(area)<1e-8||(by*cz-bz*cy)**2+(bz*cx-bx*cz)**2>1.5*area*area)continue;
          const f=(rx*cy-ry*cx)/area,h=(bx*ry-by*rx)/area;
          if((f<0||h<0||f+h>1)&&
            Math.min(edge2(rx,ry,bx,by),edge2(rx,ry,cx,cy),
              edge2(rx-bx,ry-by,cx-bx,cy-by))>radius*radius)continue;
          const d=z-az-f*bz-h*cz;
          if(d>=0&&d<hit)hit=d;
          continue;
        }
        const px=v*cz-vertical*cy,py=vertical*cx-u*cz,pz=u*cy-v*cx;
        const det=bx*px+by*py+bz*pz;
        if(Math.abs(det)<1e-9)continue;
        const rx=x-ax,ry=y-ay,rz=z-az;
        const f=(rx*px+ry*py+rz*pz)/det;
        if(f< -1e-7||f>1.0000001)continue;
        const qx=ry*bz-rz*by,qy=rz*bx-rx*bz,qz=rx*by-ry*bx;
        const h=(u*qx+v*qy+vertical*qz)/det;
        if(h< -1e-7||f+h>1.0000001)continue;
        const d=(cx*qx+cy*qy+cz*qz)/det;
        if(d>.001&&d<hit)hit=d;
      }
    }
    return hit;
  }
  function edge2(x,y,dx,dy){
    const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy)));
    return (x-t*dx)**2+(y-t*dy)**2;
  }
  function upload(target,data){
    const b=gl.createBuffer();
    gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);
    return b;
  }
  function attribute(i,n,type,stride,at,normalized=false){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,type,normalized,stride,at);
  }
  function texture(unit,internal,w,h,format,type,data){
    const tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,data);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    return tex;
  }
  const mesh=gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const vbo=upload(gl.ARRAY_BUFFER,colors.byteLength);
  const ibo=upload(gl.ELEMENT_ARRAY_BUFFER,faces.byteLength);
  function uploadRange(v,f){
    gl.bindVertexArray(mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER,v*16,colors.subarray(v*16,vertex*16));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,f*4,faces.subarray(f,start));
  }
  uploadRange(0,0);
  attribute(0,3,gl.FLOAT,16,0);attribute(1,4,gl.UNSIGNED_BYTE,16,12,true);
  const sun=`
    vec4 lightClip(vec3 p){
      return vec4((p.xy+p.z*vec2(.46,.58)-vec2(120.,218.))/372.,.85-p.z*.008,1.);
    }`;
  const depth=program(sun+`layout(location=0)in vec3 p;
    void main(){gl_Position=lightClip(p);}`,'void main(){}');
  const shadow=texture(1,gl.DEPTH_COMPONENT24,2048,2048,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  const fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const multi=gl.getExtension('WEBGL_multi_draw');
  const counts=new Int32Array(groups.length+extra[0]),starts=new Int32Array(counts.length);
  function drawGroups(list,visible){
    let n=0;
    for(const g of list){
      if(!visible(g))continue;
      if(n&&starts[n-1]+counts[n-1]*4===g.start*4)counts[n-1]+=g.count;
      else {starts[n]=g.start*4;counts[n++]=g.count;}
    }
    if(multi)multi.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,gl.UNSIGNED_INT,starts,0,n);
    else for(let i=0;i<n;i++)gl.drawElements(gl.TRIANGLES,counts[i],gl.UNSIGNED_INT,starts[i]);
  }
  function shadows(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(depth.handle);
    drawGroups(solid,g=>!g.motion&&!g.cabin&&!g.rim&&visibleAt(g.kind,false));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  shadows();
  function addDetail(data){
    const v=vertex,f=start;
    const fine=append(data).groups;
    uploadRange(v,f);
    terrain.push(...fine);
    solid=solid.filter(g=>g.kind!==-2).concat(fine);
    detailed=true;
    shadows();gl.deleteFramebuffer(fb);gl.bindVertexArray(null);
  }
  const blades=[];
  for(let i=-2;i<=2;i++){
    const theta=i*.58,dx=Math.cos(theta),dy=Math.sin(theta);
    const length=1.-Math.abs(i)*.088,tip=.05+.16*Math.sin(i*3.7);
    const point=(along,across,z)=>[dx*along*length-dy*across,dy*along*length+dx*across,z];
    const base=point(-.05,0,-.045),left=point(.42,-.13,.135),right=point(.42,.13,.13);
    const mid=point(.5,0,.23),end=point(1,0,tip);
    blades.push(...base,...left,...mid,...mid,...left,...end,...mid,...end,...right,...right,...base,...mid);
  }
  const bladeVertices=blades.length/3;
  const land=program(camera+sun+`
    layout(location=0) in vec3 p; layout(location=1) in vec4 tint;
    uniform highp sampler2D foliage;
    uniform float leafBlend;
    uniform vec3 blade[${bladeVertices}];
    uniform float clock;uniform highp int ride;uniform vec3 rotor;
    uniform vec3 shift;
    uniform vec4 wheel;
    uniform float wheelAngle;
    uniform highp sampler2D porcelainNormals;
    uniform ivec2 porcelainRange;
    out vec3 X,shade,smoothN;out vec4 M;
    void main(){
      X=p+shift;M=tint;
      smoothN=vec3(0.);
      int idArt=gl_VertexID-porcelainRange.x;
      if(ride==0&&idArt>=0&&idArt<porcelainRange.y)
        smoothN=texelFetch(porcelainNormals,ivec2(idArt%512,idArt/512),0).xyz;
      if(ride==-1){
        int id=gl_VertexID/${bladeVertices};
        ivec2 at=ivec2((id%64)*3,id/64);
        vec4 root=texelFetch(foliage,at,0);
        vec4 stem=texelFetch(foliage,at+ivec2(1,0),0);
        vec2 dir=stem.xy;
        M=texelFetch(foliage,at+ivec2(2,0),0);
        vec3 leaf=blade[gl_VertexID%${bladeVertices}];
        float range=root.w<.6?18.:50.;
        float size=root.w*(1.-smoothstep(range*.68,range,distance(root.xyz,eye)));
        size*=mix(stem.z,stem.w,leafBlend);
        vec2 side=vec2(-dir.y,dir.x);
        float wind=sin(dot(root.xy,vec2(.58,.37))+clock*1.63);
        vec3 sprig=vec3(dir*leaf.x+side*leaf.y,leaf.z+.065*wind*leaf.x);
        if(season==WINTER)sprig.z-=.21*leaf.x*leaf.x;
        X=root.xyz+sprig*size;
      }else if(ride==-3){
        float a=wheelAngle;
        X.yz=wheel.yz+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.yz-wheel.yz);
      }else if(ride==-4){
        float a=wheelAngle+float(gl_InstanceID)*${wheelStep};
        X.yz+=wheel.w*vec2(sin(a),-cos(a));
        int type=gl_InstanceID%3;
        int coat=int(round(M.a*255.));
        if(coat==148)M.rgb=type==0?vec3(.96,.17,.18):type==1?vec3(.99,.64,.06):vec3(.04,.59,.88);
        if(coat==150&&type!=0)M.rgb=vec3(.84,.97,1.);
      }else if(ride==-2){
        float a=rotor.z;
        X.xz=rotor.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xz-rotor.xy);
      }else if(ride>=9){
        float a=clock*.2856;
        vec2 center=vec2(26,430);
        X.xy=center+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-center);
        if(ride>=10)X.z+=.27*sin(clock*2.3562+float(ride-10)*1.5708);
      }
      shade=lightClip(X).xyz*.5+.5;gl_Position=project(X);
    }`,`
    in vec3 X,shade,smoothN;in vec4 M;
    uniform vec3 eye,player,hue;uniform float night,clock,aerial;
    uniform sampler2D shadows,lights,weatherNoise;uniform highp usampler2D tiles;
    uniform sampler2D dedication;
    uniform vec4 wheel;
    uniform float wheelAngle;
    uniform bool seated;
    uniform highp int ride;
    out vec4 color;
    #define T clock
    #define beat (.5+.5*sin(vec2(4.,6.)*clock))
    ${window.walkAssets.names.screen}
    // The V18 mesh stores a palette and emission byte, shared by both LODs.
    // Keep the pattern in metres so it stays put as the camera moves.
    float patchNoise(vec2 p){
      return texture(weatherNoise,p/512.).r;
    }
    vec3 chase(float a,float r){
      float t=.5+.5*cos(a*3.-clock*.85+r*.24);
      float spark=pow(.5+.5*cos(a*2.+clock*1.12-r*.65),6.);
      return mix(vec3(1.,.064,.032),vec3(1.,.64,.095),t)+spark*vec3(.68,1.05,1.36);
    }
    // Gold sunrise and two whorls of petals on the sliding prism's LED face.
    // Meter-space coordinates keep the motif above the landing during travel.
    vec3 sunrisePanel(vec2 p){
      float x=abs(p.x),z=p.y;
      vec2 q=p-vec2(0.,17.04);
      float r=length(q),a=atan(q.y,q.x);
      float aa=clamp(fwidth(r),.004,.15);
      vec3 gold=vec3(1.64,.78,.19),ivory=vec3(2.,1.54,.78);
      vec3 c=mix(vec3(.15,.038,.066),vec3(.89,.24,.041),exp(-.28*r));
      float ray=.5+.5*cos(48.*a);
      c+=gold*(.11*ray+.10*pow(ray,14.))*smoothstep(.96,1.6,r)*(1.-smoothstep(.03,.22,aa));
      float pulse=.5+.5*cos(.95*clock-.92*z+2.1*x);
      c+=gold*(.18+.29*pulse)*exp(-3.8*abs(x-2.68));
      float edge=min(abs(x-2.66),abs(x-2.56));
      float line=min(edge,min(abs(r-1.38),abs(r-1.45)));
      c+=gold*(1.-smoothstep(.008,.01+aa,line))*.79;
      float stem=abs(x-.68-.21*cos(z*1.63));
      c+=gold*.46*exp(-38.*stem)*smoothstep(1.44,1.7,r);
      for(int i=0;i<2;i++){
        float layer=float(i),b=mod(a+.19635*layer+.19635,.3927)-.19635;
        vec2 uv=(r*vec2(cos(b),sin(b))-vec2(.8-.13*layer,0.))/vec2(.43-.05*layer,.127);
        float petal=1.-smoothstep(.92,1.+aa*6.,length(uv));
        c=mix(c,mix(gold,ivory,.48+.36*uv.x)*(.63+.41*layer),petal);
      }
      c=mix(c,vec3(.49,.117,.026)+gold*.22*pow(abs(cos(34.*r)),4.),1.-smoothstep(.36,.37+aa,r));
      c+=ivory*.68*exp(-60.*abs(r-.395));
      // Resolve the LED lattice only within a few metres.
      vec2 led=cos(p*160.);
      return c*(1.-(.09+.045*(led.x+led.y))*(1.-smoothstep(.009,.031,aa)));
    }
    // Ray from the eye via the rippling water to the vertical plane of
    // the wheel. Reflect the main rings, cables and moving cabin lights.
    vec3 lakeside(){
      vec2 p=X.xy-wheel.xy;
      float wave=patchNoise(p*vec2(4.,.63)+vec2(clock*.38,0.))-.5;
      float chop=patchNoise(p*vec2(17.,1.3)-clock*.25)-.5;
      vec3 lake=mix(vec3(.033,.264,.34),vec3(.008,.032,.086),night);
      if(season==WINTER)lake+=vec3(.106,.14,.18)*(1.-.85*night);
      lake*=1.+wave*.4+chop*.25;
      vec3 ray=X-eye;
      if(ray.x<-.01){
        vec2 q=X.yz-wheel.yz-p.x/ray.x*vec2(ray.y,-ray.z);
        q+=vec2(wave*1.1,chop*2.3+wave*3.3);
        float a=atan(q.x,-q.y)-wheelAngle,r=length(q);
        float rings=exp(-2.6*abs(r-wheel.w))+exp(-3.2*abs(r-wheel.w+1.56));
        float spoke=pow(.5+.5*cos(a*${wheel.cabins}.),10.);
        float lamps=spoke*exp(-.57*abs(r-wheel.w));
        float glow=1.-smoothstep(0.,8.,r);
        lake+=(chase(a,r)*(.46*rings+.91*lamps+.1*spoke*step(r,wheel.w))+glow*vec3(1.,.43,.08))
          *mix(.31,.95,night)*(.75+chop);
      }
      return lake;
    }
    vec3 seasonalSurface(vec3 base,vec3 N,float grain){
      ivec4 m=ivec4(round(M*255.));
      bool water=m.rgb==ivec3(34,117,150)||m.rgb==ivec3(30,106,116);
      bool leaves=(m.a==1||m.a==2)&&!water;
      bool flowers=m.a==12&&m.r>125&&m.b>95;
      bool turf=m.a==0&&m.g>m.r&&m.g>m.b;
      bool ridge=m.rgb==ivec3(46,61,91);
      bool cliff=X.y>390.&&m.a==0&&m.r>=60&&m.r<=110&&m.b>m.r&&m.g<105;
      if(water){
        float ripple=patchNoise(X.xy*vec2(.48,5.)+clock*.32);
        vec3 lake=season==WINTER?vec3(.046,.13,.16):vec3(.03,.32,.39);
        float reflection=pow(1.-abs(dot(N,normalize(eye-X))),3.);
        return mix(lake,vec3(.61,.79,.9),reflection*.48)*(.82+.36*ripple);
      }
      vec2 p=X.xy+X.z*vec2(.41,.73);
      if(season==WINTER){
        if(m.a>15&&!flowers)return base;
        float drift=.5*patchNoise(p*.26)+.3*patchNoise(p*1.5)+.2*patchNoise(p*7.);
        float cover=smoothstep(.38,.94,N.z+.44*(drift-.5));
        if(leaves||flowers){
          base*=vec3(.53,.64,.78);
          cover=smoothstep(.39,1.08,.52*N.z+drift+.34*(grain-.5));
          cover*=m.a==2?.74:.9;
        }else if(ridge||cliff){
          vec2 rock=vec2(X.x+.63*X.y,X.z*2.7);
          float ledge=patchNoise(rock*.14)*.65+patchNoise(rock*.63)*.35;
          base=vec3(.059,.115,.16)*(.48+ledge);
          cover=smoothstep(.52,1.28,.51*N.z+.47*drift+.6*ledge)*.74;
        }else if(X.z<.5){
          bool road=m.rgb==ivec3(47,58,74)||m.rgb==ivec3(90,79,107)||m.rgb==ivec3(60,74,94);
          if(road)cover*=.09+.51*smoothstep(.36,.72,drift);
          else cover*=mix(turf?.08:.38,1.,smoothstep(.27,.53,drift));
        }
        return mix(base,vec3(.88,.94,1.)*(.9+.17*drift),cover);
      }
      if(leaves||flowers||turf||ridge){
        float variation=patchNoise(p*.23)*.66+patchNoise(p*2.4)*.34;
        if(ridge)return mix(vec3(.035,.099,.1),vec3(.15,.31,.19),variation);
        if(flowers)return season==SPRING?mix(vec3(.96,.26,.44),vec3(1.,.89,.8),variation)
                                       :mix(vec3(.92,.35,.021),vec3(1.,.87,.18),variation);
        // Flower clusters on low shrubs, with darker leaves showing underneath.
        if(leaves&&m.a==2&&X.z<2.3&&N.z>.1){
          float buds=smoothstep(.61,.8,patchNoise(p*9.)*.68+variation*.32);
          vec3 petal=season==SPRING?vec3(1.,.49,.62):vec3(1.,.86,.21);
          return mix(season==SPRING?vec3(.16,.39,.126):vec3(.024,.235,.096),petal,buds);
        }
        if(season==SPRING){
          if(leaves&&m.a==1&&(m.r>90||m.g==104))
            return mix(vec3(.87,.24,.42),vec3(1.,.85,.89),variation);
          return mix(vec3(.073,.22,.09),vec3(.48,.73,.19),variation)*(.56+M.g);
        }
        return mix(vec3(.012,.125,.085),vec3(.13,.45,.09),variation)*(.38+M.g);
      }
      return base;
    }
    void main(){
      vec3 N=normalize(cross(dFdx(X),dFdy(X)));
      if(ride==-5){
        vec3 v=normalize(eye-X);
        vec3 r=reflect(-v,N);
        float shine=pow(abs(sin(r.x*5.+r.z+.2*sin(clock))),18.);
        float edge=pow(1.-abs(dot(v,N)),3.);
        color=vec4(M.rgb*(.78+.45*abs(N.z)+.6*shine)+vec3(1.,.83,.55)*(.26*edge+.11*shine),1.);
        return;
      }
      bool curved=dot(smoothN,smoothN)>.1;
      if(curved)N=normalize(smoothN)*sign(dot(smoothN,eye-X));
      float d=length(eye-X);
      float sh=1.;
      if(max(abs(shade.x-.5),abs(shade.y-.5))<.499){
        // A shadow texel spans 36 cm in the park. Soften the depth test
        // on rounded sculptures to keep that grid off their shallow slopes.
        for(int i=0;i<2;i++)for(int j=0;j<2;j++){
          float delta=shade.z-texture(shadows,shade.xy+(vec2(i,j)-.5)/2048.).r;
          sh-=.17*(curved?smoothstep(.0035,.011,delta):step(.0019,delta));
        }
      }
      float sunlit=sh*max(0.,dot(N,normalize(vec3(-.46,-.58,1))));
      vec3 lit=vec3(.48,.54,.65)+vec3(1.02,.93,.78)*sunlit;
      if(season==WINTER)lit=vec3(.63,.72,.84)+vec3(.83,.8,.75)*sunlit;
      if(season==SUMMER)lit=vec3(.39,.5,.63)+vec3(1.33,1.17,.93)*sunlit;
      float e=M.a*255./32.;
      if(night>.5){
        lit=vec3(.084,.106,.208)*(.86+.35*N.z)+vec3(.19,.23,.36)*sunlit;
        ivec2 cell=ivec2(clamp(floor((X.xy+200.)/5.),vec2(0),vec2(159)));
        uvec4 ids=texelFetch(tiles,cell,0);
        for(int i=0;i<4;i++){
          vec4 l=texelFetch(lights,ivec2(0,ids[i]),0),v=texelFetch(lights,ivec2(1,ids[i]),0);
          vec3 L=l.xyz-X;
          lit+=v.rgb*(.14+max(0.,dot(N,normalize(L))))/(dot(L,L)+l.w);
        }
        float spill=exp(-.028*length(X.xy-vec2(0,100)));
        lit+=hue*spill*(1.25+.54*cos(X.x*.5+clock)+beat.x*.3);
        vec2 aisle=vec2(abs(X.x)-3.22,X.y-clamp(X.y,59.,105.));
        lit+=hue*exp(-length(aisle)*1.6)*1.7;
      }
      // Use the mipmapped, world-anchored noise on receding floors and walls.
      vec2 grainUV=X.xy+X.z*vec2(.47,.86);
      float grain=patchNoise(grainUV*8.);
      if(season!=AUTUMN&&d<36.)
        grain=mix(patchNoise(grainUV*39.),grain,smoothstep(14.,36.,d));
      vec3 base=M.rgb*M.rgb;
      if(season!=AUTUMN)base=seasonalSurface(base,N,grain);
      // Blend ochre earth into the existing lawn beneath the ribs. Keep snow
      // cover intact and let the original mesh determine the walking height.
      if(X.z<.5&&abs(X.x-251.)<10.&&abs(X.y-54.)<28.&&M.g>M.r&&M.g>M.b&&M.a==0.){
        vec2 q=abs(X.xy-vec2(251.,54.));
        float edge=length(max(q-vec2(3.,20.),0.))+.95*patchNoise(X.xy*.78);
        float bed=1.-smoothstep(4.45,5.87,edge);
        vec3 sand=vec3(.63,.37,.187)*(.72+.22*patchNoise(X.xy*1.5)+.29*patchNoise(X.xy*19.));
        if(season!=WINTER)base=mix(base,sand,bed);
        float row=(X.y-34.-.48*sign(X.x-251.))/3.18;
        vec2 foot=vec2((q.x-4.86)*.66,3.18*(row-clamp(round(row),0.,12.)));
        base*=1.-.54*exp(-dot(foot,foot)*.97);
      }
      vec3 c=base*(lit*(.93+.12*grain)+e*mix(.19,1.,night));
      if(curved&&M.a*255.>21.5){
        float pores=patchNoise(X.xy*23.+X.z*31.);
        vec3 amber=vec3(.83,.47,.21)*exp(-X.z*.47);
        float occlusion=smoothstep(.11,1.22,X.z);
        vec3 fill=mix(vec3(.22,.17,.13),vec3(.5,.51,.57),N.z*.5+.5);
        vec3 ivory=mix(fill+vec3(1.28,1.09,.83)*sunlit,lit+.19+amber,night);
        c=base*ivory*(.69+.31*occlusion)*(.977+.046*pores);
      }else if(curved){
        vec3 V=normalize(eye-X);
        vec3 H=normalize(V+normalize(vec3(-.46,-.58,1.)));
        float gloss=pow(max(0.,dot(N,H)),48.)*sh;
        float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 bounce=mix(vec3(.12,.13,.16),vec3(.17,.21,.28),.5+.5*N.z);
        c=base*(lit*.89+bounce+night*.08)+vec3(.96,.95,1.)*gloss*.58+vec3(.28,.36,.5)*rim;
      }
      int finish=int(round(M.a*255.));
      if(finish>=147&&finish<=152&&abs(X.y-wheel.y)<35.&&abs(X.x-wheel.x)<64.){
        vec2 q=X.yz-wheel.yz;
        if(finish==147){
          float a=atan(q.x,-q.y);
          c=mix(vec3(.91,.79,.53),chase(a,length(q))*1.6,night);
        }else if(finish==148){
          c=base*(lit+.26+night*.69);
        }else if(finish==149){
          if(d<10.||seated&&distance(X,player)<3.)discard;
          vec3 V=normalize(eye-X);
          float glint=smoothstep(.76,.99,abs(dot(N,V)));
          c=mix(vec3(.029,.115,.206)+glint*vec3(.094,.21,.32),vec3(.33,.116,.038),night);
        }else if(finish==150){
          c=base*(lit+.4+night*1.67);
        }else if(finish==151){
          vec2 uv=vec2(.5+(X.y-wheel.y)/11.68,(4.84-X.z)/.96);
          c=mix(vec3(.012,.025,.056),vec3(1.9,1.19,.42),texture(dedication,uv).r);
        }else c=lakeside();
      }
      // Cut away only the metal between the camera and the selected seat.
      // This keeps the front truss from crossing the passenger's face at the top.
      if(seated&&ride==-3&&abs(X.y-player.y)<2.65&&abs(X.z-player.z-1.14)<1.78&&
          (X.x-wheel.x)*(eye.x-player.x)>0.)discard;
      if(seated&&abs(X.x-wheel.x)<6.&&abs(X.x-wheel.x)>1.55){
        vec3 target=player+vec3(0.,0.,1.08),axis=target-eye;
        float t=dot(X-eye,axis)/dot(axis,axis);
        if(t>0.&&t<1.&&length(X-eye-t*axis)<1.43)discard;
      }
      if(abs(M.a*255.-21.)<.1&&d<48.){
        vec2 stitch=vec2(X.x+.45*X.y,X.z)*vec2(48.,87.);
        float weave=sin(stitch.x+.85*sin(stitch.y))*.115+.057*sin(stitch.y);
        c*=1.+weave*(1.-smoothstep(1.,3.,length(fwidth(stitch))));
      }
      if(abs(X.x)<3.4&&abs(X.x)>3.1&&X.y>57.&&X.y<105.&&X.z<4.6&&e>1.){
        c=mix(vec3(.16,.12,.103),hue*(.47+.22*sin(X.y*.33-clock*3.)),night);
      }
      if(M.a>.999&&night>.5)c=sunflower(X.xz)*1.4;
      if(finish==153&&night>.5&&abs(X.x)<3.&&X.y>142.8&&X.y<149.1)c=sunrisePanel(X.xz);
      if(night<.5&&X.y>135.&&X.y<150.&&abs(X.x)<49.&&X.z>7.6){
        vec2 p=X.xz;
        float patina=wash(p*.55)+.48*wash(p*2.7);
        float wear=inkNoise(p*28.)*.32+inkNoise(p*7.)*.21;
        c*=clamp(.97+patina+wear,.38,1.5);
        if(abs(X.x)<12.&&X.y>138.98)c*=.62;
        c=mix(c,vec3(.025,.067,.062)*lit,.63*smoothstep(.26,.52,patina));
        float rim=pow(1.-abs(dot(N,normalize(eye-X))),3.);
        c+=vec3(.14,.066,.025)*rim;
      }
      c*=1.-.65*exp(-4.*dot(X.xy-player.xy,X.xy-player.xy)-3.*abs(X.z-player.z));
      vec3 fog=mix(vec3(.94,.86,.8),vec3(.13,.095,.19),night);
      float density=mix(.00155,.00039,aerial);
      if(season==WINTER){fog=mix(vec3(.8,.87,.95),vec3(.2,.27,.39),night);density*=1.58;}
      if(season==SPRING)fog=mix(vec3(1.,.88,.86),vec3(.24,.13,.26),night);
      if(season==SUMMER){fog=mix(vec3(.72,.9,.98),vec3(.07,.19,.27),night);density*=.76;}
      color=vec4(mix(sqrt(c/(1.+.45*c)),fog,1.-exp(-density*d)),1.);
    }`);
  const lightData=lights.flatMap(([x,y,z,r,g,b,p,s])=>[x,y,z,1.4*s*s+.23,r*p*.02,g*p*.02,b*p*.02,p]);
  texture(2,gl.RGBA32F,2,lights.length,gl.RGBA,gl.FLOAT,new Float32Array(lightData));
  const [frames,points]=flights;
  const drones=gl.createVertexArray();gl.bindVertexArray(drones);
  const flightBuffer=upload(gl.ARRAY_BUFFER,new Uint8Array(buffer,offset,frames*points*12));
  offset+=frames*points*12;
  texture(3,gl.RGBA16UI,160,160,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,new Uint16Array(buffer,offset));
  gl.useProgram(land.handle);
  const grain=new Uint8Array(512*512);
  for(let i=0;i<grain.length;i++)grain[i]=Math.random()*256;
  texture(4,gl.R8,512,512,gl.RED,gl.UNSIGNED_BYTE,grain);
  // Seeded, smoothly filtered noise keeps the same snow banks on every visit.
  let seed=42;
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grain[i]=seed>>>24;
  }
  texture(5,gl.R8,512,512,gl.RED,gl.UNSIGNED_BYTE,grain);
  gl.activeTexture(gl.TEXTURE5);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  // Three texels per spray (origin/scale, direction, material). Draw the whole
  // patch in one batch, even on drivers that emulate instancing with draw loops.
  const leafBudget=64*56;
  const instances=new Float32Array(2*leafBudget*12);
  texture(6,gl.RGBA32F,64*3,2*leafBudget/64,gl.RGBA,gl.FLOAT,null);
  texture(7,gl.RGBA8_SNORM,512,art.normals.data.length/2048,gl.RGBA,gl.BYTE,art.normals.data);
  gl.uniform2i(land.u.porcelainRange,normalStart,art.normals.count);
  gl.uniform1i(land.u.porcelainNormals,7);
  gl.uniform4f(land.u.wheel,wheel.x,wheel.y,wheel.z,wheel.radius);
  // One locally rasterized marquee. No downloads or per-frame text work.
  const panel=document.createElement('canvas');
  panel.width=1024;panel.height=96;
  const label=panel.getContext('2d');
  label.fillStyle='white';label.font='bold 75px "Microsoft YaHei",sans-serif';
  label.textAlign='center';label.textBaseline='middle';
  [...'幸福的词语是晨宇'].forEach((ch,i)=>label.fillText(ch,92+120*i,51));
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panel);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(land.u.dedication,8);
  gl.uniform3fv(land.u['blade[0]'],blades);
  for(const [i,name] of ['shadows','lights','tiles','fibre','weatherNoise','foliage'].entries())gl.uniform1i(land.u[name],i+1);
  const droneShow=program(camera+`
    layout(location=0)in vec3 a;layout(location=1)in vec3 b;
    layout(location=2)in vec3 c;layout(location=3)in vec3 d;
    uniform float phase,pixels;out vec3 rgb;
    void main(){
      gl_Position=project(mix(a,c,phase)+vec3(0,276,106));
      gl_PointSize=clamp(1.4*pixels/gl_Position.w,3.,14.);
      rgb=mix(b,d,phase);
    }`,`in vec3 rgb;out vec4 color;
    void main(){vec2 q=gl_PointCoord-.5;color=vec4(rgb,exp(-dot(q,q)*26.));}`);
  const actor=program(camera+`
    layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;
    layout(location=3)in vec4 ids;layout(location=4)in vec4 weights;
    uniform mat4 bones[25];uniform vec3 position;uniform float heading,scale;
    out vec2 st;out vec3 normal;
    void main(){
      mat4 skin=mat4(0.);
      for(int i=0;i<4;i++)skin+=bones[int(ids[i])]*(weights[i]/128.);
      float c=cos(heading),s=sin(heading);
      mat3 rotation=mat3(-c,s,0,-s,-c,0,0,0,1);
      vec3 X=position+rotation*(skin*vec4(p,1)).xyz*scale;
      normal=rotation*mat3(skin)*n;st=uv;gl_Position=project(X);
    }`,`
    in vec2 st;in vec3 normal;uniform sampler2D skin;uniform float night;uniform vec3 forwardDir,hue;
    out vec4 color;
    void main(){
      vec3 dye=texture(skin,st).rgb;
      if(st.x<-.5){
        int tag=int(ceil(-st.x*.5));
        dye=tag==6?vec3(.98,.82,.75):tag==5?vec3(.94,.91,.87):tag==3?vec3(.96,.72,.42):
          tag==2?vec3(.34,.065,.065):vec3(.84,.1,.08);
      }
      vec3 N=normalize(normal);
      float key=max(0.,dot(N,normalize(vec3(-.45,-.5,.76))));
      float rim=pow(1.-abs(dot(N,forwardDir)),3.);
      color=vec4(dye*(.8+.36*key)*mix(vec3(1.),vec3(.91,.85,.96),night)
        +rim*mix(vec3(.17),.49*hue+vec3(.03),night),1.);
    }`);
  // Share one set of GPU buffers between players wearing the same costume.
  const models=new Map();
  function releaseUnused(){
    const used=new Set([world.actor,...Array.from(world.peers.values(),p=>p.actor)]);
    if(world.cupStart!=null)for(const id of [32,33,34,35])used.add(id);
    for(const [id,model] of models)if(!used.has(id)){
      gl.deleteVertexArray(model.vao);gl.deleteTexture(model.texture);
      gl.deleteBuffer(model.vbo);gl.deleteBuffer(model.ibo);
      models.delete(id);
    }
  }
  function setModel(id,m,bitmap){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vbo=upload(gl.ARRAY_BUFFER,new Uint8Array(m.buffer,0,m.count*24));
    const ibo=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.buffer,m.count*24,m.size));
    attribute(0,3,gl.HALF_FLOAT,24,0);attribute(1,3,gl.HALF_FLOAT,24,6);
    attribute(2,2,gl.HALF_FLOAT,24,12);attribute(3,4,gl.UNSIGNED_BYTE,24,16);
    attribute(4,4,gl.UNSIGNED_BYTE,24,20);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
    gl.generateMipmap(gl.TEXTURE_2D);
    models.set(id,{vao,vbo,ibo,texture,joints:m.joints,size:m.size,scale:1.85/(m.height-m.bottom),bottom:m.bottom});
    gl.bindVertexArray(null);
  }
  // Hierarchical rotations around the exported rest-pose bone heads.
  function character({actor:id,pos,heading,phase,speed,wave,seat=-1,dancing,cupStart,slot=0}){
    const {joints,scale,bottom,texture,vao,size}=models.get(id);
    const stride=Math.sin(phase)*speed,swing=Math.cos(phase)*speed;
    const matrices=new Float32Array(joints.length*16);
    const angles=[],ys=[],zs=[];
    joints.forEach(([parent,,y,z],i)=>{
      let a=0;
      if(i===3||i===6)a=(i===3?-1:1)*stride*.51;
      if(i===3&&wave)a=-wave;
      if(i===9||i===12)a=(i===9?1:-1)*stride*.72;
      if(i===10||i===13)a=-Math.max(0,(i===10?-1:1)*swing)*.67;
      if(dancing){
        if(i===1)a=.17*Math.sin(phase*2);
        if(i===3||i===6)a=-1.36+(i===3?1:-1)*.93*Math.sin(phase);
        if(i===4||i===7)a=-.55-.44*Math.cos(phase*2);
      }
      if(seat>=0){
        if(i===9||i===12)a=-1.44;
        if(i===10||i===13)a=1.34;
        if((i===3&&!wave)||i===6)a=-.45;
      }
      const pc=Math.cos(angles[parent]||0),ps=Math.sin(angles[parent]||0);
      angles[i]=(angles[parent]||0)+a;
      const c=Math.cos(angles[i]),s=Math.sin(angles[i]);
      ys[i]=(ys[parent]||0)+(pc-c)*y-(ps-s)*z;
      zs[i]=(zs[parent]||0)+(ps-s)*y+(pc-c)*z;
      matrices.set([1,0,0,0,0,c,s,0,0,-s,c,0,0,ys[i],zs[i],1],16*i);
    });
    const lift=seat>=0?.51-(joints[9][3]-bottom)*scale:.022+.055*Math.abs(stride);
    const anchor=[pos[0],pos[1],pos[2]-bottom*scale+lift];
    if(cupStart!=null&&championPose.eligible(id)&&seat<0&&show.award!=null)
      championPose.pose(matrices,joints,show.award,scale,slot);
    gl.uniformMatrix4fv(actor.u['bones[0]'],false,matrices);
    gl.uniform1f(actor.u.heading,heading);gl.uniform1f(actor.u.scale,scale);
    gl.uniform3fv(actor.u.position,anchor);
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,0);
  }
  // A looping sequence of the film's blue, scarlet and gold lighting cues.
  const palette=[[1,.48,.12],[1,.75,.40],[1,.095,.028],[.33,.42,.77],[.13,.24,1],[1,.29,.065]];
  function stageHue(t){
    const phase=t/7, index=Math.floor(phase)%palette.length;
    const blend=.5-.5*Math.cos(Math.PI*(phase%1));
    return palette[index].map((v,i)=>v+(palette[(index+1)%palette.length][i]-v)*blend);
  }
  const glow=`in vec3 rgb;out vec4 color;
    void main(){
      vec2 q=gl_PointCoord-.5;float r=dot(q,q);
      color=vec4(rgb*(exp(-66.*r)+.16*exp(-13.*r)),1.);
    }`;
  const lamps=program(camera+`
    layout(location=0) in vec4 lamp;
    uniform float clock,pixels;uniform vec3 hue;out vec3 rgb;
    void main(){
      vec3 p=lamp.xyz;float seed=lamp.w;
      if(seed<1.){
        p.z+=.18*sin(clock*4.+seed*27.);
        p.x+=.21*sin(clock*2.3+p.y*.2+seed);
      }
      gl_Position=project(p);
      float wave=.5+.5*sin(.22*p.y+.08*p.x-2.4*clock+4.*seed);
      rgb=mix(hue*hue,vec3(1.,.78,.54),.18*seed)*(.32+1.45*wave)*(.45+.55*seed);
      gl_PointSize=clamp(pixels*.59/gl_Position.w,2.,10.);
      if(seed>1.){
        rgb=mix(hue,vec3(1.,.92,.74),.31)*(1.35+1.63*wave);
        gl_PointSize=clamp(pixels*1.17/gl_Position.w,5.,36.);
      }
    }`,glow);
  // Small additive bulbs follow both faces of the rim. The parked lights
  // belong to the promenade, so their reflections stay put as the wheel turns.
  const wheelLights=program(camera+`
    uniform vec4 wheel;uniform float wheelAngle,pixels,clock;
    out vec3 rgb;
    void main(){
      int i=gl_VertexID;
      vec3 p=wheel.xyz;
      float size;
      if(i<32){
        bool tall=i<12;
        float a=tall?(.25+float(i/2)*.511)*(i%2==0?1.:-1.):float(i-12)*.31415927;
        float k=tall?1.24:1.025;
        p+=vec3(39.+22.*k*cos(a),21.*k*sin(a),-p.z+(tall?3.57:1.175));
        size=tall?3.55:1.4;
        rgb=vec3(.64,.28,.048);
      }else{
        int id=(i-32)/2,slot=id%24;
        float side=i%2==0?1.:-1.;
        float a=float(id/24)*${wheelStep}+wheelAngle;
        float r=wheel.w;
        if(slot<8)a+=float(slot)*${wheelStep/8};
        else r-=2.+float(slot-8)*1.35;
        p+=vec3(2.19*side,r*sin(a),-r*cos(a));
        float crest=pow(.5+.5*cos(a*3.+clock*1.2-r*.48),5.);
        rgb=mix(vec3(1.,.091,.024),vec3(1.,.83,.46),crest);
        rgb*=slot<8?.75:.095+.72*crest;
        size=slot<8?2.4:1.76+.89*crest;
      }
      gl_Position=project(p);
      gl_Position.z-=.001;
      gl_PointSize=clamp(size*pixels/gl_Position.w,1.,72.);
      rgb*=smoothstep(2.,12.,gl_Position.w);
    }`,glow);
  const beams=program(camera+`
    uniform float clock;uniform vec3 hue;out vec3 rgb;out vec2 uv;
    void main(){
      int i=gl_VertexID/6,j=gl_VertexID%6;
      float x=(j==1||j==2||j==4)?1.:-1.,y=(j==2||j==4||j==5)?1.:0.;
      float f=float(i%11)/10.-.5,bank=float(i/11);
      float angle=f*1.34+.4*sin(clock*.65+bank*.37)+.115*sin(clock*.27+f*5.);
      if(hasConcertLook){
        if(arrangement==1.)angle=sign(f)*(.28+.21*cos(clock+bank))+.54*f;
        if(arrangement==2.)angle=.65*sin(clock*.75+bank*.4)+.32*f;
      }
      vec3 p=vec3((i<33?-77.:77.)+f*6.,24.+float(i/11%3)*41.,23.);
      vec3 dir=normalize(vec3(sin(angle),-.25+.31*cos(clock*.34+bank),cos(angle)));
      float width=4.3,reach=108.;
      if(i>=66){
        p=vec3((bank-8.)*21.+f*12.,105.,5.);
        dir=normalize(vec3(sin(angle*.76),-.48+.26*cos(clock*.76),cos(angle)));
        width=2.3;reach=69.;
      }
      if(i>=121){
        p=vec3(f*41.,28.,22.);dir=normalize(vec3(.65*sin(angle+f),-.64,-1.));
        width=1.2;reach=26.;
      }
      vec3 axis=normalize(cross(p-eye,dir));
      gl_Position=project(p+dir*reach*y+axis*x*(.14+y*width));
      rgb=mix(hue,vec3(1.,.91,.69),.25+.24*sin(bank*6.+f*9.+.4*clock))
          *(.64+.22*cos(bank+clock+f*7.)+.14*sin(clock*4.));
      if(hasConcertLook){
        vec3 beam=mix(beamA,beamB,.5+.5*sin(bank*2.+f*8.+.45*clock));
        rgb=mix(beam,accentLight,.21)*(.76+.24*cos(bank+clock+f*7.));
      }
      uv=vec2(x,y);
    }`,`in vec3 rgb;in vec2 uv;out vec4 color;
    void main(){
      float fade=pow(1.-uv.y,2.)*.142/(.17+uv.y);
      color=vec4(rgb*fade*exp(-3.5*uv.x*uv.x),1.);
    }`);
  const {zones,ribbon,paper}=window.walkAssets.names;
  const pointsOnStage=[],launch=[];
  for(const [x0,y0,x1,y1] of zones){
    for(let x=x0+.4;x<x1;x+=.86)for(let y=y0+.3;y<y1;y+=.86){
      if(Math.abs(x)>68&&y>15)continue;
      pointsOnStage.push(x+Math.random()*.52-.26,y+Math.random()*.46-.23,1.54+.56*Math.random(),Math.random());
    }
  }
  for(let i=0;i<240;i++){
    const a=i*Math.PI/120,x=16.85*Math.cos(a),y=43+16.85*Math.sin(a);
    pointsOnStage.push(x,y,4.78,1.2);
    if(i%6===0&&(Math.abs(x)>3.5||y<43))launch.push(x,y,4.64);
  }
  for(const s of [-1,1]){
    for(let i=0;i<17;i++)launch.push(s*(4+53*i/16),105,4.6,s*(4+53*i/16),142.75,6.1);
    for(let i=0;i<18;i++)launch.push(s*3.27,60+i*44/17,4.63,s*(17+45*i/17),43,4.64);
    for(let y=60;y<105;y+=.8)pointsOnStage.push(3.21*s,y,4.64,1.35);
  }
  for(let x=-56;x<57;x+=1.3)pointsOnStage.push(x,105,4.96,1.5,x,124,6.2,1.5);
  const crowd=gl.createVertexArray();gl.bindVertexArray(crowd);
  upload(gl.ARRAY_BUFFER,new Float32Array(pointsOnStage));attribute(0,4,gl.FLOAT,16,0);

  // World-space emitters only. The film's close-up camera overlays would obscure navigation.
  const header=camera+`
    #define side rightDir
    #define up upDir
    #define T clock
    uniform float clock;
    float hash(float v){return fract(sin(11.31*v+4.2)*11871.2);}
  `;
  const streamers=program(header+ribbon,`in vec3 c;in float across,altitude;out vec4 color;
    void main(){if(altitude<.18)discard;color=vec4(sqrt(max(c,vec3(0.)))*(1.-.15*across*across),1.);}`);
  const burstPaper=paper.replace(/float birth=[^;]+;/,'float birth=b*.10;');
  const flakes=program(header+burstPaper,`in vec3 c;in vec2 uv;in float opacity,softness;out vec4 color;
    void main(){
      float r=max(abs(uv.x),abs(uv.y));
      color=vec4(sqrt(max(c,vec3(0.))),opacity*(1.-smoothstep(1.-softness,1.,r)));
    }`);
  const jets=gl.createVertexArray();gl.bindVertexArray(jets);
  const copies=96;
  const bases=new Float32Array(launch.length*copies);
  for(let i=0;i<copies;i++)bases.set(launch,i*launch.length);
  upload(gl.ARRAY_BUFFER,bases);attribute(0,3,gl.FLOAT,12,0);gl.vertexAttribDivisor(0,1);
  gl.bindVertexArray(null);
  function concert(use,time,height,hue){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
    use(lamps);gl.uniform1f(lamps.u.pixels,height*.69);gl.uniform3fv(lamps.u.hue,hue);
    gl.bindVertexArray(crowd);gl.drawArrays(gl.POINTS,0,pointsOnStage.length/4);
    gl.bindVertexArray(null);
    use(beams);gl.uniform3fv(beams.u.hue,hue);gl.drawArrays(gl.TRIANGLES,0,132*6);
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // World-space pyrotechnics use the same launch sites as the film ribbons.
  const goldJets=program(camera+`
    layout(location=0)in vec3 base;
    uniform float age,pixels;
    out vec4 ink;
    float randomValue(float x){return fract(sin(x*13.37+.19)*43758.5453);}
    void main(){
      float id=float(gl_InstanceID*321+gl_VertexID/3);
      float tail=float(gl_VertexID%3);
      float u=randomValue(id),v=randomValue(id+188.),w=randomValue(id+421.);
      float duration=.49+.48*w;
      float t=fract(age/duration+u)*duration;
      float born=age-t;
      t=max(0.,t-.009*tail);
      float angle=6.283185*v;
      float spread=1.9*randomValue(id+71.);
      float height=base.y>=104.?23.:14.;
      float power=.72+.28*cos(4.*born+.14*base.x);
      vec3 p=base+vec3(spread*cos(angle),spread*sin(angle),height*(.62+.38*u)*power)*t;
      p.z-=5.8*t*t;
      float alpha=(1.-smoothstep(.38,1.,t/duration))*(1.-tail*.28);
      alpha*=smoothstep(0.,.12,born)*(1.-smoothstep(7.2,7.9,born));
      ink=vec4(1.,.44+.5*u,.08+.57*u,alpha);
      gl_Position=project(p);
      gl_PointSize=clamp((.21+.17*v)*pixels/max(.2,gl_Position.w),1.6,20.);
    }`,`in vec4 ink;out vec4 color;
        void main(){vec2 p=gl_PointCoord-.5;color=vec4(ink.rgb,ink.a*exp(-14.*dot(p,p)));}`);
  function goldShow(use,age,height,zoom){
    if(age<0||age>=9)return;
    gl.bindVertexArray(jets);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
    use(goldJets);
    gl.uniform1f(goldJets.u.age,age);
    gl.uniform1f(goldJets.u.pixels,height*.69*zoom);
    gl.drawArraysInstanced(gl.POINTS,0,264,launch.length/3);
    gl.depthMask(true);gl.disable(gl.BLEND);
    // The second volley starts as the camera cuts wide.
    for(const start of [0,3.55]){
      const t=age-start;
      if(t<0||t>=5.38)continue;
      use(streamers);
      gl.uniform1f(streamers.u.age,t);gl.uniform1f(streamers.u.duration,5.38);
      gl.uniform1i(streamers.u.style,1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,74,launch.length/3*19);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      use(flakes);gl.uniform1f(flakes.u.clock,age);gl.uniform1f(flakes.u.age,t);
      gl.uniform1i(flakes.u.style,4);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,6,bases.length/3);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }

  function burst(use,time,night){
    const manual=show.age('ribbons');
    const age=manual<15?manual:night?(time+14)%32:Infinity;
    if(age>=7.8)return;
    const style=manual<15?show.style:Math.floor((time+14)/32)%3;
    gl.bindVertexArray(jets);
    use(streamers);
    gl.uniform1f(streamers.u.age,age);gl.uniform1f(streamers.u.duration,7.8);
    gl.uniform1i(streamers.u.style,[3,0,1][style]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,74,launch.length/3*18);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    use(flakes);
    gl.uniform1f(flakes.u.clock,age);
    gl.uniform1i(flakes.u.style,3);gl.uniform1f(flakes.u.age,age);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,6,bases.length/3);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  }
  // Independent cues use elapsed seconds, including in a reduced-motion park.
  const festival=program(camera+`
    uniform float elapsed,pixels;uniform int effect;
    out vec4 dye;
    float rnd(float n){return fract(sin(n*12.9898+78.233)*43758.5453);}
    const float tau=6.2831853;
    void main(){
      int i=gl_VertexID;
      float id=float(i),a=rnd(id),b=rnd(id+71.),c=rnd(id+321.);
      vec3 p;
      float size,alpha;
      if(effect==0){
        // Fan of water cannons across the main deck and the runway edges.
        int k=i%32;
        float t=fract(a+elapsed*.56);
        float src=elapsed-t/.56;
        float dir=k%2==0?-1.:1.;
        p=k<20?vec3(dir*(6.+float(k/2)*5.3),105.,4.7):vec3(dir*3.24,62.+float((k-20)/2)*7.,4.7);
        float amp=.86+.14*sin(src*3.1+p.x*.14);
        float spread=i%3==0?1.:.19;
        p+=vec3(dir*(3.4+spread*(b-.5)*4.)*t+(c-.5)*t,-t*(5.+2.*c),t*(1.-t)*(73.+spread*(b-.5)*18.)*amp);
        alpha=step(0.,src)*step(src,6.)*(1.-t*t)*.89;
        dye=vec4(mix(vec3(.29,.74,1.),vec3(.94,.99,1.),b),alpha);size=.31+.23*t;
      }else if(effect==1){
        // Three salvos around the perimeter with a rising comet and falling trails.
        int shell=i/1440;
        float star=float(i/6),tail=float(i%6)/6.,k=float(shell);
        float t=elapsed-3.4*floor(k/14.)-.14*mod(k,5.)-tail*.19;
        float phi=tau*mod(k,14.)/14.,h=69.+rnd(k)*71.;
        p=vec3(124.*cos(phi),50.+158.*sin(phi),h);
        float z=rnd(star+5.)*2.-1.,r=sqrt(max(0.,1.-z*z)),theta=tau*rnd(star);
        float u=max(0.,t-1.1);
        p.z*=smoothstep(0.,1.1,t);
        p+=vec3(r*cos(theta),r*sin(theta),z)*(1.-exp(-1.7*u))*(37.+rnd(star+21.)*35.);
        p.z-=u*u*6.5;
        alpha=step(0.,t)*(1.-smoothstep(1.,2.86,u))*(1.-tail);
        if(t<1.1&&i%1440>=6)alpha=0.;
        vec3 tint=.53+.47*cos(vec3(0.,2.1,4.2)+k*2.24);
        dye=vec4(mix(vec3(1.,.81,.39),tint,smoothstep(0.,.28,u)),alpha);
        size=1.68-tail*.95;
      }else if(effect==2){
        float phi=tau*float(i%40)/40.,t=fract(elapsed*.83+a),src=elapsed-t/.83;
        float radius=16.+t*(b*4.-1.);
        p=vec3(vec2(285.,55.)+radius*vec2(cos(phi),sin(phi)),.85+t*(21.+c*16.)-17.*t*t);
        alpha=step(0.,src)*step(src,6.6)*(1.-t);
        dye=vec4(1.,.32+.68*b,.07+.45*c,alpha);size=.18+.13*c;
      }else{
        float t=fract(a+elapsed*(.44+.53*b)),r=(1.-t)*sqrt(c)*1.36;
        p=vec3(68.+r*cos(b*tau)+.35*sin(t*6.+elapsed),458.+r*sin(b*tau),.51+t*(2.+3.3*c));
        dye=vec4(1.,.13+.32*(1.-t),.016,(1.-t)*.19);size=.44*(1.-t)+.046;
      }
      gl_Position=project(p);
      gl_PointSize=clamp(size*pixels/max(.1,gl_Position.w),1.5,68.);
    }`,`in vec4 dye;out vec4 color;
    void main(){color=vec4(dye.rgb,dye.a*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));}`);
  function display(use,height,night,cam){
    const ages=[show.age('jets'),show.age('sky'),show.age('sparks'),
      night&&Math.hypot(cam.pos[0]-68,cam.pos[1]-458)<185?world.time:Infinity];
    for(let i=0;i<4;i++){
      if(ages[i]>=[8,12,8,Infinity][i])continue;
      use(festival);gl.bindVertexArray(null);
      gl.uniform1f(festival.u.elapsed,ages[i]);gl.uniform1i(festival.u.effect,i);
      gl.uniform1f(festival.u.pixels,height*.69*cam.zoom);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,i===0||(!night&&i===1)?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
      gl.depthMask(false);gl.drawArrays(gl.POINTS,0,[28800,60480,20400,1350][i]);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
  }
  const rides=groups.filter(g=>g.kind>=9);
  const mechanisms=groups.filter(g=>g.motion);
  const terrain=groups.filter(g=>g.kind<4&&!g.rotor&&!g.rim&&!g.cabin&&!g.motion);
  const rotors=groups.filter(g=>g.rotor);
  // One folded spray of leaves, instanced on the original crown triangles.
  // Keep the collision mesh and the streamed overview independent of this LOD.
  let patch=null,sprays=0,outgoing=0,patchTime=0;
  let roots=new Map(),nextRoots=new Map();
  function drawFoliage([x,y,z]){
    gl.bindVertexArray(null);
    const distance2=(a,b,c)=>(a-x)**2+(b-y)**2+(c-z)**2;
    const moved=patch?distance2(patch.x,patch.y,patch.z):Infinity;
    if(moved>16||patch.detailed!==detailed||show.clock<patchTime){
      // A hard leaf budget used to replace entire clumps on a single frame.
      // Carry over shared stems and ease only the additions and removals.
      const blend=moved<100&&show.clock>=patchTime;
      if(blend)instances.copyWithin(leafBudget*12,0,sprays*12);
      patch={x,y,z,detailed};patchTime=show.clock;
      sprays=outgoing=0;nextRoots.clear();
      const nearby=terrain.filter(g=>g.kind===0&&distance2(g.x,g.y,g.z)<(55+g.r)**2);
      // Visit faces in distance bands, not mesh order. Dense hedges must not
      // consume the entire budget on one side of a path.
      const bands=Array.from({length:56},()=>[]);
      for(const g of nearby)for(let i=g.start;i<g.start+g.count;i+=3){
        const a=faces[i]*4,rgba=a*4+12,type=colors[rgba+3];
        if((type!==1&&type!==2)||colors[rgba]===30)continue;
        const d=Math.floor(Math.sqrt(distance2(xyz[a],xyz[a+1],xyz[a+2])));
        if(d<bands.length)bands[d].push(i);
      }
      // Seed each triangle separately to keep branches fixed across cell changes.
      let state;
      const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)>>>8)/16777216;
      outer:for(const band of bands)for(const i of band){
        const a=faces[i]*4,rgba=a*4+12,type=colors[rgba+3];
        const b=faces[i+1]*4,c=faces[i+2]*4;
        const shrub=type===2&&Math.max(xyz[a+2],xyz[b+2],xyz[c+2])<2.4;
        if(shrub&&distance2(xyz[a],xyz[a+1],xyz[a+2])>22**2)continue;
        const ux=xyz[b]-xyz[a],uy=xyz[b+1]-xyz[a+1],uz=xyz[b+2]-xyz[a+2];
        const vx=xyz[c]-xyz[a],vy=xyz[c+1]-xyz[a+1],vz=xyz[c+2]-xyz[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        const area=Math.sqrt(nx*nx+ny*ny+nz*nz)*.5;
        if(nz< -area||area<.002)continue;
        state=Math.imul(i+1,2654435761);
        const count=Math.floor(area*(shrub?14:.66)+random());
        const yaw=Math.atan2(ny,nx);
        for(let j=0;j<count;j++){
          let u=random(),v=random();
          if(u+v>1){u=1-u;v=1-v;}
          const angle=yaw+(random()-.5)*(nz>1.5*area?6.28:1.7);
          const k=sprays*12;
          instances[k]=xyz[a]+u*ux+v*vx;
          instances[k+1]=xyz[a+1]+u*uy+v*vy;
          instances[k+2]=xyz[a+2]+u*uz+v*vz;
          instances[k+3]=(shrub?.4:1.25)*(.73+random()*.6);
          instances[k+4]=Math.cos(angle);instances[k+5]=Math.sin(angle);
          const id=i*leafBudget+j;
          nextRoots.set(id,k);
          instances[k+6]=!blend||roots.has(id)?1:0;
          instances[k+7]=1;
          for(let lane=0;lane<4;lane++)instances[k+8+lane]=colors[rgba+lane]/255;
          if(++sprays===leafBudget)break outer;
        }
      }
      if(blend)for(const [id,offset] of roots){
        if(nextRoots.has(id))continue;
        const k=(sprays+outgoing++)*12,old=leafBudget*12+offset;
        instances.copyWithin(k,old,old+12);
        instances[k+6]=1;instances[k+7]=0;
      }
      [roots,nextRoots]=[nextRoots,roots];
      gl.activeTexture(gl.TEXTURE6);
      const rows=Math.ceil((sprays+outgoing)/64);
      if(rows)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64*3,rows,gl.RGBA,gl.FLOAT,instances);
      gl.activeTexture(gl.TEXTURE0);
    }
    const t=Math.min(1,(show.clock-patchTime)/.18);
    const count=sprays+(t<1?outgoing:0);
    if(count){
      gl.uniform1i(land.u.ride,-1);
      gl.uniform1f(land.u.leafBlend,t*t*(3-2*t));
      gl.drawArrays(gl.TRIANGLES,0,bladeVertices*count);
    }
  }
  const emblem=groups.find(g=>g.kind===4);
  const marker=program(camera+`
    layout(location=0) in vec3 p;
    uniform vec3 goal;uniform vec2 pixel;uniform float clock;
    out float h;flat out int layer;
    void main(){
      h=p.y+.47;
      vec4 anchor=project(goal);
      float size=clamp(410./max(.5,anchor.w),48.,64.);
      float bob=5.+3.*sin(clock*4.);
      layer=gl_InstanceID/8;
      float angle=float(gl_InstanceID%8)*.785398;
      vec2 stroke=vec2(cos(angle),sin(angle))*(layer==0?1.87:layer==1?.59:0.);
      anchor.xy+=pixel*anchor.w*(vec2(p.x*size,h*size+bob)+stroke);
      gl_Position=anchor;
    }`,`
    in float h;flat in int layer;uniform float night;out vec4 color;
    void main(){
      vec3 edge=mix(vec3(1.,.96,.87),vec3(.24,.015,.06),night);
      vec3 fill=mix(vec3(1.,.14,.04),mix(vec3(.78,.015,.095),vec3(1.,.96,.74),night),h);
      color=vec4(layer==0?edge:fill,1.);
    }
  `);
  // A repeating volume of particles anchored in world space. The depth buffer
  // hides flakes and petals behind buildings, trees and performers.
  const weather=program(camera+`
    uniform float clock,pixels;
    out float opacity,angle;
    float randomAt(float n){return fract(sin(n)*43758.5453);}
    void main(){
      float id=float(gl_VertexID)+1.;
      float a=randomAt(id*13.7),b=randomAt(id*57.3),c=randomAt(id*5.9);
      float phase=6.283*a+clock*(.7+b);
      vec3 p=vec3(a,b,c)*32.;
      if(season==SUMMER){
        p.xy+=vec2(sin(phase),cos(phase*.6))*.55;
        p.z=.35+4.8*c+.3*sin(phase*.82);
      }else{
        p.xy+=vec2(.43*clock+.42*sin(phase),.28*cos(phase));
        p.z-=clock*(.78+.66*a)*(season==SPRING?.56:1.);
      }
      vec3 delta=mod(p-eye+16.,32.)-16.;
      gl_Position=project(eye+delta);
      float d=length(delta);
      opacity=smoothstep(.36,1.7,d)*(1.-smoothstep(9.,16.,d));
      float size=.024+.046*c;
      if(season==SUMMER){
        opacity*=pow(.5+.5*sin(phase*1.65),2.)*(1.-smoothstep(5.,10.,eye.z));
        size=.16;
      }
      if(season==SPRING)size=.115;
      gl_PointSize=clamp(pixels*size/max(gl_Position.w,.2),1.75,24.);
      angle=phase*1.7;
    }`,`
    in float opacity,angle;uniform float night;out vec4 color;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      if(season==SUMMER){
        color=vec4(1.,.96,.36,opacity*(exp(-dot(q,q)*5.)+.8*exp(-dot(q,q)*50.)));
      }else if(season==SPRING){
        q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
        q.y*=1.2+1.45*abs(sin(angle*.66));
        color=vec4(1.,.66+.16*q.x,.77,opacity*(1.-smoothstep(.43,.96,length(q))));
      }else{
        color=vec4(mix(vec3(1.),vec3(.78,.89,1.),night),opacity*(1.-smoothstep(.17,1.,length(q))));
      }
    }`);
  // Resolve thin geometry after MSAA. A one-pixel highlight between two
  // darker neighbours flickers as it crosses the sample grid. Keep broad
  // gradients, flat colours and the character pass untouched.
  const edgeResolve=program(`
    void main(){
      vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(corner*2.-1.,0.,1.);
    }`,`
    uniform sampler2D frame;
    out vec4 color;
    float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){
      vec2 px=1./vec2(textureSize(frame,0)),uv=gl_FragCoord.xy*px;
      vec3 c=texture(frame,uv).rgb;
      vec3 h=.5*(texture(frame,uv+vec2(px.x,0.)).rgb+texture(frame,uv-vec2(px.x,0.)).rgb);
      vec3 v=.5*(texture(frame,uv+vec2(0.,px.y)).rgb+texture(frame,uv-vec2(0.,px.y)).rgb);
      vec2 w=.27*smoothstep(vec2(.032),vec2(.16),abs(vec2(luma(h-c),luma(v-c))));
      color=vec4(c+(h-c)*w.x+(v-c)*w.y,1.);
    }`);
  const resolved=gl.createTexture();
  let frameWidth=0,frameHeight=0,canResolve=!!resolved;
  function smoothEdges(){
    if(!canResolve)return;
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const resized=w!==frameWidth||h!==frameHeight;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,resolved);
    if(resized){
      frameWidth=w;frameHeight=h;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
    // The default buffer is opaque RGB. If a device cannot resolve it,
    // preserve the original scene instead of sampling an empty texture.
    if(resized&&gl.getError()!==gl.NO_ERROR){
      canResolve=false;gl.deleteTexture(resolved);return;
    }
    gl.useProgram(edgeResolve.handle);gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
  }
  function draw({use,cam,forward,right,up,lens,height,night,time,look}){
    world.time=time;
    const aerial=cam.aerial||0;
    const {pos,first,goal}=world;
    use(land);gl.bindVertexArray(mesh);
    gl.uniform1f(land.u.aerial,aerial);
    gl.uniform3fv(land.u.player,pos);
    const hue=look ? look.primary : stageHue(time);
    gl.uniform3fv(land.u.hue,hue);
    gl.uniform1i(land.u.ride,0);
    gl.uniform1f(land.u.wheelAngle,world.wheelAngle);
    gl.uniform1i(land.u.seated,world.seat>=0);
    const kx=Math.hypot(1,lens[0]),ky=Math.hypot(1,lens[1]);
    drawGroups(terrain,g=>{
      const x=g.x-cam.pos[0],y=g.y-cam.pos[1],z=g.z-cam.pos[2];
      const d=x*forward[0]+y*forward[1]+z*forward[2];
      if(d< -g.r||Math.abs(x*right[0]+y*right[1])*lens[0]>d+kx*g.r||
         Math.abs(x*up[0]+y*up[1]+z*up[2])*lens[1]>d+ky*g.r)return false;
      if(g.kind>=1)return visibleAt(g.kind,night)&&d<(g.wheel?650:340)+g.r+700*aerial;
      // Long-span roads, floors and LED strips can pass under the camera
      // even when their batch centre is hundreds of metres away. Their coarse
      // copies round to 45 cm and collapse onto nearby walls and ground.
      if(g.cell.wide)return g.kind===0;
      // Switch to detail on approach, but wait until the player is farther
      // away to switch back. Camera sway near a boundary must not swap meshes.
      const radius=g.cell.far===false?144:120;
      g.cell.far=x*x+y*y+z*z>radius*radius;
      const visible=g.kind===-2&&!detailed||(g.kind<0)===g.cell.far;
      return visible && d<425+g.r+700*aerial && g.r>.002*d;
    });
    if(Math.hypot(cam.pos[0],cam.pos[1]-90)<410+700*aerial){
      for(const g of mechanisms){
        if(!visibleAt(g.kind,night))continue;
        const shift=show.offset(g.motion,g.index);
        if(!shift)continue;
        gl.uniform1i(land.u.ride,g.kind===5?-5:0);
        gl.uniform3fv(land.u.shift,shift);
        gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.start*4);
      }
      gl.uniform1i(land.u.ride,0);
      gl.uniform3f(land.u.shift,0,0,0);
    }
    const dx=wheel.x-cam.pos[0],dy=wheel.y-cam.pos[1],dz=wheel.z-cam.pos[2];
    const depth=dx*forward[0]+dy*forward[1]+dz*forward[2];
    const wheelVisible=depth> -34&&depth<684+700*aerial&&
        Math.abs(dx*right[0]+dy*right[1])*lens[0]<depth+34*kx&&
        Math.abs(dx*up[0]+dy*up[1]+dz*up[2])*lens[1]<depth+34*ky;
    if(wheelVisible){
      gl.uniform1i(land.u.ride,-3);
      gl.drawElements(gl.TRIANGLES,rim.count,gl.UNSIGNED_INT,rim.start*4);
      gl.uniform1i(land.u.ride,-4);
      gl.drawElementsInstanced(gl.TRIANGLES,cabin.count,gl.UNSIGNED_INT,cabin.start*4,wheel.cabins);
    }
    if(Math.hypot(cam.pos[0]-26,cam.pos[1]-430)<180+750*aerial)for(const g of rides){
      gl.uniform1i(land.u.ride,g.kind);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.start*4);
    }
    if(Math.hypot(cam.pos[0]-285,cam.pos[1]-135)<240+750*aerial){
      gl.uniform1i(land.u.ride,-2);
      for(const g of rotors){
        gl.uniform3f(land.u.rotor,...g.rotor,rotorAngle(g,time));
        gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.start*4);
      }
    }
    if(!aerial&&cam.pos[2]<90)drawFoliage(cam.pos);
    if(!aerial)smoothEdges();
    if(world.peers.size||(!first&&models.has(world.actor)&&cam.distance>1)){
      use(actor);gl.uniform3fv(actor.u.hue,hue);
      if(!first&&models.has(world.actor)&&cam.distance>1)character(world);
      if(world.cupStart!=null&&show.award!=null){
        const team=[35,32,33,34].filter(id=>id!==world.actor);
        team.forEach((id,i)=>{
          if(!models.has(id))return;
          const slot=i+1,{x,y,heading}=championPose.mark(slot);
          character({actor:id,pos:[x,y,5.33+show.height()],heading,slot,
                     phase:0,speed:0,cupStart:world.cupStart});
        });
      }
      for(const peer of world.peers.values()){
        const d=Math.hypot(...peer.pos.map((v,i)=>v-cam.pos[i]));
        const clear=Math.hypot(peer.pos[0]-cam.pos[0],peer.pos[1]-cam.pos[1])>.55||
          cam.pos[2]<peer.pos[2]||cam.pos[2]>peer.pos[2]+1.95;
        if(d<120&&clear&&models.has(peer.actor))character(peer);
      }
    }
    if(night){
      if(wheelVisible||Math.hypot(dx,dy)<90){
        gl.bindVertexArray(null);use(wheelLights);
        gl.uniform4f(wheelLights.u.wheel,wheel.x,wheel.y,wheel.z,wheel.radius);
        gl.uniform1f(wheelLights.u.wheelAngle,world.wheelAngle);
        gl.uniform1f(wheelLights.u.pixels,height*lens[1]*.5);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        gl.drawArrays(gl.POINTS,0,32+wheel.cabins*48);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      if(Math.hypot(cam.pos[0],cam.pos[1]-42)<320)concert(use,time,height,hue);
      use(droneShow);gl.bindVertexArray(drones);gl.bindBuffer(gl.ARRAY_BUFFER,flightBuffer);
      const index=Math.floor(time/8);
      for(let i=0;i<2;i++){
        const at=((index+i)%frames)*points*12;
        attribute(i*2,3,gl.HALF_FLOAT,12,at);
        attribute(i*2+1,3,gl.HALF_FLOAT,12,at+6);
      }
      const t=Math.min(1,Math.max(0,(time%8-5)/3));
      gl.uniform1f(droneShow.u.phase,t*t*(3-2*t));gl.uniform1f(droneShow.u.pixels,height*.69);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
      gl.drawArrays(gl.POINTS,0,points);gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(show.award!=null){
      if(night)goldShow(use,show.award-3.35,height,cam.zoom);
    }else if(Math.hypot(cam.pos[0],cam.pos[1]-42)<320)burst(use,time,night);
    display(use,height,night,cam);
    if(world.season===3||world.season===0||(world.season===1&&night)){
      gl.bindVertexArray(null);use(weather);
      gl.uniform1f(weather.u.pixels,height*lens[1]*.5);
      gl.enable(gl.BLEND);gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA,world.season===1?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS,0,world.season===3?8400:world.season===0?1250:720);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(goal){
      use(marker);gl.bindVertexArray(mesh);
      gl.uniform3fv(marker.u.goal,goal);
      gl.uniform2f(marker.u.pixel,2/gl.drawingBufferWidth,2/height);
      gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
      gl.drawElementsInstanced(gl.TRIANGLES,emblem.count,gl.UNSIGNED_INT,emblem.start*4,17);
      gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    }
    gl.bindVertexArray(null);
  }
  const world={draw,ray,addDetail,setModel,hasModel:id=>models.has(id),releaseUnused,peers:new Map(),
    show,wheel,seatPosition,platformCabin,seat:-1,wheelAngle:0,
    season:2,phase:0,speed:0,first:false,goal:null,time:2};
  return world;
};
