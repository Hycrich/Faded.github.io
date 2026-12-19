(() => {
  const base = new URL('.', document.currentScript.src);
  const scripts = new Map();
  function load(name,{character=false}={}) {
    if (!scripts.has(name)) scripts.set(name, new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = new URL(name, base);
      let timer;
      function fail(){
        clearTimeout(timer);
        script.onload=script.onerror=null;
        script.remove();scripts.delete(name);
        reject(new Error('Could not load '+name));
      }
      if(character){
        script.fetchPriority='high';
        timer=setTimeout(fail,25000);
      }
      script.onload = () => {clearTimeout(timer);resolve();};
      script.onerror = fail;
      document.head.append(script);
    }));
    return scripts.get(name);
  }
  document.addEventListener('coastal-visit', event => initialize(event.target, true));
  const home = document.querySelector('.park-visit');
  if (home) initialize(home, false);
  function initialize(park, coastal) {
    const canvas = park.querySelector('canvas');
    const shell = park.closest('[data-page="home"], .faded-home');
    const enter = park.querySelector('.park-enter');
    const message = park.querySelector('.park-hint');
    const filmLink = park.querySelector('.park-next');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = matchMedia('(pointer: coarse)');
    const keys = new Set();
    const spawn = coastal ? [17, 48, 3.6] : [-36,72,4.3];
    const groundEyeHeight = 1.95;
    const overview = coastal ? {} : {pos:[-64,12,27], yaw:.47, pitch:-.08};
    function setCoastalView(){
      Object.assign(overview,{zoom:1},park.dataset.scene === 'sunrise'
        ? {pos:[42,100,29],yaw:-2.78,pitch:-.17}
        : park.concertLook?.slot === 'haikou' && shell.dataset.theme === 'dark'
        ? {pos:[3.5,104,30],yaw:Math.PI+.028,pitch:-.065,zoom:1.68}
        : {pos:[19,49,9],yaw:-2.85,pitch:.095});
    }
    if(coastal)setCoastalView();
    const cam = {...overview,pos:[...overview.pos]};
    let cameraTransition=null, requestingLock=false;
    let renderer, walking=false, visible=false, frame=0, last=0, time=2, droneTime=0;
    let drag=null, dragX=0, dragY=0;
    let gaming=false,venueReady=coastal,venueLoading=false,ready=false;
    const playing = () => visible && !document.hidden && !gaming;
    const night = () => {
      if (park.dataset.scene === 'sunrise') return 0;
      return shell.dataset.theme === 'dark' ? 1 : 0;
    };
    const onHome=()=>!coastal&&!park.concertLook;
    function render(){
      if(gaming||!ready||(!onHome()&&!venueReady))return;
      if(onHome()){
        if(renderer)window.walkOverview?.(canvas,renderer);
        return;
      }
      if(!coastal && !walking && !cameraTransition){
        const view=overview;
        Object.assign(cam,{...view,pos:[...view.pos],zoom:view.zoom??1});
      }
      renderer?.draw(cam,night(),time,park.dataset.scene === 'sunrise',!motion.matches,park.concertLook,droneTime);
    }
    async function syncView(){
      if(!ready)return;
      if(!onHome()&&!venueReady){
        park.classList.remove('is-ready');enter.disabled=true;
        message.textContent='正在载入演出场馆…';
        if(venueLoading)return;
        venueLoading=true;
        try{
          await load('park.js?v=night-show');
          await renderer.loadVenue(window.concertPark);
          delete window.concertPark;
          venueReady=true;
        }catch(error){
          console.warn('Concert venue:',error);
          if(!onHome())message.textContent='场馆载入失败，请重新打开。';
          return;
        }finally{venueLoading=false;}
      }
      render();park.classList.add('is-ready');enter.disabled=false;message.textContent='';wake();
    }
    park.addEventListener('concert-view-change',syncView);
    park.addEventListener('coastal-open',()=>{
      setCoastalView();
      Object.assign(cam,overview,{pos:[...overview.pos]});
      cameraTransition=null;
      render();wake();
    });
    function clearInput(){keys.clear();drag=null;}
    function beginWalk(input){
      if(!renderer || walking)return;
      walking=true;
      park.dataset.input=input;
      park.classList.add('is-walking');
      message.textContent='';
      clearInput();
      canvas.focus({preventScroll:true});
      // Look along the sightline to the runway where it meets the main stage.
      const dx=-spawn[0], dy=(coastal ? -9 : 109)-spawn[1];
      moveCameraTo({pos:spawn,zoom:1,yaw:Math.atan2(dx,dy),pitch:Math.atan2(2-spawn[2],Math.hypot(dx,dy))});
    }
    function moveCameraTo(target){
      const angle=target.yaw-cam.yaw;
      const start=performance.now();
      cameraTransition={start,target,from:{...cam,pos:[...cam.pos]},turn:Math.atan2(Math.sin(angle),Math.cos(angle))};
      updateCamera(start);
      render();
      wake();
    }
    function updateCamera(now){
      const {start,target,from,turn}=cameraTransition;
      const t=motion.matches?1:Math.max(0,Math.min(1,(now-start)/1800));
      if(t===1){
        Object.assign(cam,target,{pos:[...target.pos]});
        cameraTransition=null;
        return;
      }
      const eased=t*t*t*(t*(6*t-15)+10);
      for(let axis=0;axis<3;axis++){
        cam.pos[axis]=from.pos[axis]+(target.pos[axis]-from.pos[axis])*eased;
      }
      cam.zoom=(from.zoom??1)+((target.zoom??1)-(from.zoom??1))*eased;
      cam.yaw=from.yaw+turn*eased;
      cam.pitch=from.pitch+(target.pitch-from.pitch)*eased;
    }
    function endWalk(restoreFocus=false){
      requestingLock=false;
      if(document.pointerLockElement===canvas)document.exitPointerLock();
      if(!walking)return;
      walking=false;
      message.textContent='';
      clearInput();
      park.classList.remove('is-walking');
      delete park.dataset.input;
      moveCameraTo(overview);
      if(restoreFocus)enter.focus({preventScroll:true});
    }
    function beginKeyboardWalk(){
      beginWalk('keyboard');
      message.textContent='WASD 移动 · ← → 转头 · ↑ ↓ 升降 · Esc 退出';
    }
    function lockFailed(){
      if(!requestingLock)return;
      requestingLock=false;
      beginKeyboardWalk();
    }
    async function requestWalk(e){
      if(!renderer || walking || requestingLock)return;
      if(!coastal && !park.closest('.concert-detail')){
        if(gaming)return;
        gaming=true;
        try{
          await window.walkGame({canvas,renderer,load,night:0,motion});
        }catch(error){
          console.error(error);
          message.textContent='漫游加载失败，请重新进入。';
        }finally{
          gaming=false;render();wake();enter.focus({preventScroll:true});
        }
        return;
      }
      const touch=e.pointerType==='touch' || (!e.pointerType && coarse.matches);
      if (park.closest('.concert-detail')) {
        if (touch) {
          beginWalk('panel-touch');
          message.textContent='使用方向按钮移动、转向和升降';
        } else {
          beginKeyboardWalk();
        }
        return;
      }
      if(touch){beginWalk('touch');return;}
      requestingLock=true;
      try { canvas.requestPointerLock()?.catch(lockFailed); }
      catch { lockFailed(); }
    }
    function look(dx,dy){cam.yaw+=dx*.0025;cam.pitch=Math.max(-1.35,Math.min(1.35,cam.pitch-dy*.0025));}
    const down = (...codes)=>codes.some(k=>keys.has(k)) ? 1 : 0;
    function advance(dt){
      const panel=park.dataset.input==='keyboard'||park.dataset.input==='panel-touch';
      const turn=down('ArrowRight')-down('ArrowLeft');
      if(panel)cam.yaw+=turn*dt*1.55;
      const side=panel ? down('KeyD')-down('KeyA') : down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
      const fwd=down('KeyW')-down('KeyS');
      const lift=down('ArrowUp')-down('ArrowDown');
      const stride=(down('ShiftLeft','ShiftRight')?15:8)*dt/(Math.hypot(side,fwd,lift)||1);
      const dz=lift*stride;
      const dx=(Math.sin(cam.yaw)*fwd+Math.cos(cam.yaw)*side)*stride;
      const dy=(Math.cos(cam.yaw)*fwd-Math.sin(cam.yaw)*side)*stride;
      const steps=Math.ceil(Math.hypot(dx,dy,dz)/.18);
      const dark=night();
      for(let i=0;i<steps;i++){
        const pos=cam.pos;
        const height=Math.max(groundEyeHeight,pos[2]+dz/steps);
        if(dz && !renderer.blocked(pos[0],pos[1],height,dark))pos[2]=height;
        if(dx && !renderer.blocked(pos[0]+dx/steps,pos[1],pos[2],dark))pos[0]+=dx/steps;
        if(dy && !renderer.blocked(pos[0],pos[1]+dy/steps,pos[2],dark))pos[1]+=dy/steps;
      }
    }
    function tick(now){
      frame=0;if(!renderer||!playing()||onHome())return;
      if(now-last>=30){
        const dt=Math.min((now-last)/1000,.09);last=now;
        if(cameraTransition)updateCamera(now);
        else if(walking)advance(dt);
        if(!motion.matches){
          time+=dt;
          if(!coastal && night())droneTime+=dt;
        }
        render();
      }
      if(!motion.matches||walking||cameraTransition)frame=requestAnimationFrame(tick);
    }
    function wake(){
      if(renderer && playing() && !frame){last=performance.now()-32;frame=requestAnimationFrame(tick);}
    }
    enter.addEventListener('click',requestWalk);
    document.addEventListener('pointerlockerror',lockFailed);
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===canvas){
        if(requestingLock){requestingLock=false;beginWalk('mouse');}
        else if(!walking)document.exitPointerLock();
      }else if(walking && park.dataset.input==='mouse')endWalk(true);
    });
    canvas.addEventListener('pointerdown',e=>{
      if(!walking || park.dataset.input!=='touch' || e.pointerType!=='touch')return;
      drag=e.pointerId;dragX=e.clientX;dragY=e.clientY;canvas.setPointerCapture(e.pointerId);
    });
    document.addEventListener('pointermove',e=>{
      if(!walking || cameraTransition)return;
      if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);
      else if(drag===e.pointerId){
        look(e.clientX-dragX,e.clientY-dragY);dragX=e.clientX;dragY=e.clientY;
      }
    });
    canvas.addEventListener('lostpointercapture',()=>{drag=null;});
    const moves=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','ShiftLeft','ShiftRight'];
    document.addEventListener('keydown',e=>{
      if(e.code==='Escape'&&(walking||requestingLock)){endWalk(true);return;}
      if(!walking||e.altKey||e.metaKey||e.ctrlKey||!moves.includes(e.code))return;
      keys.add(e.code);e.preventDefault();wake();
    });
    document.addEventListener('keyup',e=>keys.delete(e.code));
    const pad=park.querySelector('.park-pad');
    if(pad && !pad.querySelector('[data-move="ArrowLeft"]')){
      pad.insertAdjacentHTML('beforeend','<button type="button" data-move="ArrowLeft">左转</button><button type="button" data-move="ArrowRight">右转</button>');
    }
    for(const btn of park.querySelectorAll('[data-move]')){
      btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.move);wake();});
      btn.addEventListener('lostpointercapture',()=>keys.delete(btn.dataset.move));
    }
    function goToFilm(){
      endWalk();
      const top=document.querySelector(filmLink.hash).getBoundingClientRect().top+window.scrollY;
      window.scrollTo({top,behavior:motion.matches?'instant':'smooth'});
    }
    park.addEventListener('wheel',e=>{
      if(walking){e.preventDefault();return;}
      if(park.closest('.concert-detail')||e.ctrlKey||e.deltaY<=0||window.scrollY>2)return;
      e.preventDefault();goToFilm();
    },{passive:false});
    filmLink?.addEventListener('click',e=>{e.preventDefault();goToFilm();});
    park.addEventListener('concert-exit',()=>{endWalk();clearInput();});
    window.addEventListener('blur',()=>{endWalk();clearInput();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)endWalk();wake();});
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible && walking)endWalk();wake();
    }).observe(park);
    new MutationObserver(()=>{
      if(!night())droneTime=0;
      if(coastal && park.concertLook?.slot === 'haikou'){
        setCoastalView();
        if(!walking && !cameraTransition)Object.assign(cam,overview,{pos:[...overview.pos]});
      }
      if(visible)render();
    }).observe(shell,{attributes:true,attributeFilter:['data-theme']});
    new ResizeObserver(()=>{if(visible)render();}).observe(park);
    motion.addEventListener('change',wake);
    function fallback(){
      if(walking)endWalk();
      cancelAnimationFrame(frame);renderer=null;ready=false;park.classList.remove('is-ready');
      enter.hidden=true;if(coastal){message.textContent='当前显示场馆静态预览';return;}message.textContent='当前显示园区静态预览，可向下浏览演出视频。';
    }
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
    let percent=-1;
    function progress(value){
      if(value===percent)return;
      percent=value;
      message.textContent=value===100?'正在准备场景…':'正在载入园区 '+value+'%';
    }
    const scene=coastal?load('coastal.js'):
      load('game.js?v=wheel-focus').then(()=>window.loadWalkAssets(load,progress));
    Promise.all([load('renderer.js?v=seasons'),scene]).then(async([,data])=>{
      renderer=await window.createParkRenderer(canvas,coastal ? window.coastalPark :
        {source:'V14',nozzles:window.walkAssets.world.nozzles,towers:window.walkAssets.world.towers});
      if(coastal)delete window.coastalPark;
      else window.prepareWalk(renderer,data,park,render);
      ready=true;
      await syncView();
    }).catch(error=>{console.warn('Concert park preview:',error);fallback();});
  }
})();
