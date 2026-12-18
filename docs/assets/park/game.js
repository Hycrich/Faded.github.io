(() => {
  const assets=window.walkAssets={};
  const dialog=document.createElement('dialog');
  dialog.className='sun-walk';
  dialog.setAttribute('aria-label','向阳而生园区漫游');
  dialog.innerHTML=`
    <div class="walk-bar">
      <strong><svg viewBox="-16 -16 32 32" aria-hidden="true">
        ${Array.from({length:12},(_,i)=>'<ellipse cy="-10" rx="2.2" ry="5.5" transform="rotate('+i*30+')"/>').join('')}
        <circle r="4"/></svg>向阳而生</strong>
      <nav aria-label="快速前往">
        <button data-site="0">主舞台</button><button data-site="1">乌托邦</button><button data-site="2">火星营地</button>
      </nav>
      <div class="walk-tools">
        <button class="walk-light" title="切换昼夜"></button>
        <button class="walk-close" title="退出漫游 (Esc)">退出</button>
      </div>
    </div>
    <div class="walk-status" role="status"></div>
    <div class="walk-bottom">
      <label><canvas width="160" height="160" aria-hidden="true"></canvas>
        <span>选择角色<select aria-label="选择角色"></select></span></label>
      <div class="walk-help">
        <span><kbd>WASD</kbd> 移动</span><span><kbd>↑ ↓</kbd> 升降</span>
        <span><kbd>← →</kbd> 转头</span><span><kbd>Shift</kbd> 加速</span>
        <span>点击前往</span><span>拖动环顾</span><span><kbd>Esc</kbd> 退出</span>
      </div>
      <div class="walk-view"><button>第一人称</button><button>第三人称</button></div>
    </div>
    <div class="walk-touch">
      <div>${[['ArrowLeft','左转'],['KeyW','前'],['ArrowRight','右转'],['KeyA','左'],['KeyS','后'],['KeyD','右']].map(keyButton).join('')}</div>
      <div>${[['ArrowUp','上升'],['ShiftLeft','加速'],['ArrowDown','下降']].map(keyButton).join('')}</div>
    </div>`;
  function keyButton([code,text]){return '<button data-key="'+code+'">'+text+'</button>';}
  const find=s=>dialog.querySelector(s);
  const select=find('select'),icon=find('label canvas'),status=find('.walk-status');
  const sites=[...dialog.querySelectorAll('[data-site]')];
  const views=[...dialog.querySelectorAll('.walk-view button')];
  const light=find('.walk-light');
  const keys=new Set();
  const down=code=>Number(keys.has(code));
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const camera={pos:[],zoom:1};
  const spawns=[[0,77,4.5,0],[276,-3,0,.155],[68,412,0,0]];
  const revision='?v=gates';
  let world,building,actor=1,request=0,session=0,site=0,first=false;
  document.body.append(dialog);
  async function unpack(key,load){
    await load('walk/'+key+'.js'+(key==='world'?revision:''));
    const raw=assets[key];
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(raw.data) :
      Uint8Array.from(atob(raw.data),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return {...raw,buffer:await new Response(stream).arrayBuffer()};
  }
  async function build(renderer,load){
    const [data]=await Promise.all([unpack('world',load),load('world.js'+revision),load('walk/names.js'+revision)]);
    world=renderer.createGame(context=>window.createWalkWorld(context,data));
    delete assets.world;
  }
  async function change(id,canvas,load){
    const serial=++request;
    status.textContent='正在加载角色…';
    try{
      const m=await unpack(id,load);
      const texture=new Blob([new Uint8Array(m.buffer,m.count*24+m.size*4)],{type:'image/webp'});
      const bitmap=await createImageBitmap(texture,{imageOrientation:'flipY'});
      if(serial!==request){bitmap.close();return;}
      world.setModel(m,bitmap);bitmap.close();
      world.portrait(canvas,icon);
      actor=id;status.textContent='';
    }catch(error){
      if(serial!==request)return;
      console.error(error);
      status.textContent='角色加载失败，请重新选择。';
      select.value=String(actor);
    }
  }
  function view(value){
    first=value;
    views.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===Number(!first))));
    camera.pitch=first ? -.08 : site===0 ? (world.night ? .065 : -.025) : -.04;
  }
  function ground(x,y,z){
    const top=z+.48;
    return Math.max(0,top-world.ray([x,y,top],[0,0,-1],top+1));
  }
  let flying=false, falling=false;
  function travel(i){
    site=i;keys.clear();flying=false;falling=false;world.goal=null;
    const [x,y,z,yaw]=spawns[i];
    world.pos=[x,y,ground(x,y,z)];
    camera.yaw=world.heading=yaw;
    view(first);
    sites.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  function steer(dt){
    const turn=down('ArrowRight')-down('ArrowLeft');
    camera.yaw+=turn*dt*1.65;
    const a=down('KeyD')-down('KeyA'),b=down('KeyW')-down('KeyS');
    const c=down('ArrowUp')-down('ArrowDown');
    const boost=down('ShiftLeft')||down('ShiftRight');
    const stride=dt*(boost?21:7.5);
    const p=world.pos,dir=camera.yaw;
    const length=Math.hypot(a,b,c);
    let dx=0,dy=0,dz=0,arriving=false;
    if(length){
      world.goal=null;
      dx=(Math.cos(dir)*a+Math.sin(dir)*b)*stride/length;
      dy=(Math.cos(dir)*b-Math.sin(dir)*a)*stride/length;
      dz=c*stride/length;
      if(c)flying=true;
      // Stop at walls and railings. Flight clears them once the feet are above them.
      const horizontal=Math.hypot(dx,dy);
      if(horizontal){
        const ray=[dx/horizontal,dy/horizontal,0];
        const available=world.ray([p[0],p[1],p[2]+.58],ray,horizontal+.29);
        const ratio=Math.max(0,available-.29)/horizontal;
        dx*=ratio;dy*=ratio;
      }
    }else if(world.goal){
      const [x,y,z]=world.goal.map((v,i)=>v-p[i]);
      const d=Math.hypot(x,y,z);
      const step=Math.min(1,stride/(d||1));
      dx=x*step;dy=y*step;dz=z*step;
      flying=true;
      arriving=step===1;
    }
    const distance=Math.hypot(dx,dy,dz);
    if(distance){
      p[0]=clamp(p[0]+dx,-345,490);
      p[1]=clamp(p[1]+dy,-385,610);
      const floor=ground(p[0],p[1],p[2]);
      p[2]=clamp(p[2]+(flying?dz:-12*dt),floor,185);
      if(arriving){
        world.goal=null;
        flying=p[2]>floor+.001;
      }
      if(p[2]<=floor+.001&&!world.goal)flying=false;
      falling=!flying&&p[2]>floor+.001;
      if(dx||dy)world.heading=Math.atan2(dx,dy);
      world.phase+=dt*(boost?19:12);
    }else{
      if(falling){
        const floor=ground(...p);
        p[2]=Math.max(floor,p[2]-12*dt);
        falling=p[2]>floor+.001;
      }
      if(world.goal&&world.goal.every((v,i)=>Math.abs(v-p[i])<.001))world.goal=null;
      if(turn)world.heading=dir;
    }
    world.speed+=((distance?1:0)-world.speed)*Math.min(1,dt*14);
    world.first=first;
    const pivot=[p[0],p[1],p[2]+(first?1.48:1.95)];
    const pitch=camera.pitch;
    const back=[-Math.sin(dir)*Math.cos(pitch),-Math.cos(dir)*Math.cos(pitch),-Math.sin(pitch)];
    camera.distance=first?0:Math.max(0,world.ray(pivot,back,4.85)-.22);
    camera.pos=pivot.map((v,i)=>v+camera.distance*back[i]);
  }
  function destination(event,canvas){
    const r=canvas.getBoundingClientRect();
    const u=(2*(event.clientX-r.left)-r.width)/(r.height*1.38*camera.zoom);
    const v=(r.height-2*(event.clientY-r.top))/(r.height*1.38*camera.zoom);
    const s=Math.sin(camera.yaw),c=Math.cos(camera.yaw);
    const h=Math.cos(camera.pitch),z=Math.sin(camera.pitch);
    const dir=[s*(h-v*z)+u*c,c*(h-v*z)-u*s,z+v*h].map(n=>n/Math.hypot(1,u,v));
    const d=world.ray(camera.pos,dir,750);
    if(d>=750)return;
    const target=camera.pos.map((n,i)=>n+dir[i]*d);
    if(target[0]<-345||target[0]>490||target[1]<-385||target[1]>610||target[2]>185)return;
    if(target[2]<-.1)return;
    world.goal=target;
  }
  window.walkGame=async ({canvas,renderer,load,night,motion})=>{
    const current=++session;
    const home=canvas.parentElement;
    const controller=new AbortController();
    const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:controller.signal});
    const active=()=>current===session&&dialog.open;
    let frame,last=0,time=2,drag;
    function reset(){keys.clear();drag=null;if(world)world.goal=null;}
    function toggle(){
      if(world)world.night=night;
      light.textContent=night?'☾ 夜晚':'☀ 白天';
      light.setAttribute('aria-label',night?'切换至白天':'切换至夜晚');
    }
    function tick(now){
      if(!active())return;
      const dt=clamp((now-last)/1000,0,.12);last=now;
      steer(dt);
      if(!motion.matches)time+=dt;
      renderer.draw(camera,night,time,false,!motion.matches,null,time,world);
      frame=requestAnimationFrame(tick);
    }
    dialog.prepend(canvas);canvas.classList.add('walk-scene');
    dialog.classList.add('loading');
    status.textContent='正在加载主舞台、乌托邦和火星营地…';
    dialog.showModal();toggle();
    const closed=new Promise(resolve=>{
      const exit=()=>{dialog.close();resolve();};
      on(find('.walk-close'),'click',exit);
      on(canvas,'webglcontextlost',exit);
      on(dialog,'cancel',e=>{e.preventDefault();exit();});
    });
    async function start(){
      building??=build(renderer,load).catch(error=>{building=null;throw error;});
      await building;
      if(!active())return;
      world.night=night;
      if(!select.length)assets.names.names.forEach((name,i)=>select.add(new Option(name,i+1)));
      select.value=String(actor);
      travel(site);
      await change(actor,canvas,load);
      if(!active())return;
      dialog.classList.remove('loading');
      on(select,'change',()=>{change(Number(select.value),canvas,load);canvas.focus();});
      on(light,'click',()=>{
        night=1-night;toggle();
        if(!first&&site===0&&camera.pitch===(night?-.025:.065))view(false);
      });
      views.forEach((b,i)=>on(b,'click',()=>view(i===0)));
      sites.forEach((b,i)=>on(b,'click',()=>travel(i)));
      on(window,'blur',reset);
      on(document,'visibilitychange',reset);
      on(dialog,'keydown',e=>{
        if(e.target===select||e.altKey||e.ctrlKey||e.metaKey)return;
        if(!/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code))return;
        e.preventDefault();keys.add(e.code);
      });
      on(window,'keyup',e=>keys.delete(e.code));
      for(const btn of dialog.querySelectorAll('[data-key]')){
        on(btn,'pointerdown',e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);});
        on(btn,'lostpointercapture',()=>keys.delete(btn.dataset.key));
      }
      on(canvas,'pointerdown',e=>{
        if(e.button!==0)return;
        canvas.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      });
      on(canvas,'pointermove',e=>{
        if(e.pointerId!==drag?.id)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(dx,dy)<5)return;
        drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
        camera.yaw+=dx*.005;camera.pitch=clamp(camera.pitch-dy*.005,-1.3,1.24);
      });
      on(canvas,'pointerup',e=>{
        if(e.pointerId===drag?.id&&!drag.moved)destination(e,canvas);
      });
      on(canvas,'lostpointercapture',()=>{drag=null;});
      canvas.focus();tick(performance.now());
    }
    try{
      start().catch(error=>{
        console.error(error);
        if(active()){building=null;status.textContent='园区加载失败，请退出后重新进入。';}
      });
      await closed;
    }finally{
      ++session;++request;controller.abort();cancelAnimationFrame(frame);reset();
      canvas.classList.remove('walk-scene');home.prepend(canvas);
    }
  };
})();
