(() => {
  const assets=window.walkAssets={};
  const base=new URL('.',document.currentScript.src);
  const thumbnail=id=>new URL('cast/'+id+'.webp',base).href;
  const dialog=document.createElement('dialog');
  dialog.className='sun-walk';
  dialog.setAttribute('aria-label','向阳而生园区漫游');
  dialog.innerHTML=`
    <div class="walk-bar">
      <strong><svg viewBox="-16 -16 32 32" aria-hidden="true">
        ${Array.from({length:12},(_,i)=>'<ellipse cy="-10" rx="2.2" ry="5.5" transform="rotate('+i*30+')"/>').join('')}
        <circle r="4"/></svg>向阳而生</strong>
      <nav aria-label="快速前往">
        <button data-site="0">主舞台</button><button data-site="1" aria-controls="utopia-stops" aria-expanded="false" title="前往乌托邦，再次点击选择装置">乌托邦</button><button data-site="2">火星营地</button>
        <button data-site="3" title="前往场外湖畔摩天轮">摩天轮</button>
        <div id="utopia-stops" role="group" aria-label="前往艺术装置" hidden>
          <button>麦克列</button><button>风之海</button><button>童梦</button><button>巨鹿</button><button>神树</button>
        </div>
      </nav>
      <div class="walk-tools">
        <button class="walk-light" title="切换昼夜"></button>
        <button class="walk-close" title="退出漫游 (Esc)">退出</button>
      </div>
    </div>
    <div class="walk-status" role="status"></div>
    <button type="button" class="walk-ride" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="10" r="8"/><circle cx="12" cy="10" r="1.7"/>
        <path d="M12 2v6m-8 2h6m4 0h6M6 4l5 5m7-5-5 5M7 22l5-11 5 11M5 22h14"/>
      </svg><span>乘坐摩天轮</span><small hidden></small>
    </button>
    <div class="walk-bottom">
      <button class="walk-cast" aria-haspopup="dialog"><img alt="">
        <span>选择角色<b></b></span></button>
      <div class="walk-help" role="group" aria-label="漫游操作">
        <span class="walk-move"><span class="walk-wasd">
          <kbd data-code="KeyW">W</kbd><kbd data-code="KeyA">A</kbd><kbd data-code="KeyS">S</kbd><kbd data-code="KeyD">D</kbd>
        </span>移动</span>
        <div>
          <span><kbd data-code="ArrowUp">↑</kbd><kbd data-code="ArrowDown">↓</kbd>抬头低头</span>
          <span><kbd data-code="ArrowLeft">←</kbd><kbd data-code="ArrowRight">→</kbd>转头</span>
          <span class="walk-lift"><kbd data-code="Space">空格</kbd>+<kbd data-code="ArrowUp">↑</kbd><kbd data-code="ArrowDown">↓</kbd>升降</span>
        </div>
        <div>
          <span><kbd data-code="Shift">Shift</kbd>加速</span>
          <span><svg viewBox="0 0 20 24" aria-hidden="true"><rect x="3" y="1" width="14" height="22" rx="7"/><path d="M3 10h14M10 1v9"/><path fill="currentColor" d="M3 10V8a7 7 0 0 1 7-7v9z"/></svg>点击前往</span>
          <span><svg viewBox="0 0 30 24" aria-hidden="true"><rect x="9" y="1" width="12" height="22" rx="6"/><path d="M15 6v4M5 8l-4 4 4 4m20-8 4 4-4 4"/></svg>拖动环顾</span>
          <span><kbd>Esc</kbd>退出</span>
        </div>
      </div>
      <div class="walk-view"><button>第一人称</button><button>第三人称</button></div>
    </div>
    <div class="walk-touch">
      <div>${[['ArrowLeft','左转'],['KeyW','前'],['ArrowRight','右转'],['KeyA','左'],['KeyS','后'],['KeyD','右']].map(keyButton).join('')}</div>
      <div>${[['Rise','上升'],['ShiftLeft','加速'],['Sink','下降']].map(keyButton).join('')}</div>
    </div>
    <dialog class="cast-gallery" aria-label="选择角色">
      <header><h2>选择角色</h2><button aria-label="关闭角色选择">×</button></header>
      <div class="cast-tabs"><button>华晨宇</button><button>嘉宾</button><button>火星人</button></div>
      <div class="cast-list"></div>
    </dialog>`;
  function keyButton([code,text]){return '<button data-key="'+code+'">'+text+'</button>';}
  const find=s=>dialog.querySelector(s);
  const picker=find('.walk-cast'),gallery=find('.cast-gallery'),status=find('.walk-status');
  const tabs=[...dialog.querySelectorAll('.cast-tabs button')];
  const category=id=>id<=13?0:(id<=21||id>=32)?1:2;
  function choose(buttons,index){
    const bar=buttons[0].parentElement;
    bar.style.setProperty('--index',index);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function showGroup(index){
    choose(tabs,index);
    const list=find('.cast-list');
    list.replaceChildren();
    assets.names.names.forEach((name,i)=>{
      const id=i+1;
      if(category(id)!==index)return;
      const card=document.createElement('button'),image=new Image();
      card.dataset.actor=id;
      if(championPose.eligible(id))card.title='站上延伸台中央升降台后可举杯';
      card.setAttribute('aria-pressed',String(id===actor));
      card.setAttribute('aria-label',name);
      image.src=thumbnail(id);image.alt='';
      card.append(image,index===0?name.replace(/^华晨宇/,''):name);
      list.append(card);
    });
    list.scrollTop=0;
  }
  tabs.forEach((b,i)=>b.onclick=()=>showGroup(i));
  find('.cast-gallery header button').onclick=()=>gallery.close();
  const sites=[...dialog.querySelectorAll('[data-site]')];
  const views=[...dialog.querySelectorAll('.walk-view button')];
  const light=find('.walk-light');
  const keys=new Set();
  const down=code=>Number(keys.has(code));
  const caps=dialog.querySelectorAll('.walk-help [data-code]');
  function showKeys(){
    const lifting=keys.has('Space');
    for(const cap of caps){
      const code=cap.dataset.code;
      const pressed=code==='Shift'?keys.has('ShiftLeft')||keys.has('ShiftRight'):keys.has(code);
      const vertical=code==='ArrowUp'||code==='ArrowDown';
      cap.classList.toggle('pressed',pressed&&(!vertical||lifting===cap.parentElement.classList.contains('walk-lift')));
    }
  }
  function clearKeys(){keys.clear();showKeys();}
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const camera={pos:[],zoom:1};
  const rideButton=find('.walk-ride'),rideText=rideButton.querySelector('span'),altitude=rideButton.querySelector('small');
  function setSeat(index){
    world.cupStart=null;world.seat=index;
    const riding=index>=0;
    dialog.classList.toggle('riding',riding);
    rideText.textContent=riding?'返回站台':'乘坐摩天轮';
    altitude.hidden=!riding;
    rideButton.hidden=!riding;
    world.goal=null;world.speed=0;clearKeys();
  }
  function nearWheel(){
    const [x,y,z]=world.pos,w=world.wheel;
    return z<10&&x>w.x-16&&x<w.x+83&&Math.abs(y-w.y)<31;
  }
  const stops=find('#utopia-stops');
  const exhibits=[[285,111,0,0,.29],[249,97,0,-.045,.19],[249,-94,0,.035,.135],
    [251,30,0,0,.151],[276,-3,0,.155,-.04]];
  const spawns=[[0,77,4.5,0],exhibits[0],[68,412,0,0],[-205,192,0,-Math.PI/2,.397]];
  let exhibitPitch=0,framing=null;
  function showStops(open){
    stops.hidden=!open;
    sites[1].setAttribute('aria-expanded',String(open));
  }
  const revision='?v=v18';
  let world,actor=1,request=0,session=0,site=0,first=false;
  document.body.append(dialog);
  function fetchCharacter(id,load,retry=false){
    const url='walk/'+id+'.js'+(retry?'?retry=1':'');
    return load(url,{character:true}).then(()=>{
      if(!assets[id]?.data)throw Error('Missing character '+id);
    });
  }
  async function unpack(key,load){
    if(!assets[key]?.data){
      try{await fetchCharacter(key,load);}
      catch{await fetchCharacter(key,load,true);}
    }
    const raw=assets[key];
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(raw.data) :
      Uint8Array.from(atob(raw.data),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return {...raw,buffer:await new Response(stream).arrayBuffer()};
  }
  async function terrain(key,load,progress){
    let stream,store;
    if(location.protocol==='file:'){
      await load('walk/'+key+'.js');
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(assets[key]):
        Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));
      delete assets[key];
      stream=new Blob([bytes]).stream();
    }else{
      const url=new URL('walk/'+key+'.bin?v='+assets.world[key].version,base);
      let cache,saved;
      try{
        cache=await window.caches?.open('faded-park-v1');
        saved=await cache?.match(url);
      }catch{/* Storage may be disabled. A network response works on its own. */}
      const response=saved||await fetch(url,{priority:progress?'high':'low'});
      if(!response.ok)throw Error('Park '+key+' HTTP '+response.status);
      if(!saved&&cache){
        const copy=response.clone();
        store=async()=>{
          await cache.put(url,copy);
          for(const old of await cache.keys()){
            const previous=new URL(old.url);
            if(previous.pathname===url.pathname&&previous.search!==url.search)await cache.delete(old);
          }
        };
      }
      stream=response.body;
      if(saved)progress?.(100);
      else if(progress){
        let received=0;
        const size=Number(response.headers.get('content-length'))||assets.world[key].size;
        stream=stream.pipeThrough(new TransformStream({transform(chunk,out){
          received+=chunk.byteLength;
          progress(Math.min(100,Math.floor(received*100/size)));
          out.enqueue(chunk);
        }}));
      }
    }
    const buffer=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const size=new DataView(buffer).getUint32(0,true);
    const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
    store?.().catch(()=>{});
    return {...meta,bytes:new Uint8Array(buffer,4+size)};
  }
  window.loadWalkAssets=async (load,progress)=>{
    const [data]=await Promise.all([
      load('walk/world.js?v=cup2').then(()=>terrain('arrival',load,progress)),
      load('champion.js?v=cup3'),load('world.js?v=park2-cards'),load('installations.js?v=cup3'),load('market.js?v=market'),load('interactions.js?v=cup3'),load('walk/names.js'+revision)
    ]);
    // Start the default outfit after the arrival download, without blocking entry.
    if(!navigator.connection?.saveData)fetchCharacter(actor,load).catch(()=>{});
    return data;
  };
  const seasons=document.createElement('div');
  seasons.className='park-seasons';
  seasons.setAttribute('role','group');
  seasons.setAttribute('aria-label','园区季节');
  const seasonNames=['春','夏','秋','冬'];
  window.prepareWalk=(renderer,data,park,render)=>{
    world=renderer.createGame(context=>window.createWalkWorld(context,data));
    // Move this control with the canvas so both views share one selection.
    const buttons=seasonNames.map((label,index)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=label;
      b.setAttribute('aria-label',label+'季');
      b.onclick=event=>{
        choose(buttons,index);
        world.season=index;
        try{localStorage.setItem('park-season',label);}catch{}
        if(dialog.open&&event.detail)dialog.querySelector('canvas').focus();
        render();
      };
      return b;
    });
    seasons.replaceChildren(...buttons);
    let saved;
    try{saved=localStorage.getItem('park-season');}catch{}
    const index=seasonNames.indexOf(saved);
    if(index>=0)world.season=index;
    choose(buttons,world.season);
    park.querySelector('.park-title').after(seasons);
  };
  let detail;
  function loadDetail(load){
    detail??=terrain('detail',load).then(data=>world.addDetail(data)).catch(error=>{
      console.warn('Park detail unavailable',error);detail=null;
    });
  }
  function overview(canvas){
    const aspect=canvas.clientWidth/canvas.clientHeight;
    return {pos:[260,-282,228],yaw:-.355,pitch:-.51,zoom:Math.min(1.63,.99*aspect+.31),aerial:1};
  }
  window.walkOverview=(canvas,renderer,look,night=0)=>{
    if(!world)return;
    world.night=look ? night : 0;
    world.first=true;world.goal=null;world.pos=[0,0,-500];
    const view=look ? {pos:[-64,12,27],yaw:.47,pitch:-.08,zoom:Math.min(1.25,canvas.clientWidth/canvas.clientHeight)} : overview(canvas);
    renderer.draw(view,world.night,2,false,false,look,0,world);
  };
  const pending=new Map();
  function ensureModel(id,load){
    if(world.hasModel(id))return;
    if(pending.has(id))return pending.get(id);
    const task=(async()=>{
      const m=await unpack(id,load);
      const texture=new Blob([new Uint8Array(m.buffer,m.count*24+m.size*4)],{type:'image/webp'});
      const bitmap=await createImageBitmap(texture,{imageOrientation:'flipY'});
      try{world.setModel(id,m,bitmap);}finally{bitmap.close();}
    })().finally(()=>pending.delete(id));
    pending.set(id,task);
    return task;
  }
  async function change(id,load){
    const serial=++request;
    status.textContent='正在加载角色…';
    try{
      await ensureModel(id,load);
      // A new selection may still be awaiting this very same upload.
      if(serial!==request){queueMicrotask(()=>world.releaseUnused());return;}
      world.cupStart=null;world.actor=id;
      picker.querySelector('img').src=thumbnail(id);
      picker.querySelector('b').textContent=assets.names.names[id-1];
      actor=id;status.textContent='';
      world.releaseUnused();
    }catch(error){
      if(serial!==request)return;
      console.error(error);
      status.textContent='角色加载失败，请重新选择。';
    }
  }
  function view(value){
    first=value;
    choose(views,Number(!first));
    if(world.seat>=0){
      camera.yaw=first?Math.PI/2:-Math.PI/2+.05;
      camera.pitch=first?-.23:-.054;
      return;
    }
    camera.pitch=site===1||site===3 ? exhibitPitch : first ? -.08 : site===0 ? (world.night ? .065 : -.025) : -.04;
  }
  function ground(x,y,z){
    const top=z+.48;
    return Math.max(0,top-world.ray([x,y,top],[0,0,-1],top+1,true));
  }
  let flying=false, falling=false;
  function travel(i,spot=spawns[i]){
    showStops(false);
    setSeat(-1);
    site=i;clearKeys();flying=false;falling=false;world.goal=null;
    let [x,y,z,yaw,pitch]=spot;
    framing=null;
    // The toy pair spans the whole flower bed. Step back on narrow screens,
    // and ease out of the wide lens as the visitor approaches the sculptures.
    if(spot===spawns[3]){
      framing={x,y,width:1.34};
    }else if(spot===exhibits[2]||spot===exhibits[3]){
      const toys=spot===exhibits[2];
      const aspect=dialog.clientWidth/Math.max(1,dialog.clientHeight);
      const retreat=clamp(1.34-aspect,0,1)*(toys?13:6);
      y-=retreat;
      pitch-=retreat*.005;
      framing={x,y,width:toys?23:9.2,center:toys?-79:34};
    }
    exhibitPitch=pitch??0;
    world.pos=[x,y,ground(x,y,z)];
    camera.yaw=world.heading=yaw;
    view(first);
    choose(sites,i);
  }
  function board(){
    const w=world.wheel;
    if(world.seat>=0){
      travel(3,[w.x+7,w.y,1.2,-Math.PI/2,.1]);
    }else if(nearWheel()){
      const cabin=world.platformCabin();
      if(cabin<0){rideText.textContent='请等下一舱';return;}
      setSeat(cabin);
      site=3;choose(sites,site);showStops(false);
      framing=null;flying=false;falling=false;
      world.pos=world.seatPosition(world.seat);
      world.heading=Math.PI/2;
      view(first);
    }
  }
  function rideCamera(){
    const p=world.pos=world.seatPosition(world.seat);
    world.first=first;
    const h=Math.round(p[2]);
    if(altitude.textContent!==h+' 米')altitude.textContent=h+' 米';
    const {yaw,pitch}=camera;
    const aspect=dialog.clientWidth/Math.max(1,dialog.clientHeight);
    camera.distance=first?0:4.3;
    camera.zoom=first?1:clamp(aspect/.93,.55,1.08);
    const back=camera.distance*Math.cos(pitch);
    camera.pos=first?[p[0]+.23,p[1],p[2]+1.38]:
      [p[0]-back*Math.sin(yaw),p[1]-back*Math.cos(yaw),p[2]+1.06-camera.distance*Math.sin(pitch)];
  }
  function steer(dt){
    const turn=down('ArrowRight')-down('ArrowLeft');
    camera.yaw+=turn*dt*1.65;
    const a=down('KeyD')-down('KeyA'),b=down('KeyW')-down('KeyS');
    const vertical=down('ArrowUp')-down('ArrowDown');
    if(!down('Space'))camera.pitch=clamp(camera.pitch+vertical*dt*1.15,-1.3,1.24);
    if(world.seat>=0){
      if(!first)camera.pitch=clamp(camera.pitch,-.8,.38);
      rideCamera();return;
    }
    rideButton.hidden=!nearWheel();
    if(!rideButton.hidden&&rideText.textContent!=='乘坐摩天轮'&&world.platformCabin()>=0)
      rideText.textContent='乘坐摩天轮';
    const c=down('Space')*vertical+down('Rise')-down('Sink');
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
      const horizontal=Math.hypot(dx,dy);
      const steps=Math.max(1,Math.ceil(horizontal/(p[1]>119&&p[1]<145 ? .13 : .32)));
      let floor;
      for(let i=0;i<steps;i++){
        let step=horizontal/steps;
        const stairs=world.show.open===1&&Math.abs(p[0])<1.74&&p[1]>132.5&&p[1]<141.4&&p[2]>=5.9;
        if(step&&!world.goal&&!stairs){
          const available=world.ray([p[0],p[1],p[2]+.58],[dx/horizontal,dy/horizontal,0],step+.29);
          step=Math.max(0,available-.29);
        }
        p[0]=clamp(p[0]+dx*step/(horizontal||1),-345,490);
        p[1]=clamp(p[1]+dy*step/(horizontal||1),-385,610);
        floor=ground(p[0],p[1],p[2]);
        if(stairs&&!flying&&p[1]>=133.14&&p[1]<143)
          floor=6+.26*Math.min(30,1+Math.floor((p[1]-133.14)/.27));
        p[2]=clamp(p[2]+(flying?dz:-12*dt)/steps,floor,185);
        if(step===0&&horizontal)break;
      }
      if(arriving){
        world.goal=null;
        flying=p[2]>floor+.001;
      }
      if(p[2]<=floor+.001&&!world.goal)flying=false;
      falling=!flying&&p[2]>floor+.001;
      if(dx||dy)world.heading=Math.atan2(dx,dy);
      world.phase+=dt*(boost?19:12);
    }else{
      if(falling||(!flying&&Math.hypot(p[0]-26,p[1]-430)<18)){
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
    camera.zoom=1;
    if(framing){
      const {x,y,width,center}=framing;
      const aspect=dialog.clientWidth/Math.max(1,dialog.clientHeight);
      const fit=clamp(center===undefined?aspect/width:(center-camera.pos[1])*aspect/width,.32,1);
      camera.zoom=fit+(1-fit)*clamp(Math.hypot(p[0]-x,p[1]-y)/9,0,1);
    }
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
  // Keep the camera above the satellite roof until the last descent to the runway.
  function flyIn(canvas,t){
    const start=overview(canvas),u=t*t*(3-2*t),v=1-u;
    const pos=start.pos.map((p,i)=>p*v**3+3*v*v*u*[112,-125,164][i]+
      3*v*u*u*[0,76,72][i]+camera.pos[i]*u**3);
    const targetY=135;
    const endZ=camera.pos[2]+Math.tan(camera.pitch)*(targetY-camera.pos[1]);
    const targetZ=(start.pos[2]+Math.tan(start.pitch)*(targetY-start.pos[1])/Math.cos(start.yaw))*v+endZ*u;
    const targetX=(start.pos[0]+Math.tan(start.yaw)*(targetY-start.pos[1]))*v**3;
    const dx=targetX-pos[0],dy=targetY-pos[1];
    return {pos,yaw:Math.atan2(dx,dy),pitch:Math.atan2(targetZ-pos[2],Math.hypot(dx,dy)),
      zoom:start.zoom*v+u,distance:camera.distance,aerial:v};
  }
  window.walkGame=async ({canvas,renderer,load,night,look,motion})=>{
    const current=++session;
    const home=canvas.parentElement;
    const controller=new AbortController();
    const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:controller.signal});
    const active=()=>current===session&&dialog.open;
    let frame,last=0,time=2,drag,flightStart,flightTime=0,entering=true,company;
    function reset(){clearKeys();drag=null;if(world)world.goal=null;}
    function meet(peer,separate=false){
      if(peer.seat>=0){
        if(separate)return false;
        travel(3);
        return true;
      }
      if(separate&&(world.seat>=0||world.cupStart!=null))return false;
      const [x,y,z]=peer.pos;
      const spacing=separate?1.3:2.3;
      // Choose a clear spot on the same platform and turn toward the other player.
      for(let k=0;k<12;k++){
        const angle=peer.heading+Math.PI*k/6;
        const dx=Math.cos(angle),dy=-Math.sin(angle);
        const tx=x+dx*spacing,ty=y+dy*spacing;
        if(tx< -345||tx>490||ty< -385||ty>610)continue;
        if(world.ray([x,y,z+.58],[dx,dy,0],spacing+.3)<spacing+.3)continue;
        if([...world.peers.values()].some(p=>Math.hypot(p.pos[0]-tx,p.pos[1]-ty,p.pos[2]-z)<1.2))continue;
        const floor=ground(tx,ty,z);
        const air=z-ground(x,y,z)>.48;
        if(!air&&Math.abs(floor-z)>.48)continue;
        reset();setSeat(-1);falling=false;flying=air;framing=null;exhibitPitch=0;
        world.pos=[tx,ty,air?Math.max(z,floor):floor];
        if(!separate){
          camera.yaw=world.heading=Math.atan2(-dx,-dy);
          site=peer.site;choose(sites,site);view(first);
        }
        return true;
      }
      return false;
    }
    function toggle(){
      if(world)world.night=night;
      light.textContent=night?'☾ 夜晚':'☀ 白天';
      light.setAttribute('aria-label',night?'切换至白天':'切换至夜晚');
    }
    const actions=parkActions({loadTeam:()=>Promise.all(
      [32,33,34,35].map(id=>ensureModel(id,load))
    ),dialog,canvas,world,on,travel,reset,camera,keys,
      grounded:()=>!flying&&!falling,
      nightMode:()=>{night=1;toggle();},
      stopFlight:()=>{flying=false;falling=true;}});
    function tick(now){
      if(!active())return;
      const dt=clamp((now-last)/1000,0,.12);last=now;
      if(gallery.open)return;
      // Shader compilation or model uploads can stall the first few frames.
      // Limit jumps, but keep entry bounded on software renderers.
      flightStart??=now;
      if(entering)flightTime+=dt;
      const progress=motion.matches||now-flightStart>=5000?1:Math.min(1,flightTime/2.75);
      if(entering&&progress>=1){
        entering=false;dialog.classList.remove('flying');
      }
      if(!entering){
        // Explicitly boarding starts the ride even with reduced motion.
        // All passengers, cabins and picking use this one phase.
        const period=world.wheel.period*1000;
        if(!motion.matches)world.wheelAngle=Date.now()%period*2*Math.PI/period;
        else if(world.seat>=0)world.wheelAngle=(world.wheelAngle+dt*2000*Math.PI/period)%(2*Math.PI);
        steer(dt);
        actions.update(dt);
        company?.update(actions.cameraForShow(),dt);
      }
      if(!motion.matches)time+=dt;
      renderer.draw(entering?flyIn(canvas,progress):actions.cameraForShow(),night,time,false,!motion.matches,look,time,world);
      frame=requestAnimationFrame(tick);
    }
    light.before(seasons);
    dialog.prepend(canvas);canvas.classList.add('walk-scene');
    dialog.classList.add('flying');
    status.textContent='';
    dialog.showModal();toggle();
    const closed=new Promise(resolve=>{
      const exit=()=>{dialog.close();resolve();};
      on(find('.walk-close'),'click',exit);
      on(rideButton,'click',()=>{board();canvas.focus();});
      on(canvas,'webglcontextlost',exit);
      on(dialog,'cancel',e=>{
        e.preventDefault();
        if(actions.closeMenu())return;
        if(world.seat>=0&&stops.hidden)board();
        else if(stops.hidden)exit();
        else{showStops(false);sites[1].focus();}
      });
    });
    async function start(){
      world.night=night;
      first=false;travel(0);steer(0);
      const online=home.querySelector('.park-online input');
      if(online?.checked){
        import(new URL('company.js?v=cup2',base)).then(({joinPark})=>{
          if(!active())return;
          company=joinPark({dialog,world,meet,on,online,thumbnail,names:assets.names.names,
            model:id=>ensureModel(id,load),site:()=>site});
        }).catch(error=>{
          console.warn('同行连接不可用',error);
          if(active()){
            status.textContent='暂时无法联机，已进入单人漫游';
            setTimeout(()=>{if(active()&&status.textContent.includes('联机'))status.textContent='';},4000);
          }
        });
      }
      // Keep the larger terrain download behind the player on constrained links.
      if(world.actor===actor&&world.hasModel(actor))loadDetail(load);
      else{
        const startDetail=()=>{if(active())loadDetail(load);};
        const fallback=setTimeout(startDetail,4000);
        change(actor,load).then(()=>{clearTimeout(fallback);startDetail();});
      }
      if(!active())return;
      on(picker,'click',()=>{
        reset();showGroup(category(actor));gallery.showModal();
        const selected=find('.cast-list [aria-pressed="true"]');
        selected.focus({preventScroll:true});selected.scrollIntoView({block:'nearest'});
      });
      on(gallery,'close',()=>{if(active()){canvas.focus();last=performance.now();cancelAnimationFrame(frame);tick(last);}});
      on(gallery,'click',e=>{
        if(e.target===gallery){
          const r=gallery.getBoundingClientRect();
          if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gallery.close();
        }
        const card=e.target.closest('[data-actor]');
        if(!card)return;
        gallery.close();change(Number(card.dataset.actor),load);
      });
      on(light,'click',()=>{
        if(night&&world.show.open>0&&world.pos[1]>132&&world.pos[1]<155&&Math.abs(world.pos[0])<5)
          travel(0,[0,125,6,0]);
        night=1-night;toggle();
        if(!first&&site===0&&camera.pitch===(night?-.025:.065))view(false);
      });
      views.forEach((b,i)=>on(b,'click',()=>view(i===0)));
      sites.forEach((b,i)=>on(b,'click',()=>{
        if(i===1&&site===1){
          showStops(stops.hidden);
          if(!stops.hidden){
            stops.querySelector('button').focus({preventScroll:true});
            return;
          }
        }else travel(i);
        // Return Space to flight controls instead of reactivating the destination.
        canvas.focus({preventScroll:true});
      }));
      [...stops.children].forEach((b,i)=>on(b,'click',()=>{
        travel(1,exhibits[i]);canvas.focus();
      }));
      function dismissStops(e){
        if(!stops.hidden&&e.target!==sites[1]&&!stops.contains(e.target))showStops(false);
      }
      on(dialog,'pointerdown',dismissStops);
      on(dialog,'focusin',dismissStops);
      on(window,'blur',reset);
      on(window,'pagehide',()=>{company?.close();company=null;});
      on(document,'visibilitychange',reset);
      on(dialog,'keydown',e=>{
        if(gallery.open||actions.modal.open||entering||e.altKey||e.ctrlKey||e.metaKey||
            (e.code==='Space'&&e.target.closest('.walk-actions'))||
            (e.code==='Space'&&(seasons.contains(e.target)||stops.contains(e.target)||e.target===rideButton||sites.includes(e.target))))return;
        if(!/^(Space|Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code))return;
        e.preventDefault();
        if(!keys.has(e.code)){keys.add(e.code);showKeys();}
      });
      on(window,'keyup',e=>{if(keys.delete(e.code))showKeys();});
      for(const btn of dialog.querySelectorAll('[data-key]')){
        on(btn,'pointerdown',e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);});
        on(btn,'lostpointercapture',()=>keys.delete(btn.dataset.key));
      }
      on(canvas,'pointerdown',e=>{
        if(entering||e.button!==0)return;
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
        if(e.pointerId===drag?.id&&!drag.moved&&world.seat<0)destination(e,canvas);
      });
      on(canvas,'lostpointercapture',()=>{drag=null;});
      canvas.focus();last=performance.now();tick(last);
    }
    try{
      start().catch(error=>{
        console.error(error);
        if(active()){dialog.classList.remove('flying');status.textContent='园区加载失败，请退出后重新进入。';}
      });
      await closed;
    }finally{
      ++session;++request;controller.abort();cancelAnimationFrame(frame);reset();
      actions.dispose();
      setSeat(-1);
      company?.close();
      world.releaseUnused();
      if(gallery.open)gallery.close();
      canvas.classList.remove('walk-scene');home.prepend(canvas);
      home.querySelector('.park-title').after(seasons);
    }
  };
})();
