/* The park uses Blender's Z-up coordinates throughout, in metres. */
window.createParkRenderer = async function (canvas, park, formations = []) {
  const coastal = park.source.startsWith('paradise_1_0_');
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'high-performance'});
  if (!gl) throw Error('WebGL2 unavailable');
  const concertColors = `
    uniform highp int season;
    const int SPRING=0, SUMMER=1, AUTUMN=2, WINTER=3;
    uniform vec3 primaryLight, accentLight, beamA, beamB;
    uniform bool hasConcertLook;
    uniform float arrangement;
    uniform bool prism, haikouNight;
    vec3 marsLight(float phase){
      const vec3 ember=vec3(1.,.19,.065), gold=vec3(1.,.82,.43);
      return mix(ember,gold,.5+.5*cos(phase));
    }
  `;
  function program(vertex, fragment) {
    const shaders = [vertex, fragment].map((body, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + concertColors + body);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    });
    const handle = gl.createProgram();
    shaders.forEach(s => gl.attachShader(handle, s));
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
    const uniforms = {};
    for (let i=0; i<gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(handle,i).name;
      uniforms[name] = gl.getUniformLocation(handle,name);
    }
    return {handle, u:uniforms};
  }
  const camera = `
    uniform vec3 eye, rightDir, upDir, forwardDir;
    uniform vec2 lens;
    vec4 project(vec3 p) {
      vec3 d=p-eye; float w=dot(d,forwardDir);
      return vec4(dot(d,rightDir)*lens.x,dot(d,upDir)*lens.y,w*1.00018-.24,w);
    }`;
  const shadowPosition = `
    vec3 sunClip(vec3 p) {return vec3((p.xy+p.z*vec2(.58,.46)-vec2(0.,65.))/240., .97-p.z*.016);}`;
  const environment = `
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    vec3 dawnLight(vec3 d, vec3 origin){
      float h=max(d.z,0.);
      vec2 cloud=d.xy/max(.065,h)*1.6;
      float wisps=noise(cloud)*.56+noise(cloud*2.1)*.29+noise(cloud*5.)*.15;
        vec3 solarDir=normalize(vec3(-.76,-.64,.105));
        float sunDistance=length(d-solarDir);
        vec3 dawn=mix(vec3(1.,.68,.42),vec3(.47,.47,.68),smoothstep(-.03,.45,h));
        dawn=mix(dawn,vec3(.99,.74,.62),smoothstep(.48,.75,wisps)*smoothstep(.01,.18,h)*.8);
        dawn+=vec3(.5,.28,.065)*exp(-sunDistance*8.);
        dawn=mix(dawn,vec3(1.,.97,.81),1.-smoothstep(.015,.019,sunDistance));
        if(d.z<0.){
          vec2 sea=origin.xy-d.xy*(origin.z+.12)/d.z;
          float glitter=.65+.35*sin(sea.y*1.1+sin(sea.x*.23));
          float path=exp(-15.*abs(dot(d.xy,vec2(.644,-.765))));
          dawn=mix(vec3(.73,.49,.43)+vec3(.46,.38,.18)*path*glitter,dawn,exp(d.z*48.));
        }
      return dawn;
    }`;
  const sky = program(`
    out vec2 uv;
    void main(){uv=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,1.,1.);}`,
    camera + `
    in vec2 uv; uniform float night,sunrise; uniform bool festival; out vec4 color;
    ${environment}
    void main(){
      vec3 d=normalize(forwardDir+rightDir*uv.x/lens.x+upDir*uv.y/lens.y);
      float h=max(d.z,0.);
      vec3 day=mix(vec3(.96,.83,.73),vec3(.37,.66,.84),smoothstep(-.07,.58,h));
      vec2 cloud=d.xy/max(.065,h)*1.6;
      float wisps=noise(cloud)*.56+noise(cloud*2.1)*.29+noise(cloud*5.)*.15;
      day=mix(day,vec3(1.,.96,.91),smoothstep(.48,.77,wisps)*smoothstep(.008,.16,h)*.65);
      float sun=max(0.,dot(d,normalize(vec3(-.6,-.48,1.))));
      day+=vec3(.24,.17,.06)*pow(sun,16.)+vec3(.5)*smoothstep(.9996,.9999,sun);
      vec3 dark=mix(${coastal ? 'vec3(.16,.11,.21),vec3(.018,.028,.086)' : 'vec3(.205,.080,.047),vec3(.023,.011,.016)'},smoothstep(-.03,.5,h));
      if(${!coastal})dark+=vec3(.095,.032,.009)*pow(max(0.,dot(d,normalize(vec3(.24,.96,.06)))),10.);
      if(festival){
        dark=mix(vec3(.145,.118,.246),vec3(.022,.026,.086),smoothstep(-.03,.65,h));
        dark+=vec3(.092,.036,.025)*exp(-h*4.)*wisps;
        if(season==WINTER){
          float overcast=(wisps-.45)*smoothstep(.02,.25,h);
          day=mix(vec3(.86,.9,.95),vec3(.63,.72,.82),smoothstep(-.1,.68,h))+.14*overcast;
          dark=mix(vec3(.22,.31,.44),vec3(.043,.077,.15),smoothstep(-.04,.63,h))+.055*overcast;
        }else if(season==SPRING){
          day=mix(vec3(1.,.87,.85),vec3(.48,.76,.89),smoothstep(-.02,.55,h));
          day+=vec3(.23,.19,.18)*smoothstep(.39,.78,wisps)*smoothstep(.02,.25,h)+.32*pow(sun,24.);
          dark+=vec3(.16,.048,.076)*exp(-h*5.);
        }else if(season==SUMMER){
          float clouds=smoothstep(.48,.68,wisps)*smoothstep(.015,.13,h);
          day=mix(vec3(.73,.91,.99),vec3(.085,.47,.87),smoothstep(-.02,.52,h));
          day=mix(day,vec3(1.,1.,.99),clouds)+.36*pow(sun,26.);
          dark=mix(vec3(.066,.22,.29),vec3(.009,.028,.094),smoothstep(-.03,.48,h))+.04*clouds;
        }
      }
      vec2 star=vec2(atan(d.y,d.x),asin(d.z))*340.;
      if(!festival||season!=WINTER)
        dark+=smoothstep(.987,1.,hash(floor(star)))*(1.-smoothstep(.05,.4,length(fract(star)-.5)))*smoothstep(.02,.18,h)*.85;
      if(haikouNight)dark=mix(vec3(.105,.15,.235),vec3(.049,.075,.14),smoothstep(0.,.8,h));
      if(sunrise>.5){
        day=dawnLight(d,eye);
      }
      color=vec4(mix(day,dark,night),1.);
    }`);
  const surface = program(camera+shadowPosition+`
    layout(location=0) in vec3 position; layout(location=1) in vec4 tint;
    out vec3 world,shadowCoord; out vec4 material;
    void main(){world=position/64.;material=tint;shadowCoord=sunClip(world)*.5+.5;gl_Position=project(world);}`,
    `in vec3 world,shadowCoord; in vec4 material; uniform vec3 eye; uniform float night,clock,sunrise;
    uniform sampler2D shadows; out vec4 color;
    ${environment}
    // Sample in sphere-local coordinates so the markings stay fixed during a walk.
    float rockNoise(vec3 p){
      float k=floor(p.z), t=fract(p.z);
      t=t*t*(3.-2.*t);
      return mix(noise(p.xy+k*vec2(17.,29.)),noise(p.xy+(k+1.)*vec2(17.,29.)),t);
    }
    vec3 marsRock(vec3 normal){
      vec3 p=normal*3.7;
      p+=1.3*vec3(rockNoise(p+3.),rockNoise(p-7.),rockNoise(p+19.));
      float crust=0., amplitude=.51;
      for(int i=0;i<5;i++){
        crust+=amplitude*rockNoise(p);
        p=p.yzx*2.07+vec3(4.,9.,2.);
        amplitude*=.5;
      }
      float grain=rockNoise(normal*155.);
      vec3 basalt=mix(vec3(.055,.027,.032),vec3(.24,.073,.033),smoothstep(.22,.49,crust));
      vec3 ochre=mix(vec3(.60,.17,.036),vec3(.98,.48,.12),smoothstep(.43,.72,crust));
      return mix(basalt,ochre,smoothstep(.44,.61,crust))*(.87+.21*grain);
    }
    vec3 showColor(float phase){return mix(vec3(.40,.80,1.),mix(vec3(.91,.46,.79),vec3(1.,.76,.39),.5+.5*sin(phase*.69)),.5+.5*cos(phase));}
    vec3 wingArt(vec2 p, bool rightWing){
      // Use one set of coordinates across each bank of four LED faces.
      vec2 uv=(p-vec2(rightWing ? 29.5 : -29.5,22.))/vec2(23.8,13.8);
      float grain=noise(p*.9), wash=noise(p*.19);
      vec2 q=uv-vec2(0.,.11+(rightWing ? uv.x*.14 : -uv.x*.10));
      float angle=atan(q.y,q.x+1e-5);
      float petal=1.-smoothstep(.06,.14,abs(length(q)-.64-.20*cos(angle*11.+wash)));
      vec3 paper=mix(vec3(1.,.56,.39),vec3(1.,.85,.61),wash);
      vec3 flowers=rightWing ? vec3(.90,.22,.16) : vec3(.99,.55,.074);
      vec3 art=mix(paper,flowers,.80*petal);
      float lid=abs(q.y)-.34*max(0.,1.-pow(abs(q.x)/.94,1.65));
      float eyeMask=(1.-smoothstep(-.012,.018,lid))*(1.-smoothstep(.92,.96,abs(q.x)));
      vec2 iris=q*vec2(1.6,1.)+vec2(rightWing ? -.05 : .05,0.);
      float r=length(iris);
      vec3 pigment=mix(vec3(.35,.047,.035),vec3(.94,.31,.06),.38+.42*sin(atan(iris.y,iris.x+1e-5)*35.+wash*12.));
      pigment=mix(vec3(.09,.015,.018),pigment,smoothstep(.095,.125,r));
      pigment=mix(pigment,vec3(1.,.94,.68),1.-smoothstep(.03,.067,length(iris-vec2(.065,.087))));
      vec3 sclera=mix(pigment,vec3(1.,.82,.53),smoothstep(.27,.30,r));
      art=mix(art,sclera,eyeMask);
      float ink=(1.-smoothstep(.011,.039,abs(lid)+grain*.013))*(1.-smoothstep(.91,.97,abs(q.x)));
      float brow=(1.-smoothstep(.018,.062,abs(q.y-.57+.30*q.x*q.x)))*(1.-smoothstep(.77,.95,abs(q.x)));
      if(rightWing) art=mix(art,vec3(1.,.64,.18),.67*petal*smoothstep(.44,.75,wash)*smoothstep(.12,.38,abs(q.y)));
      return mix(art,vec3(.21,.038,.044),max(ink,brow))*(.82+.18*grain);
    }
    void main(){
      float shade=0.;
      if(all(greaterThan(shadowCoord.xy,vec2(0.))) && all(lessThan(shadowCoord.xy,vec2(1.)))){
        for(int x=0;x<2;x++)for(int y=0;y<2;y++){
          float depth=texture(shadows,shadowCoord.xy+(vec2(x,y)-.5)/2048.).r;
          shade+=step(depth+.0019,shadowCoord.z)*.25;
        }
      }
      bool facade=abs(material.a-2./3.)<.01;
      bool globe=abs(material.a-1./3.)<.01;
      float led=step(.62,material.a);
      vec3 albedo=material.rgb;
      float lawn=step(world.z,.38)*smoothstep(.01,.07,albedo.g-albedo.r);
      albedo*=1.+lawn*(.045*sin(world.y*1.13)+.018*sin(world.x*34.+world.y*31.));
      vec3 day=albedo*mix(vec3(1.04,1.01,.96),vec3(.65,.69,.79),shade);
      vec3 dark=albedo*${coastal ? 'vec3(.27,.28,.44)' : 'vec3(.39,.23,.19)'};
      vec3 light=${coastal ? 'showColor' : 'marsLight'}(clock*.48+world.x*.055+sin(world.z*.21+clock*.38));
      float stage=exp(-length((world.xy-vec2(0.,117.))/vec2(88.,78.)));
      dark+=albedo*light*stage*(.35+.28*sin(world.x*.14+clock*.8));
      float rimDistance=abs(length(world.xy-vec2(0.,43.))-13.4);
      dark+=${coastal ? 'vec3(.08,.32,.40)' : 'vec3(.46,.19,.038)'}*exp(-rimDistance*.48)*exp(-abs(world.z-2.)*.35);
      float wave=sin(world.x*.095+world.z*.21+sin(world.z*.17-clock*.55)*2.+clock*.72);
      vec3 panel=mix(light*.43,light+.19,smoothstep(-.7,.8,wave));
      panel+=vec3(.34,.21,.13)*pow(max(0.,cos(world.z*.42-wave*4.+clock*.35)),8.);
      if(hasConcertLook)panel=mix(primaryLight*.58,accentLight,.5+.5*wave);
      dark=mix(dark,panel,led);
      day=mix(day,albedo*.54,led);
      if(abs(material.a-128./255.)<.005)dark=wingArt(world.xz,world.x>0.);
      if (${coastal ? 'true' : 'false'}) {
        float flame=.5+.5*sin(world.z*.48+3.*sin(world.x*.3-clock*.7)+clock);
        vec3 fire=mix(vec3(.96,.088,.016),vec3(1.,.87,.25),flame*flame);
        if(hasConcertLook)fire=mix(primaryLight*.76,accentLight,flame*flame);
        if(haikouNight){
          // A single moving cloud field spans the stepped facade and the side screens.
          vec2 uv=world.xz*.115+vec2(clock*.10,-clock*.045);
          vec2 swirl=vec2(noise(uv*.68),noise(uv*.68+9.));
          float cloud=noise(uv+3.6*swirl)*.76+.24*noise(uv*2.+swirl);
          fire=mix(vec3(.22,.19,.56),primaryLight,smoothstep(.16,.47,cloud));
          fire=mix(fire,accentLight,smoothstep(.40,.72,cloud));
          fire+=vec3(.14,.095,.04)*smoothstep(.64,.80,cloud);
        }
        dark=mix(albedo*vec3(.45,.34,.43)+(hasConcertLook ? primaryLight*.19 : vec3(.32,.105,.03))*exp(-length(world.xy)/70.),fire,led);
        day=mix(day,vec3(.64,.25,.09)+vec3(.24,.19,.06)*flame,led);
        if(sunrise>.5){
          day=albedo*mix(vec3(1.55,1.03,.58),vec3(.73,.64,.79),shade)+vec3(.12,.055,.026);
          day=mix(day,vec3(1.,.76,.34)*(.83+.17*flame),led);
          if(facade){
            vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
            vec3 ray=reflect(normalize(world-eye),normal);
            vec3 reflection=dawnLight(ray,world);
            // Below the horizon the polished faces pick up the darker stage floor.
            reflection=mix(reflection,vec3(.29,.21,.20),smoothstep(.0,.20,-ray.z)*.83);
            vec3 view=normalize(eye-world);
            normal=faceforward(normal,-view,normal);
            float bevel=abs(dot(normal,normalize(vec3(-.70,.60,.38))));
            float brush=sin(world.z*125.)*(1.-smoothstep(.004,.025,fwidth(world.z)));
            float skyBand=smoothstep(-.16,.17,ray.z);
            float gloss=pow(max(dot(ray,normalize(vec3(-.76,-.64,.105))),0.),55.);
            vec3 silver=vec3(.69,.72,.76)*(.57+.38*bevel+.16*skyBand+.014*brush);
            day=silver*(1.-.20*shade)+.14*reflection+gloss*vec3(.85,.69,.45);
          }
          if(world.x < -122.5 && world.z < 0.){
            vec3 ray=normalize(world-eye);
            float streak=exp(-19.*abs(dot(ray.xy,vec2(.644,-.765))));
            day=vec3(.75,.5,.43)+vec3(.48,.39,.19)*streak*(.7+.3*sin(world.y*1.1+sin(world.x*.23)));
          }
        }
      }
      if(hasConcertLook){
        // Unpowered panels receive daylight. Their faces have no animated or emissive color.
        vec3 face=normalize(cross(dFdx(world),dFdy(world)));
        float daylight=.54+.46*abs(dot(face,normalize(vec3(-.45,.36,.81))));
        day=mix(day,vec3(.19,.20,.22)*daylight*(1.-.23*shade),led);
        float distanceToStage=length(world.xy-vec2(0.,${coastal ? '0.' : '117.'}));
        dark+=albedo*primaryLight*.63*exp(-distanceToStage/83.);
      }
      if(haikouNight){
        vec2 pool=(world.xy-vec2(0.,23.))/vec2(57.,42.);
        vec3 wash=mix(beamA,accentLight,smoothstep(-20.,20.,-world.x));
        dark+=(.16+.4*albedo)*wash*exp(-dot(pool,pool))*(1.-led);
      }
      if(globe){
        vec3 n=normalize(world-vec3(0.,55.,18.));
        vec3 rock=marsRock(n);
        vec3 sun=normalize(sunrise>.5 ? vec3(-.76,-.64,.105) : vec3(-.48,-.4,.83));
        day=rock*(.40+.84*max(dot(n,sun),0.))*(1.-.27*shade);
        dark=rock*vec3(.98,.77,.68)*(.35+.91*max(dot(n,normalize(vec3(-.35,-.85,.45))),0.));
      }
      if(globe && hasConcertLook)dark+=rockNoise(normalize(world-vec3(0.,55.,18.))*4.)*primaryLight*.29;
      if(globe && haikouNight){
        vec3 n=normalize(world-vec3(0.,55.,18.));
        dark=mix(vec3(.72,.35,.24),vec3(1.,.73,.49),rockNoise(n*6.))
          *(.48+.57*max(dot(n,normalize(vec3(-.4,.72,.7))),0.));
      }
      vec3 haze=mix(vec3(.91,.81,.74),${coastal ? 'vec3(.135,.10,.175)' : 'vec3(.176,.073,.044)'},night);
      float fog=1.-exp(-.0015*length(world-eye));
      if(sunrise>.5){haze=vec3(1.,.72,.46);fog=1.-exp(-.0035*length(world-eye));}
      color=vec4(mix(mix(day,dark,night),haze,fog),1.);
    }`);
  const depth = program(shadowPosition+`layout(location=0) in vec3 position;void main(){gl_Position=vec4(sunClip(position/64.),1.);}`, 'void main(){}');
  const mesh = gl.createVertexArray();
  function upload(target, data) {
    const b=gl.createBuffer(); gl.bindBuffer(target,b); gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  // The coastal scene uses a separate mesh. The 2.0 archive shares the walk world.
  let packed, corners, dayBatches, nightBatches, shadow;
  async function loadVenue(park) {
    const zipped = Uint8Array.fromBase64 ? Uint8Array.fromBase64(park.data) : Uint8Array.from(atob(park.data), c => c.charCodeAt(0));
    const buffer = await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const [vertices, indices] = new Uint32Array(buffer, 0, 2);
    const indexStart = 12 + vertices * 10;
    packed = new Int16Array(buffer, 12, vertices * 5);
    corners = indexStart % 4 === 0 ? new Uint32Array(buffer,indexStart,indices)
      : new Uint32Array(buffer.slice(indexStart,indexStart+indices*4));

    gl.bindVertexArray(mesh);
    upload(gl.ARRAY_BUFFER,new Uint8Array(buffer,12,vertices*10));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.SHORT,false,10,0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,10,6);
    upload(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(buffer,indexStart,indices*4));
    dayBatches=park.batches.filter(batch=>batch[6]!==2);
    nightBatches=park.batches.filter(batch=>batch[6]!==1);
    shadow = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    const target=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.viewport(0,0,2048,2048); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.handle);
    for(const [start,count] of dayBatches)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,start*4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindVertexArray(null);
  }
  if(park.data)await loadVenue(park);

  const drones = formations.length && program(camera+`
    layout(location=0) in vec2 point;
    layout(location=1) in vec3 rgb;
    uniform float span, rise, pixels, intensity, clock;
    out vec3 tint; out float brightness;
    void main(){
      vec3 position=vec3((point.x-.5)*span,205.,58.+(1.-point.y)*rise);
      gl_Position=project(position);
      gl_PointSize=clamp(.95*pixels/max(gl_Position.w,.2),2.7,12.);
      tint=rgb;
      brightness=intensity*(.93+.07*sin(clock*1.6+float(gl_VertexID)*2.39996));
    }`, `in vec3 tint;in float brightness;out vec4 color;
    void main(){
      float r=2.*length(gl_PointCoord-.5);
      float core=1.-smoothstep(.16,.59,r);
      float halo=exp(-r*r*5.)*(1.-smoothstep(.75,1.,r));
      if(r>=1.)discard;
      color=vec4(mix(tint,vec3(1.),core*.18),brightness*(.98*core+.34*halo));
    }`);
  const droneFrames=formations.map(([,aspect,data])=>{
    const samples=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);upload(gl.ARRAY_BUFFER,samples);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.UNSIGNED_BYTE,true,5,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.UNSIGNED_BYTE,true,5,2);
    const span=Math.min(157,86/aspect);
    return {vao,count:samples.length/5,span,rise:span*aspect};
  });
  gl.bindVertexArray(null);

  function drawDrones(time, animated, height, use){
    const fadeIn=1.6, hold=4.5, fadeOut=1.6, darkPause=.35;
    const duration=fadeIn+hold+fadeOut+darkPause;
    const phase=time%duration;
    const index=animated ? Math.floor(time/duration)%droneFrames.length : 0;
    const {vao,count,span,rise}=droneFrames[index];
    const t=animated ? Math.max(0,Math.min(1,phase/fadeIn,(fadeIn+hold+fadeOut-phase)/fadeOut)) : 1;
    if(!t)return;
    use(drones);
    gl.uniform1f(drones.u.span,span);gl.uniform1f(drones.u.rise,rise);
    gl.uniform1f(drones.u.pixels,height*.69);
    gl.uniform1f(drones.u.intensity,t*t*(3-2*t));
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS,0,count);gl.bindVertexArray(null);
  }

  // Live show cues are anchored to the eight actual nozzle mouths and six lighting towers.
  const particles=program(camera+`
    layout(location=0) in vec3 origin;
    layout(location=1) in vec3 seed;
    uniform float clock,night,pixels; out vec4 tint; flat out int kind;
    vec3 palette(float x){return .56+.44*cos(x+vec3(0.,2.,4.));}
    void main(){
      kind=int(seed.z); float a=seed.x*6.28318,b=seed.y; vec3 p=origin; float diameter;
      if(kind==0){
        float age=fract(b+clock*.65),amp=.7+.3*sin(clock*.85+origin.x*.03);
        p+=vec3(cos(a)*age*.9,-age*(8.+amp*7.),(1.-age)*age*55.*amp+age*sin(a)*.8);
        tint=vec4(mix(vec3(.69,.89,.95),vec3(1.,.76,.43),night),.58*(1.-age*.7));diameter=.14+age*.15;
      }else if(kind==1){
        float age=mod(clock+b*1.35,11.)/5.8;
        p+=vec3(cos(a)*(age*17.)+sin(age*15.+a)*.8,-age*11.+sin(a)*age*9.,age*(1.-age)*60.+sin(a)*age*2.);
        tint=vec4(mix(palette(a),marsLight(a),night),step(age,1.)*.95);diameter=.21;
      }else{
        float cycle=floor((clock+origin.x*.12)/5.6),age=mod(clock+origin.x*.12,5.6)/3.2;
        float tail=float(gl_VertexID%5)/4.;age-=tail*.074;
        float z=2.*b-1.,rad=sqrt(max(0.,1.-z*z));
        p+=vec3(sin(cycle*2.)*8.,0.,cos(cycle)*5.)+vec3(rad*cos(a),rad*sin(a),z)*age*(41.-age*14.)-vec3(0.,0.,age*age*13.);
        tint=vec4(mix(marsLight(cycle+origin.x*.07),vec3(1.,.88,.65),.32),night*step(0.,age)*(1.-tail*.72)*(1.-smoothstep(.57,1.,age)));diameter=.68-tail*.26;
      }
      if(hasConcertLook && kind!=0)tint.rgb=mix(primaryLight,accentLight,.5+.5*cos(a+clock*.32));
      gl_Position=project(p);gl_PointSize=clamp(diameter*pixels/max(gl_Position.w,.2),1.,15.);
    }`,`in vec4 tint; flat in int kind;out vec4 color;void main(){
      vec2 p=gl_PointCoord-.5;float shape=kind==1?1.-smoothstep(.06,.18,abs(p.x+p.y*.5)):1.-smoothstep(.08,.5,length(p));
      if(shape*tint.a<.015)discard;color=vec4(tint.rgb,tint.a*shape);}`);
  let rng=713; const random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  const seeds=[];
  function emit(origins,kind,count){
    for(const origin of origins)for(let i=0;i<count;i++){
      const a=random(), b=random();
      for(let k=0;k<(kind===2?5:1);k++)seeds.push(...origin,a,b,kind);
    }
  }
  emit(park.nozzles,0,190);
  const waterCount=seeds.length/6;
  emit([[-36,106,6],[36,106,6]],1,430);
  const burstStart=seeds.length/6;
  emit([[-36,161,55],[6,167,70],[46,158,56]],2,410);
  const effects=gl.createVertexArray();gl.bindVertexArray(effects);upload(gl.ARRAY_BUFFER,new Float32Array(seeds));
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
  gl.bindVertexArray(null);
  // The satellite stage has a circular header with 192 downward nozzles.
  const curtain=program(camera+`
    out vec2 sheet;
    void main(){
      int corner=gl_VertexID%6;
      float u=float(gl_VertexID/6+((corner==1||corner==4||corner==5)?1:0))/192.;
      float fall=(corner==2||corner==3||corner==5)?1.:0.;
      float angle=u*6.2831853;
      sheet=vec2(u,fall);
      gl_Position=project(vec3(vec2(0.,43.)+13.4*vec2(cos(angle),sin(angle)),mix(25.47,5.3,fall)));
    }`,`in vec2 sheet;uniform float clock,showAge;out vec4 color;
    void main(){
      float age=pow(max(sheet.y,.0001),1./1.65);
      float birth=clock-4.*age;
      float angle=sheet.x*6.2831853;
      float wave=.24+.76*smoothstep(-.5,.35,sin(3.*angle-2.1*birth));
      float stream=sheet.x*192.;
      float threads=.5+.5*cos(6.2831853*stream);
      threads=mix(threads,.5,smoothstep(.15,.8,fwidth(stream)));
      float drops=.65+.35*sin(birth*16.+2.*sin(angle*12.));
      float intensity=(.13+.54*threads)*wave*drops*(1.-smoothstep(.93,1.,sheet.y));
      if(showAge>=0.){
        float source=showAge-1.85*age;
        intensity*=smoothstep(0.,.26,source)*(1.-smoothstep(6.5,7.,source));
      }
      vec3 tint=mix(vec3(.96,.23,.085),vec3(1.,.83,.47),.5+.5*sin(angle*2.+clock*.55));
      color=vec4(hasConcertLook ? mix(beamA,beamB,.5+.5*sin(angle*2.+clock*.55)) : tint,intensity);
    }`);
  // Geometry is generated from stable per-particle seeds for the duration of each cue.
  const cueInputs = camera+`
    uniform float elapsed, variation, pixels;
    out vec4 tint;
    float random(float n){return fract(sin(n*12.9898+variation)*43758.5453);}
  `;
  const foil = coastal && program(cueInputs+`
    void main(){
      float id=float(gl_InstanceID), jet=mod(id,10.);
      float a=random(id+1.)*6.2832, speed=random(id+21.);
      float age=elapsed-random(id+42.)*.85-mod(jet,3.)*.22;
      if(hasConcertLook){
        if(arrangement==1.)age=elapsed-abs(jet-4.5)*.21-random(id+42.)*.65;
        if(arrangement==2.)age=elapsed-jet*.15-random(id+42.)*.72;
      }
      float t=max(age,0.), flight=1.-exp(-.58*t);
      vec3 p=vec3(-36.+8.*jet,8.6,3.1);
      p.xy+=vec2(cos(a)*18.+(jet-4.5)*1.2,7.+sin(a)*20.)*flight;
      p.z+=(27.+20.*speed)*flight-4.7*t;
      p.xy+=vec2(1.3*t+sin(a+2.*t),cos(2.4*t+a))*flight;
      int corner=gl_VertexID%6;
      float along=float(gl_VertexID/6)+float(corner==1||corner==4||corner==5);
      along=along/5.-.5;
      float side=(corner==2||corner==3||corner==5)?1.:-1.;
      float twist=t*(2.+speed*2.)+a+along*5.;
      vec3 axis=normalize(vec3(cos(twist*.7),sin(twist*.7),.8));
      p+=along*(1.95+1.25*speed)*axis + rightDir*(side*.18*cos(twist)) + upDir*.18*sin(twist);
      float shine=.5+.5*cos(twist);
      tint=vec4(mix(vec3(.64,.29,.025),vec3(1.,.94,.55),shine),step(0.,age)*smoothstep(.15,2.,p.z));
      if(hasConcertLook){
        vec3 foilColor=mix(primaryLight,accentLight,step(.45,random(id+8.)));
        if(haikouNight){
          int band=gl_InstanceID%4;
          foilColor=band==0 ? beamA : band==1 ? accentLight : band==2 ? beamB : vec3(1.,.79,.37);
        }
        tint.rgb=mix(foilColor*.6,mix(foilColor,vec3(1.),.55),shine);
      }
      gl_Position=project(p);
    }`,`in vec4 tint;out vec4 color;void main(){color=tint;}`);
  const fireworks = coastal && program(cueInputs+`
    void main(){
      int shell=gl_InstanceID/240;
      float k=float(shell), star=float(gl_InstanceID%240), trail=float(gl_VertexID)/7.;
      float delay=k*.24+random(k+41.)*.35;
      if(hasConcertLook && arrangement==1.)delay=abs(k-(haikouNight ? 2. : 5.))*.31;
      if(hasConcertLook && arrangement==0.)delay=mod(k,3.)*.57;
      float t=elapsed-delay-trail*(haikouNight ? .60 : .28);
      vec3 launch=vec3(-74.+k*14.8,-47.-18.*random(k+9.),1.);
      vec3 apex=launch+vec3(8.*sin(k+variation),-4.,37.+26.*random(k+57.));
      if(haikouNight){
        launch.x=-70.+35.*k;
        apex.x=launch.x;
        apex.z=44.+16.*random(k+57.);
      }
      float ascent=clamp(t/1.05,0.,1.);
      vec3 p=mix(launch,apex,ascent*(1.6-.6*ascent));
      float age=max(t-1.05,0.);
      float id=float(gl_InstanceID), az=random(id+5.)*6.2832;
      float z=random(id+18.)*2.-1., radial=sqrt(max(0.,1.-z*z));
      vec3 direction=vec3(radial*cos(az),radial*sin(az),z);
      float radius=(star<65.?12.:24.)*(.82+.36*random(k+63.));
      p+=direction*radius*(1.-exp(-1.30*age))-vec3(0.,0.,1.55*age*age);
      vec3 gold=vec3(1.,.72,.24), pink=vec3(1.,.31,.43), ice=vec3(.57,.82,1.);
      vec3 hue=mod(k,3.)<1.?gold:(mod(k,3.)<2.?pink:ice);
      if(hasConcertLook)hue=mix(primaryLight,accentLight,mod(k,2.));
      if(haikouNight)hue=mix(vec3(1.,.79,.46),vec3(1.,.62,.76),step(.62,random(k+7.)));
      hue=mix(hue,vec3(1.,.94,.77),star<65.?.7:.14);
      float alpha=step(0.,t)*(1.-smoothstep(1.35,3.6,age))*(1.-trail*.87);
      if(t<1.05){alpha*=float(star<1.);hue=gold;}
      tint=vec4(hue,alpha);
      gl_Position=project(p);
      gl_PointSize=clamp((.87-.40*trail)*pixels/max(.1,gl_Position.w),1.8,15.);
    }`,`in vec4 tint;out vec4 color;void main(){
      float glow=haikouNight ? 1. : 1.-smoothstep(.08,.5,length(gl_PointCoord-.5));
      color=vec4(tint.rgb,tint.a*glow);
    }`);

  let currentCue, currentLook, cueStart=0, cueSeed=0;
  function drawCue(kind,time,height,use,look){
    if(kind!==currentCue || look!==currentLook){
      currentLook=look;
      currentCue=kind;
      cueStart=kind==='haikou' ? time-2.6 : time+1.+Math.random()*2.;
      cueSeed=Math.random()*80.;
    }
    if(!kind || time<cueStart)return;
    const age=time-cueStart;
    if(age>(kind==='fireworks'?7.8:11.)){
      cueStart=time+3.+Math.random()*8.;
      cueSeed=Math.random()*80.;
      return;
    }
    if(kind==='haikou'){
      drawBurst(fireworks, false, age, height, use, true);
      drawBurst(foil, true, age, height, use, true);
    }else{
      const ribbons=kind==='foil';
      drawBurst(ribbons?foil:fireworks, ribbons, age, height, use, false);
    }
  }
  function drawBurst(effect,ribbons,age,height,use,haikou){
    use(effect);
    gl.uniform1f(effect.u.elapsed,age);
    gl.uniform1f(effect.u.variation,cueSeed);
    gl.uniform1f(effect.u.pixels??null,height*.69);
    gl.blendFunc(gl.SRC_ALPHA,ribbons?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
    if(ribbons)gl.drawArraysInstanced(gl.TRIANGLES,0,30,haikou ? 390 : 1250);
    else gl.drawArraysInstanced(haikou ? gl.LINE_STRIP : gl.POINTS,0,8,(haikou ? 5 : 11)*240);
  }

  const beam=program(camera+`
    layout(location=0) in vec3 source; layout(location=1) in float azimuth;
    layout(location=2) in float rig;
    uniform float clock,night,sunrise,pixels;
    uniform bool lenses;
    out float fade; flat out vec3 tint;
    void main(){
      int corner=gl_VertexID%3;float a=6.28318*float(gl_VertexID/3+(corner==2?1:0))/20.;
      float phase=source.y*.041;
      float pan=azimuth+.35*sin(clock*.48+phase);
      float tilt=.72+.34*sin(clock*.39+phase+azimuth);
      vec3 axis=normalize(vec3(vec2(cos(pan),sin(pan))*tilt,1.));
      tint=marsLight(clock*.43+phase+azimuth);
      tint=mix(tint,vec3(1.,.75,.36),.42*max(0.,sin(phase+clock*.36)));
      float reach=59., spread=2.6;
      if(${coastal ? 'true' : 'false'}){
        bool laser=source.z<7.;
        float sway=.19*sin(clock*.48+source.x*.08);
        float fan=laser ? cos(azimuth)*1.6 : source.x*.038;
        axis=normalize(vec3(fan+sway,.23+.2*sin(azimuth+clock*.22),1.));
        tint=laser ? vec3(.77,.9,1.) : vec3(1.,.79,.17);
        reach=laser ? 125. : 110.;spread=laser ? .28 : 2.45;
      }
      float intensity=night;
      if(rig>0.){
        bool inner=rig<1.5;
        float sweep=sin(clock*.38+azimuth*3.);
        float angle=azimuth+(inner ? .16 : .46)*sweep;
        float tilt=inner ? .17 : .44+.18*sweep;
        axis=normalize(vec3(-tilt*vec2(cos(angle),sin(angle)),-1.));
        reach=(source.z-(inner ? 2.1 : 0.))/(-axis.z);
        spread=reach*(inner ? .069 : .082);
        vec3 warm=vec3(1.,.69,.31), cool=vec3(.72,.85,1.);
        tint=inner ? mix(warm,vec3(1.,.90,.66),.48) : mix(cool,warm,.5+.5*sin(azimuth*9.));
        intensity=mix(mix(.09,.22,sunrise),.92,night);
      }
      if(hasConcertLook){
        float band=.5+.5*cos(azimuth*(2.+arrangement)+source.x*.1+clock*(.35+.12*arrangement));
        tint=rig>0. ? mix(primaryLight,accentLight,band) : mix(beamA,beamB,step(.5,band));
        if(prism){
          int bank=gl_InstanceID%4;
          tint=bank==0 ? primaryLight : bank==1 ? beamA : bank==2 ? accentLight : beamB;
        }
        if(haikouNight){
          if(rig<.5){
            // Alternating roof fixtures throw cyan and lilac diagonals across one another.
            bool roof=abs(source.y+9.)<.01;
            float side=mod(round(source.x/3.4)+10.,2.)<.5 ? -1. : 1.;
            axis=normalize(vec3(side*.56+source.x*.008+.09*sin(clock*.32),-.16,1.));
            tint=side<0. ? beamA : beamB;
            reach=84.;spread=1.25;
            intensity=roof ? .85 : 0.;
          }else{
            tint=mix(beamA,accentLight,.5+.5*cos(azimuth));
            intensity=.055;
          }
        }
        if(night<.5){
          bool enabled=(gl_InstanceID%8==0 && rig<.5);
          intensity=enabled ? .17 : 0.;
          tint=vec3(1.,.97,.91);
          axis=normalize(vec3(-source.x*.007,${coastal ? '.38' : '-.38'},-1.));
          reach=max(4.,source.z-1.)/(-axis.z);spread=reach*.115;
        }
      }
      vec3 u=normalize(cross(axis,vec3(0.,1.,0.))),v=cross(axis,u);
      vec3 p=source;fade=1.;
      if(corner>0){p+=axis*reach+(u*cos(a)+v*sin(a))*spread;fade=0.;}
      fade*=sqrt(intensity);
      gl_Position=project(p);
      if(lenses) {
        gl_Position=project(source+axis*.12);
        gl_PointSize=clamp(.40*pixels/max(gl_Position.w,.2),2.,18.);
      }
    }`,`uniform bool lenses; in float fade;flat in vec3 tint;out vec4 color;
    void main(){
      if(lenses){
        float radius=length(gl_PointCoord-.5);
        color=vec4(mix(tint,vec3(1.),.55),fade*(1.-smoothstep(.22,.5,radius)));
        return;
      }
      color=vec4(tint,${coastal ? '.92' : '.29'}*fade*fade);}`);
  const lamps=[];
  for(const [x,y] of park.towers){
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      lamps.push(x+4.25*Math.cos(angle),y+4.25*Math.sin(angle),23.9,angle,0);
    }
  }
  if(coastal){
    for(let i=-10;i<=10;i++){
      // Apron lasers cross in pairs. A second fan opens above the stepped LED facade.
      for(const side of [-1,1]) lamps.push(i*4,8,4.8,Math.PI/2+side*(.3+Math.abs(i)*.09),0);
      lamps.push(i*3.4,-9,27-Math.abs(i)*1.55,Math.PI/2+i*.13,0);
    }
  } else for(let i=-7;i<=7;i++)lamps.push(i*6,128,19,-Math.PI/2+i*.18,0);
  for(const [x,y,z,rig] of park.ringLamps || []){
    const azimuth=Math.atan2(y-(rig===1 ? 55 : 43),x);
    lamps.push(x,y,z,azimuth,rig);
  }
  const fixtures=gl.createVertexArray();gl.bindVertexArray(fixtures);
  upload(gl.ARRAY_BUFFER,new Float32Array(lamps));
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribDivisor(0,1);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,12);gl.vertexAttribDivisor(1,1);
  gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,20,16);gl.vertexAttribDivisor(2,1);
  gl.bindVertexArray(null);
  // Cache nearby mesh faces for each four-metre block the player visits.
  let cellX, cellY, cellZ, collisionBatches, nearby;
  const radius=.33, belowEye=1.57, aboveEye=.03;
  function nearbyFaces(x,y,z,batches){
    const bx=Math.floor(x/4)*4, by=Math.floor(y/4)*4, bz=Math.floor(z/4)*4;
    if(bx===cellX && by===cellY && bz===cellZ && batches===collisionBatches)return nearby;
    cellX=bx;cellY=by;cellZ=bz;collisionBatches=batches;nearby=[];
    for(const [start,count,cx,cy,cz,r] of batches){
      if(Math.abs(cx-bx-2)>r+3 || Math.abs(cy-by-2)>r+3 || Math.abs(cz-bz-2)>r+4)continue;
      for(let i=start;i<start+count;i+=3){
        const a=corners[i]*5,b=corners[i+1]*5,c=corners[i+2]*5;
        const minX=Math.min(packed[a],packed[b],packed[c])/64,maxX=Math.max(packed[a],packed[b],packed[c])/64;
        if(maxX<bx-radius || minX>bx+4+radius)continue;
        const minY=Math.min(packed[a+1],packed[b+1],packed[c+1])/64,maxY=Math.max(packed[a+1],packed[b+1],packed[c+1])/64;
        if(maxY<by-radius || minY>by+4+radius)continue;
        const minZ=Math.min(packed[a+2],packed[b+2],packed[c+2])/64,maxZ=Math.max(packed[a+2],packed[b+2],packed[c+2])/64;
        if(maxZ<bz-belowEye || minZ>bz+4+aboveEye)continue;
        const points=[a,b,c].map(k=>[packed[k]/64,packed[k+1]/64,packed[k+2]/64]);
        nearby.push({minX,maxX,minY,maxY,minZ,maxZ,points});
      }
    }
    return nearby;
  }
  function clipFace(points,axis,edge,sign){
    const result=[];
    let prev=points.at(-1);
    for(const point of points){
      const a=sign*(prev[axis]-edge),b=sign*(point[axis]-edge);
      if((a<0)!==(b<0)){
        const t=a/(a-b);
        result.push(prev.map((v,i)=>v+t*(point[i]-v)));
      }
      if(b>=0)result.push(point);
      prev=point;
    }
    return result;
  }
  function blocked(x,y,z=1.95,night=false){
    if(coastal && (x < -122 || x > 122 || y < -76 || y > 224))return true;
    if(x-radius < -352 || x+radius > 492 || y-radius < -392 || y+radius > 352)return true;
    const left=x-radius,right=x+radius,back=y-radius,front=y+radius,feet=z-belowEye,head=z+aboveEye;
    for(const f of nearbyFaces(x,y,z,night ? nightBatches : dayBatches)){
      if(f.maxX<left||f.minX>right||f.maxY<back||f.minY>front||f.maxZ<feet||f.minZ>head)continue;
      let p=clipFace(f.points,0,left,1);
      p=clipFace(p,0,right,-1);
      p=clipFace(p,1,back,1);
      p=clipFace(p,1,front,-1);
      if(p.some(v=>v[2]>=feet) && p.some(v=>v[2]<=head))return true;
    }
    return false;
  }
  function draw(cam,night,time,sunrise=false,animated=true,look=null,droneTime=0,game=null) {
    const scale=Math.min(devicePixelRatio,1.4,1500/canvas.clientWidth);
    const width=Math.max(1,Math.round(canvas.clientWidth*scale)),height=Math.max(1,Math.round(canvas.clientHeight*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
    const forward=[s*cp,c*cp,sp],right=[c,-s,0],up=[-s*sp,-c*sp,cp];
    const focalLength=1.38*(cam.zoom??1);
    const lens=[focalLength*height/width,focalLength];
    function use(p){
      const u=p.u;gl.useProgram(p.handle);gl.uniform3fv(u.eye??null,cam.pos);
      if(u.season)gl.uniform1i(u.season,game?.season??2);
      gl.uniform3fv(u.forwardDir,forward);gl.uniform3fv(u.upDir,up);gl.uniform3fv(u.rightDir,right);
      gl.uniform1i(u.haikouNight??null,Number(look?.slot==='haikou' && night>.5));
      if(u.hasConcertLook){
        gl.uniform1i(u.hasConcertLook,Number(!!look));
        if(look){
          gl.uniform3fv(u.primaryLight??null,look.primary);
          gl.uniform3fv(u.accentLight??null,look.accent);
          gl.uniform1i(u.prism??null,Number(look.slot===2 || look.slot===3));
          gl.uniform3fv(u.beamA??null,look.beamA);gl.uniform3fv(u.beamB??null,look.beamB);
          gl.uniform1f(u.arrangement??null,look.arrangement==='paired'?1:look.arrangement==='sweep'?2:0);
        }
      }
      gl.uniform2fv(u.lens,lens);gl.uniform1f(u.sunrise??null,Number(sunrise));gl.uniform1f(u.night??null,night);gl.uniform1f(u.clock??null,time);
    }
    gl.viewport(0,0,width,height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
    use(sky);gl.uniform1i(sky.u.festival,Number(!!game));
    gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    if(game){
      game.draw({use,cam,forward,right,up,lens,height,night,time,look});
    }else{
      use(surface);gl.bindTexture(gl.TEXTURE_2D,shadow);gl.bindVertexArray(mesh);
      for(const [start,count,x,y,z,r] of night ? nightBatches : dayBatches){
        const dx=x-cam.pos[0],dy=y-cam.pos[1],dz=z-cam.pos[2];
        const distance=dx*forward[0]+dy*forward[1]+dz*sp;
        if(distance < -r || Math.abs(dx*c-dy*s)*lens[0]>distance+r*Math.hypot(1,lens[0]))continue;
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,start*4);
      }
    }
    gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.depthMask(false);
    if(night && drones && !game)drawDrones(droneTime,animated,height,use);
    if(!game && (night || coastal || look)){
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE);use(beam);
      gl.bindVertexArray(fixtures);
      gl.uniform1i(beam.u.lenses,0);
      gl.drawArraysInstanced(gl.TRIANGLES,0,60,lamps.length/5);
      if(coastal){
        gl.uniform1i(beam.u.lenses,1);
        gl.uniform1f(beam.u.pixels,height*.69);
        gl.drawArraysInstanced(gl.POINTS,0,1,lamps.length/5);
      }
      gl.bindVertexArray(null);
    }
    const curtainAge=game?game.show.age('curtain'):-1;
    if(!coastal&&(game?curtainAge<9:night)){
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE);use(curtain);
      gl.uniform1f(curtain.u.showAge,curtainAge);
      if(game)gl.uniform1f(curtain.u.clock,curtainAge);
      gl.drawArrays(gl.TRIANGLES,0,192*6);
    }
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    if(!coastal && (!look || night)){use(particles);gl.uniform1f(particles.u.pixels,height*.69);gl.bindVertexArray(effects);
    // The game renders the V14 streamers in place of the preview's paper dots.
    if(!game)gl.drawArrays(gl.POINTS,0,seeds.length/6);
    else if(night){
      gl.drawArrays(gl.POINTS,burstStart,seeds.length/6-burstStart);
    }
    gl.bindVertexArray(null);}
    if(coastal)drawCue(animated && (sunrise ? 'foil' : night ? (look?.slot==='haikou' ? 'haikou' : 'fireworks') : null),time,height,use,look);
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  return {draw,blocked,loadVenue, createGame: factory => factory({gl,program,camera})};
};
