(() => {
  const tau=2*Math.PI;
  const clamp=t=>Math.max(0,Math.min(1,t));
  function smooth(t){t=clamp(t);return t*t*(3-2*t);}
  // Moving parts share transforms between the renderer, picking and walking.
  window.createStageShow=()=>{
    const show={clock:0,open:0,opening:false,lift:0,raising:false,drop:[0,0,0],style:0};
    const cues=new Map();
    show.reset=()=>{
      cues.clear();show.opening=show.raising=false;
      show.award=null;show.clock=show.open=show.lift=show.style=0;show.drop.fill(0);
    };
    show.fire=name=>{
      cues.set(name,show.clock);
      if(name==='ribbons')show.style=(show.style+1)%3;
    };
    show.age=name=>cues.has(name)?show.clock-cues.get(name):Infinity;
    show.tick=(dt,night)=>{
      show.clock+=dt;
      if(!night){
        show.opening=false;show.open=0;cues.delete('sparks');
      }
      show.open=clamp(show.open+(show.opening?dt:-dt)/5);
      show.lift=clamp(show.lift+(show.raising?dt:-dt)/4);
      for(let i=0;i<3;i++){
        const t=show.age('rings')-.62*i;
        show.drop[i]=(15.4-2*i)*(smooth(t/3.6)-smooth((t-7)/3.6));
      }
    };
    show.offset=(name,index)=>{
      const p=show.open,split=smooth(p/.56)*4.3,roll=6.08*smooth((p-.33)/.44);
      if(name==='west'||name==='east')return [name==='west'?-split:split,0,0];
      if(name==='mast')return [0,-roll,0];
      if(name==='landing'||name==='tread'){
        if(p<=.33)return null;
        const fold=1-smooth((p-.56)/.44);
        const steps=name==='tread'?29-index:0;
        return [0,6.08-roll+steps*.27*fold,steps*.26*fold];
      }
      if(name==='trophy'||name==='cupLift'){
        if(show.award==null)return null;
        const {deck,piston,lift}=championPose.timing(show.award);
        return [0,0,deck+piston+(name==='trophy' ? .77+lift : 0)];
      }
      if(name==='platform')return [0,0,show.height()];
      if(name==='column')return [0,0,show.height()];
      if(name==='halo')return [0,0,-show.drop[index]];
      return [0,0,0];
    };
    show.height=()=>show.award==null?smooth(show.lift)*9:championPose.timing(show.award).deck;
    return show;
  };

  function nearby([x,y,z],stall){
    const d=(a,b)=>Math.hypot(x-a,y-b);
    const here=[];
    if(z<22&&d(0,43)<8.4)here.push('deck');
    if(z<39&&Math.abs(x)<52&&y>=119&&y<156)here.push('screen');
    if(z<80&&Math.abs(x)<105&&y>=-112&&y<161)here.push('stage');
    if(d(285,55)<33&&z<25)here.push('tree');
    if(d(68,458)<14&&z<8)here.push('camp');
    if(stall)here.push('hut');
    return here;
  }

  const places={
    stage:['主舞台',0,[0,77,4.5,0,.05]],
    deck:['延伸台中心',0,[0,39.6,5.33,0,-.19]],
    screen:['主舞台大屏',0,[0,125,6,0,.28]],
    tree:['乌托邦神树',1,[285,29,.2,0,.19]],
    hut:['乌托邦小屋',1],
    camp:['营地篝火',2,[68,448,.2,0,-.02]]
  };
  const actions={
    stage:[['ribbons','喷彩带'],['jets','喷水柱'],['sky','巨型烟花']],
    deck:[['curtain','喷水幕'],['rings','三环表演']],
    screen:[['split','展开第九柱']],
    tree:[['sparks','环形烟火']],
    hut:[['guide','小屋导览']],
    camp:[['dance','绕篝火跳舞']]
  };
  const afterDark=['tree','camp','screen'];
  const shots={
    jets:[0,63,10,0,.12,8],rings:[0,19,10,0,.25,12],curtain:[0,14,10,0,.15,9],
    split:[0,110,10,0,.31,5.6],
    sky:[0,-47,37,0,.28,13],sparks:[285,9,6,0,.18,8]
  };
  window.parkActions=({loadTeam,dialog,canvas,world,on,travel,reset,stopFlight,grounded,nightMode,keys,camera})=>{
    const show=world.show;
    const host=document.createElement('div');
    host.className='walk-actions';
    host.innerHTML=`
      <button hidden class="cup-action" data-action="cup">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v4c0 5-3 8-6 8s-6-3-6-8zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-4 1h8"/></svg>
        <span>举起奖杯</span></button>
      <button class="action-toggle" aria-controls="action-menu" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 1V7M16 4H22M19 16V22M16 19H22"/></svg>互动</button>
      <section id="action-menu" hidden><header>园区互动<button aria-label="收起互动菜单">×</button></header>
        <div class="action-list"></div></section>
      <div class="action-near" hidden></div>
      <dialog aria-label="乌托邦小屋" class="hut-page">
        <header><strong></strong><button aria-label="关闭小屋">×</button></header><div class="hut-body"></div>
      </dialog>`;
    dialog.append(host);
    const get=s=>host.querySelector(s);
    const toggle=get('.action-toggle'),menu=get('section'),list=get('.action-list'),near=get('.action-near');
    const cup=get('.cup-action'),label=cup.querySelector('span');
    let loading=null,rideStart=null;
    // The surrounding extension stage is much wider than the moving disc.
    function aboard(){
      const [x,y,z]=world.pos;
      return world.seat<0&&grounded()&&Math.hypot(x,y-43)<=2.11&&Math.abs(z-5.33-show.height())<.065;
    }
    const canLift=()=>aboard()&&championPose.eligible(world.actor)&&show.lift===0&&!show.raising;
    const canRide=()=>aboard()&&!championPose.eligible(world.actor)&&show.award==null;
    const hut=get('dialog');
    const market=parkMarket.create(hut,s=>{
      cancel();reset();travel(1,s.spot);
    });
    let active=[],last='',shot=null,dance=null,signature='',stall=null;
    const text=(id,title)=>id==='lift'&&show.raising?'下降回台面':
      id==='split'&&show.opening?'合拢大屏':id==='dance'&&dance?'结束跳舞':title;
    function buttons(place,local=false){
      if(place==='hut'&&stall&&local){
        return '<button data-action="enter" class="stall-enter" style="--shop:'+stall.color+'"><small>'+
          stall.name+' <span>'+stall.label+'</span></small><b>'+stall.special+'</b>'+stall.verb+' ›</button>';
      }
      return actions[place].map(([id,title])=>'<button data-action="'+id+'">'+text(id,title)+'</button>').join('');
    }
    function expand(open){
      menu.hidden=!open;toggle.hidden=open;toggle.setAttribute('aria-expanded',String(open));
      if(open){near.hidden=true;menu.querySelector('header button').focus({preventScroll:true});}
      else canvas.focus({preventScroll:true});
    }
    function render(){
      stall=parkMarket.nearest(world.pos);
      active=nearby(world.pos,stall);
      const holding=world.cupStart!=null;
      cup.hidden=!canLift()||!menu.hidden||hut.open;
      const title=loading?'队员入场中…':holding?'放下奖杯':'举起奖杯';
      if(label.textContent!==title)label.textContent=title;
      const ride=canRide()?'<button data-action="lift">'+text('lift','升降台上升')+'</button>':'';
      const state=[canLift(),ride,title,active.join(),world.night,show.raising,show.opening,!!dance,world.seat].join('/');
      if(signature!==state){
        signature=state;
        const team=canLift()?'<div><b>天霸专属</b> <button data-action="cup">'+title+'</button></div>':'';
        const lift=ride?'<div><b>中央升降台</b> '+ride+'</div>':'';
        list.innerHTML=team+lift+Object.entries(places).map(([key,[name]])=>{
          const local=active.includes(key)&&world.seat<0;
          const dark=afterDark.includes(key)&&!world.night;
          return '<div><button data-place="'+key+'">'+name+'<small>'+(dark?'夜晚 · ': '')+(local?'附近':'前往 ›')+'</small></button>'+
            '<div>'+buttons(key)+'</div></div>';
        }).join('');
      }
      const idle=!holding&&world.speed<.09&&!world.goal&&world.seat<0&&menu.hidden&&!hut.open&&!shot;
      const visible=idle&&!aboard()?active.filter(k=>world.night||!afterDark.includes(k)):[];
      const localRide=idle?ride:'';
      const sig=[visible.join(),localRide,show.opening,!!dance,stall?.id].join('/');
      near.hidden=!visible.length&&!localRide;
      if(last!==sig){near.innerHTML=localRide||visible.map(place=>buttons(place,true)).join('');last=sig;}
    }
    function visit(key){
      cancel();
      const [,site,pos=parkMarket.stalls[7].spot]=places[key];
      if(afterDark.includes(key)&&!world.night)nightMode();
      travel(site,pos);
      camera.pitch=pos[4];
    }
    async function perform(id){
      if(id==='lift'){
        if(!canRide())return;
        reset();cancel();
        show.raising=!show.raising;
        rideStart=show.raising?show.clock:null;
        render();return;
      }
      if(id==='cup'){
        if(!canLift())return;
        const starting=world.cupStart==null&&!loading;
        cancel();reset();
        if(starting){
          const ticket=loading={actor:world.actor};
          render();
          try{await loadTeam();}
          catch(error){
            if(loading===ticket){
              loading=null;
              dialog.querySelector('.walk-status').textContent='队员加载失败，请重新举杯';
              render();
            }
            return;
          }
          if(loading!==ticket||ticket.actor!==world.actor||!canLift()){
            if(loading===ticket)loading=null;
            if(!loading)world.releaseUnused();
            return;
          }
          loading=null;
          dialog.querySelector('.walk-status').textContent='';
          const {x,y,heading}=championPose.mark(0);
          world.pos=[x,y,5.33];world.heading=heading;
          world.cupStart=performance.now();show.award=0;

          world.speed=0;world.wave=0;world.say=0;
        }
        render();return;
      }
      if(loading||world.cupStart!=null)cancel();
      if(id==='guide'||id==='enter'){
        const current=parkMarket.nearest(world.pos);
        cancel();reset();
        if(id==='guide')market.guide(current);
        else if(current)market.open(current);
        return;
      }
      const key=Object.keys(actions).find(k=>actions[k].some(a=>a[0]===id));
      if(!active.includes(key)||world.seat>=0)visit(key);
      if(afterDark.includes(key)&&!world.night)nightMode();
      reset();stopFlight();
      if(id!=='dance')cancel();
      if(id==='split'){
        if(world.pos[1]>131||Math.abs(world.pos[0])>4)visit('screen');
        show.opening=!show.opening;
      }else if(id==='dance'){
        if(dance){cancel();return;}
        dance={start:show.clock};
      }else show.fire(id);
      shot=shots[id]?{frame:shots[id],start:show.clock}:null;
    }
    function cancel(){
      loading=null;
      if(world.cupStart!=null){
        world.cupStart=null;show.award=null;
        if(Math.hypot(world.pos[0],world.pos[1]-43)<2.11)world.pos[2]=5.33;
        world.releaseUnused();
      }
      dance=null;shot=null;world.dancing=false;
    }
    function update(dt){
      const rider=aboard();
      if(loading&&(!canLift()||loading.actor!==world.actor))loading=null;
      // Return the platform if a rider walks off, changes role or travels away.
      if(show.raising&&(!canRide()||show.clock-rideStart>=7))show.raising=false;
      show.tick(dt,world.night);
      const riding=show.lift>0||show.raising;
      const winner=riding?null:world.cupStart!=null?world:[...world.peers.values()].find(p=>
        p.cupStart!=null&&championPose.eligible(p.actor)&&Math.hypot(p.pos[0],p.pos[1]-43)<2);
      const elapsed=winner?(performance.now()-winner.cupStart)/1000:Infinity;
      show.award=elapsed<championPose.seconds?elapsed:null;
      if(rider)world.pos[2]=5.33+show.height();
      if((!world.night&&dance)||world.seat>=0||world.goal||keys.size)cancel();
      if(world.cupStart!=null&&(!canLift()||performance.now()-world.cupStart>=championPose.seconds*1000))cancel();
      if(shot&&show.clock-shot.start>=shot.frame[5])shot=null;
      if(dance){
        const t=clamp((show.clock-dance.start)/12),a=t*tau;
        world.pos=[68+3.6*Math.sin(a),458-3.6*Math.cos(a),.1+.16*Math.abs(Math.sin(a*12))];
        world.heading=Math.PI/2-a+.64*Math.sin(a*8);
        world.phase=a*12;world.speed=1;world.dancing=true;
        if(t===1){cancel();stopFlight();}
      }
      render();
    }
    function cameraForShow(){
      if(world.cupStart!=null){
        world.first=false;
        return championPose.shot(show.award??0,canvas.clientWidth/canvas.clientHeight);
      }
      if(show.lift>0&&aboard()){
        world.first=false;
        const zoom=Math.min(1,canvas.clientWidth/canvas.clientHeight*.81);
        return {pos:[0,34,9.5+show.height()],yaw:0,pitch:-.34,zoom,distance:9};
      }
      if(dance&&!world.first)return {pos:[68,446,5.1],yaw:0,pitch:-.27,
        zoom:Math.min(1.08,1.74*canvas.clientWidth/canvas.clientHeight),distance:12};
      if(!shot||world.first)return camera;
      const [x,y,z,yaw,pitch]=shot.frame;
      return {pos:[x,y,z],yaw,pitch,zoom:Math.min(1,.74*canvas.clientWidth/canvas.clientHeight),distance:18};
    }
    on(dialog,'keydown',e=>{
      if(!menu.hidden&&/^(Key[WASD]|Arrow)/.test(e.code))expand(false);
    });
    on(toggle,'click',()=>expand(true));
    on(get('section header button'),'click',()=>expand(false));
    on(host,'click',e=>{
      const b=e.target.closest('[data-place],[data-action]');
      if(!b)return;
      expand(false);
      if(b.dataset.place==='hut'&&stall)perform('enter');
      else if(b.dataset.place)visit(b.dataset.place);
      else perform(b.dataset.action);
    });
    on(dialog,'pointerdown',e=>{if(!host.contains(e.target)){if(!menu.hidden)expand(false);cancel();}});
    on(hut.querySelector('header button'),'click',()=>hut.close());
    on(hut,'close',()=>{
      // A queued close can arrive after the next shop has already opened.
      if(hut.open)return;
      market.clear();reset();canvas.focus();
    });
    return {update,cameraForShow,cancel,modal:hut,closeMenu:()=>{
      if(loading||world.cupStart!=null){cancel();return true;}
      if(menu.hidden)return false;expand(false);return true;
    },dispose(){market.clear();cancel();show.reset();host.remove();}};
  };
})();
