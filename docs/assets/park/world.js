// V14 uses metres, with Z up and the main stage to the north.
window.createWalkWorld = function ({gl, program, camera}, asset) {
  const {batches, buffer, flights, lights} = asset;
  const vertices = batches.reduce((n,b)=>n+b[5],0);
  const xyz = new Float32Array(vertices*4);
  const colors = new Uint8Array(xyz.buffer);
  const faces = new Uint32Array(batches.reduce((n,b)=>n+b[6],0));
  let offset=0, vertex=0, start=0;
  const groups=batches.map(([kind,x,y,z,step,n,count])=>{
    const pos = new Int16Array(buffer,offset,n*5);
    const rgba = new Uint8Array(buffer,offset,n*10);
    let radius=0;
    for(let i=0;i<n;i++){
      const j=4*(vertex+i), a=pos[i*5]*step,b=pos[i*5+1]*step,c=pos[i*5+2]*step;
      xyz[j]=x+a;xyz[j+1]=y+b;xyz[j+2]=z+c;
      radius=Math.max(radius,a*a+b*b+c*c);
      for(let k=0;k<4;k++)colors[4*j+12+k]=rgba[i*10+6+k];
    }
    offset+=n*10;
    const ids=new Uint16Array(buffer,offset,count);
    for(let i=0;i<count;i++)faces[start+i]=vertex+ids[i];
    const group={kind,start,count,x,y,z,r:Math.sqrt(radius)};
    vertex+=n;start+=count;offset+=count*2;
    return group;
  });

  // Two-sided ray/triangle intersection. Use the same full-resolution geometry
  // for clicks, ground following and third-person camera clearance.
  const solid=groups.filter(g=>g.kind===0||g.kind===1);
  function ray(origin,dir,limit){
    const [x,y,z]=origin,[u,v,w]=dir;
    let hit=limit;
    for(const g of solid){
      const dx=g.x-x,dy=g.y-y,dz=g.z-z;
      const t=Math.min(hit,Math.max(0,dx*u+dy*v+dz*w));
      if((dx-t*u)**2+(dy-t*v)**2+(dz-t*w)**2>g.r*g.r)continue;
      for(let i=g.start;i<g.start+g.count;i+=3){
        const a=faces[i]*4,b=faces[i+1]*4,c=faces[i+2]*4;
        const ax=xyz[a],ay=xyz[a+1],az=xyz[a+2];
        const bx=xyz[b]-ax,by=xyz[b+1]-ay,bz=xyz[b+2]-az;
        const cx=xyz[c]-ax,cy=xyz[c+1]-ay,cz=xyz[c+2]-az;
        const px=v*cz-w*cy,py=w*cx-u*cz,pz=u*cy-v*cx;
        const det=bx*px+by*py+bz*pz;
        if(Math.abs(det)<1e-9)continue;
        const rx=x-ax,ry=y-ay,rz=z-az;
        const f=(rx*px+ry*py+rz*pz)/det;
        if(f<0||f>1)continue;
        const qx=ry*bz-rz*by,qy=rz*bx-rx*bz,qz=rx*by-ry*bx;
        const h=(u*qx+v*qy+w*qz)/det;
        if(h<0||f+h>1)continue;
        const d=(cx*qx+cy*qy+cz*qz)/det;
        if(d>.001&&d<hit)hit=d;
      }
    }
    return hit;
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
  upload(gl.ARRAY_BUFFER,colors);upload(gl.ELEMENT_ARRAY_BUFFER,faces);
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
  gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
  gl.useProgram(depth.handle);
  const multi=gl.getExtension('WEBGL_multi_draw');
  const counts=new Int32Array(groups.length),starts=new Int32Array(groups.length);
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
  drawGroups(solid,()=>true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
  const land=program(camera+sun+`
    layout(location=0) in vec3 p; layout(location=1) in vec4 tint;
    uniform float clock;uniform int ride;
    out vec3 X;out vec4 M;out vec3 shade;
    void main(){
      X=p;M=tint;
      if(ride>=9){
        float a=clock*.2856;
        vec2 center=vec2(26,430);
        X.xy=center+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-center);
        if(ride>=10)X.z+=.27*sin(clock*2.3562+float(ride-10)*1.5708);
      }
      shade=lightClip(X).xyz*.5+.5;gl_Position=project(X);
    }`,`
    in vec3 X,shade;in vec4 M;
    uniform vec3 eye,player,goal;uniform float night,clock;
    uniform sampler2D shadows,lights;uniform highp usampler2D tiles;
    out vec4 color;
    #define T clock
    #define beat (.5+.5*sin(vec2(4.,6.)*clock))
    ${window.walkAssets.names.screen}
    void main(){
      vec3 N=normalize(cross(dFdx(X),dFdy(X)));
      float d=length(eye-X);
      float sh=1.;
      if(max(abs(shade.x-.5),abs(shade.y-.5))<.499){
        for(int i=0;i<2;i++)for(int j=0;j<2;j++)
          sh-=.17*step(texture(shadows,shade.xy+(vec2(i,j)-.5)/2048.).r+.0019,shade.z);
      }
      float sunlit=sh*max(0.,dot(N,normalize(vec3(-.46,-.58,1))));
      vec3 lit=vec3(.48,.54,.65)+vec3(1.02,.93,.78)*sunlit;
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
        lit+=vec3(1.4,.42,.13)*exp(-.038*length(X.xy-vec2(0,112)))*(.85+.28*cos(X.x*.5+clock));
      }
      float grain=fract(sin(dot(floor(X*8.),vec3(37.,63.,11.)))*894.21);
      vec3 c=M.rgb*M.rgb*(lit*(.93+.12*grain)+e*mix(.19,1.,night));
      if(M.a>.999)c=sunflower(X.xz)*1.4;
      c*=1.-.65*exp(-4.*dot(X.xy-player.xy,X.xy-player.xy)-3.*abs(X.z-player.z));
      float ring=abs(length(X.xy-goal.xy)-.53-.09*sin(5.*clock));
      c+=vec3(2.,1.4,.35)*(1.-smoothstep(.025,.08,ring))*step(abs(X.z-goal.z),.35);
      vec3 fog=mix(vec3(.94,.86,.8),vec3(.13,.095,.19),night);
      color=vec4(mix(sqrt(c/(1.+.45*c)),fog,1.-exp(-.00155*d)),1.);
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
  for(const [i,name] of ['shadows','lights','tiles','fibre'].entries())gl.uniform1i(land.u[name],i+1);
  const show=program(camera+`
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
    in vec2 st;in vec3 normal;uniform sampler2D skin;uniform float night;uniform vec3 forwardDir;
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
        +rim*mix(vec3(.17),vec3(.48,.24,.11),night),1.);
    }`);
  let model;
  function setModel(m,bitmap){
    if(model){
      gl.deleteVertexArray(model.vao);gl.deleteTexture(model.texture);
      gl.deleteBuffer(model.vbo);gl.deleteBuffer(model.ibo);
    }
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
    model={vao,vbo,ibo,texture,joints:m.joints,size:m.size,scale:1.85/(m.height-m.bottom),bottom:m.bottom};
    gl.bindVertexArray(null);
  }
  // Hierarchical rotations around the exported rest-pose bone heads.
  function character(pos,heading,stride,swing){
    const {joints,scale,bottom,texture,vao,size}=model;
    const matrices=new Float32Array(joints.length*16);
    const angles=[],ys=[],zs=[];
    joints.forEach(([parent,,y,z],i)=>{
      let a=0;
      if(i===3||i===6)a=(i===3?-1:1)*stride*.51;
      if(i===9||i===12)a=(i===9?1:-1)*stride*.72;
      if(i===10||i===13)a=-Math.max(0,(i===10?-1:1)*swing)*.67;
      const pc=Math.cos(angles[parent]||0),ps=Math.sin(angles[parent]||0);
      angles[i]=(angles[parent]||0)+a;
      const c=Math.cos(angles[i]),s=Math.sin(angles[i]);
      ys[i]=(ys[parent]||0)+(pc-c)*y-(ps-s)*z;
      zs[i]=(zs[parent]||0)+(ps-s)*y+(pc-c)*z;
      matrices.set([1,0,0,0,0,c,s,0,0,-s,c,0,0,ys[i],zs[i],1],16*i);
    });
    gl.uniformMatrix4fv(actor.u['bones[0]'],false,matrices);
    gl.uniform1f(actor.u.heading,heading);gl.uniform1f(actor.u.scale,scale);
    gl.uniform3f(actor.u.position,pos[0],pos[1],pos[2]-bottom*scale+.022+.055*Math.abs(stride));
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,0);
  }
  function portrait(canvas,icon){
    const n=Math.min(canvas.width,canvas.height,192);
    gl.viewport(0,0,n,n);gl.clearColor(.98,.78,.46,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(actor.handle);
    gl.uniform3f(actor.u.eye,0,-1.46,1.25);gl.uniform3f(actor.u.forwardDir,0,1,0);
    gl.uniform3f(actor.u.rightDir,1,0,0);gl.uniform3f(actor.u.upDir,0,0,1);
    gl.uniform2f(actor.u.lens,1.8,1.8);gl.uniform1f(actor.u.night,0);
    character([0,0,0],Math.PI,0,0);
    icon.getContext('2d').drawImage(canvas,0,canvas.height-n,n,n,0,0,icon.width,icon.height);
    gl.bindVertexArray(null);
  }
  const rides=groups.filter(g=>g.kind>=9);
  const terrain=groups.filter(g=>g.kind<9);
  function draw({use,cam,forward,right,up,lens,height,night,time}){
    const {pos,heading,phase,speed,first,goal}=world;
    use(land);gl.bindVertexArray(mesh);
    gl.uniform3fv(land.u.player,pos);gl.uniform3fv(land.u.goal,goal||[0,0,-500]);
    gl.uniform1i(land.u.ride,0);
    const kx=Math.hypot(1,lens[0]),ky=Math.hypot(1,lens[1]);
    drawGroups(terrain,g=>{
      const x=g.x-cam.pos[0],y=g.y-cam.pos[1],z=g.z-cam.pos[2];
      const d=x*forward[0]+y*forward[1]+z*forward[2];
      if(d< -g.r||Math.abs(x*right[0]+y*right[1])*lens[0]>d+kx*g.r||
         Math.abs(x*up[0]+y*up[1]+z*up[2])*lens[1]>d+ky*g.r)return false;
      if(g.kind===1)return d<340+g.r;
      const far=x*x+y*y+z*z>10000;
      return (g.kind===-1)===far && d<425+g.r && g.r>.002*d;
    });
    if(Math.hypot(cam.pos[0]-26,cam.pos[1]-430)<180)for(const g of rides){
      gl.uniform1i(land.u.ride,g.kind);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.start*4);
    }
    if(!first&&model&&cam.distance>1){
      use(actor);character(pos,heading,Math.sin(phase)*speed,Math.cos(phase)*speed);
    }
    if(night){
      use(show);gl.bindVertexArray(drones);gl.bindBuffer(gl.ARRAY_BUFFER,flightBuffer);
      const index=Math.floor(time/8);
      for(let i=0;i<2;i++){
        const at=((index+i)%frames)*points*12;
        attribute(i*2,3,gl.HALF_FLOAT,12,at);
        attribute(i*2+1,3,gl.HALF_FLOAT,12,at+6);
      }
      const t=Math.min(1,Math.max(0,(time%8-5)/3));
      gl.uniform1f(show.u.phase,t*t*(3-2*t));gl.uniform1f(show.u.pixels,height*.69);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
      gl.drawArrays(gl.POINTS,0,points);gl.depthMask(true);gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  const world={draw,ray,portrait,setModel,phase:0,speed:0,first:false,goal:null};
  return world;
};
