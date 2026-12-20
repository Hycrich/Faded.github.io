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
      show.clock=show.open=show.lift=show.style=0;show.drop.fill(0);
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
      if(name==='platform')return [0,0,show.height()];
      if(name==='column')return [0,0,show.height()];
      if(name==='halo')return [0,0,-show.drop[index]];
      return [0,0,0];
    };
    show.height=()=>smooth(show.lift)*9;
    return show;
  };

  // V14 kiosk rows plus the smaller red awnings along the camp approach.
  const huts=[[325,19,4,1.8],[94,273,8,4]];
  for(let i=0;i<15;i++)for(const x of [212,358])huts.push([x,-65+i*16,4.4,5.4]);
  for(const [x,y] of [[36,267],[49,267],[62,268],[15,296],[28,299],[41,302],[54,303],[18,329],[31,332],[44,334],[110,318],[122,324],[134,328],[87,354],[100,357],[113,358],[194,266],[207,266],[220,266],[172,322],[184,328],[196,334]])huts.push([x,y,5,3]);
  function nearby([x,y,z]){
    const d=(a,b)=>Math.hypot(x-a,y-b);
    const here=[];
    if(z<22&&d(0,43)<8.4)here.push('deck');
    if(z<39&&Math.abs(x)<52&&y>=119&&y<156)here.push('screen');
    if(z<80&&Math.abs(x)<105&&y>=-112&&y<161)here.push('stage');
    if(d(285,55)<33&&z<25)here.push('tree');
    if(d(68,458)<14&&z<8)here.push('camp');
    if(z<8&&huts.some(([a,b,w,h])=>Math.hypot(Math.max(0,Math.abs(x-a)-w),Math.max(0,Math.abs(y-b)-h))<8.5))here.push('hut');
    return here;
  }

  const places={
    stage:['主舞台',0,[0,77,4.5,0,.05]],
    deck:['延伸台中心',0,[0,43,5.3,0,.12]],
    screen:['主舞台大屏',0,[0,125,6,0,.28]],
    tree:['乌托邦神树',1,[285,29,.2,0,.19]],
    hut:['乌托邦小屋',1,[220,47,.2,-Math.PI/2,.015]],
    camp:['营地篝火',2,[68,448,.2,0,-.02]]
  };
  const actions={
    stage:[['ribbons','喷彩带'],['jets','喷水柱'],['sky','巨型烟花']],
    deck:[['curtain','喷水幕'],['rings','三环表演'],['lift','升降台上升']],
    screen:[['split','展开第九柱']],
    tree:[['sparks','环形烟火']],
    hut:[['shop','购买小吃'],['play','玩游戏']],
    camp:[['dance','绕篝火跳舞']]
  };
  const afterDark=['tree','camp','screen'];
  const shots={
    jets:[0,63,10,0,.12,8],rings:[0,19,10,0,.25,12],curtain:[0,14,10,0,.15,9],
    split:[0,110,10,0,.31,5.6],lift:[0,27,9,0,.13,5],
    sky:[0,-47,37,0,.28,13],sparks:[285,9,6,0,.18,8]
  };
  window.parkActions=({dialog,canvas,world,on,travel,reset,stopFlight,nightMode,keys,camera})=>{
    const show=world.show;
    const host=document.createElement('div');
    host.className='walk-actions';
    host.innerHTML=`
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
    const hut=get('dialog'),content=get('.hut-body');
    let active=[],last='',shot=null,dance=null,signature='',ticket=0;
    const text=(id,title)=>id==='lift'&&show.raising?'下降回台面':
      id==='split'&&show.opening?'合拢大屏':id==='dance'&&dance?'结束跳舞':title;
    function buttons(place){
      return actions[place].map(([id,title])=>'<button data-action="'+id+'">'+text(id,title)+'</button>').join('');
    }
    function expand(open){
      menu.hidden=!open;toggle.hidden=open;toggle.setAttribute('aria-expanded',String(open));
      if(open){near.hidden=true;menu.querySelector('header button').focus({preventScroll:true});}
      else canvas.focus({preventScroll:true});
    }
    function render(){
      active=nearby(world.pos);
      const state=[active.join(),world.night,show.raising,show.opening,!!dance,world.seat].join('/');
      if(signature!==state){
        signature=state;
        list.innerHTML=Object.entries(places).map(([key,[name]])=>{
          const local=active.includes(key)&&world.seat<0;
          const dark=afterDark.includes(key)&&!world.night;
          return '<div><button data-place="'+key+'">'+name+'<small>'+(dark?'夜晚 · ': '')+(local?'附近':'前往 ›')+'</small></button>'+
            '<div>'+buttons(key)+'</div></div>';
        }).join('');
      }
      const idle=world.speed<.09&&!world.goal&&world.seat<0&&menu.hidden&&!hut.open&&!shot;
      const visible=idle?active.filter(k=>world.night||!afterDark.includes(k)):[];
      const sig=visible.join()+show.raising+show.opening+!!dance;
      near.hidden=!visible.length;
      if(last!==sig){near.innerHTML=visible.map(buttons).join('');last=sig;}
    }
    function visit(key){
      cancel();
      const [,site,pos]=places[key];
      if(afterDark.includes(key)&&!world.night)nightMode();
      travel(site,pos);
      camera.pitch=pos[4];
    }
    function perform(id){
      const key=Object.keys(actions).find(k=>actions[k].some(a=>a[0]===id));
      if(!nearby(world.pos).includes(key)||world.seat>=0)visit(key);
      if(afterDark.includes(key)&&!world.night)nightMode();
      reset();stopFlight();
      if(id!=='dance')cancel();
      if(id==='shop'||id==='play'){openHut(id);return;}
      if(id==='lift'){
        show.raising=!show.raising;
        world.pos=[0,43,5.33+show.height()];
      }else if(id==='split'){
        if(world.pos[1]>131||Math.abs(world.pos[0])>4)visit('screen');
        show.opening=!show.opening;
      }else if(id==='dance'){
        if(dance){cancel();return;}
        dance={start:show.clock};
      }else show.fire(id);
      shot=shots[id]?{frame:shots[id],start:show.clock}:null;
    }
    function cancel(){
      dance=null;shot=null;world.dancing=false;
    }
    function update(dt){
      const old=show.height();
      show.tick(dt,world.night);
      const [x,y,z]=world.pos;
      if(Math.hypot(x,y-43)<2.15&&Math.abs(z-old-5.33)<.2)world.pos[2]=5.33+show.height();
      if((!world.night&&dance)||world.seat>=0||world.goal||keys.size)cancel();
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
      if(b.dataset.place)visit(b.dataset.place);else perform(b.dataset.action);
    });
    on(dialog,'pointerdown',e=>{if(!host.contains(e.target)){if(!menu.hidden)expand(false);cancel();}});
    on(hut.querySelector('header button'),'click',()=>hut.close());
    on(hut,'close',()=>{reset();canvas.focus();});
    function openHut(id){
      get('strong').textContent=id==='shop'?'火星小食铺':'星光翻翻乐';
      if(id==='shop'){
        const foods=[['炭烤鱿鱼',12],['星球冰饮',8],['向日葵饼干',6]];
        const counts=[0,0,0];
        content.innerHTML='<p>体验点单 · 仅使用虚拟星币</p>'+foods.map(([name,cost],i)=>
          '<div class="food-row"><span>'+name+'<small>'+cost+' 星币</small></span><button data-minus="'+i+'" aria-label="减少'+name+'">−</button><b>0</b><button data-plus="'+i+'" aria-label="增加'+name+'">+</button></div>').join('')+
          '<button class="hut-confirm" disabled>请选择小吃</button>';
        const pay=get('.hut-confirm');
        content.onclick=e=>{
          const {minus,plus}=e.target.dataset,i=minus??plus;
          if(i!=null){
            counts[i]=Math.max(0,Math.min(9,counts[i]+(plus!=null?1:-1)));
            e.target.parentNode.querySelector('b').textContent=counts[i];
            const total=counts.reduce((s,n,j)=>s+n*foods[j][1],0);
            pay.disabled=!total;pay.textContent=total?'确认购买 · '+total+' 星币':'请选择小吃';
          }else if(e.target===pay){
            content.innerHTML='<p>取餐号 M'+String(++ticket).padStart(3,'0')+'</p><h3>小吃已备好</h3>'+
              foods.map(([name],j)=>counts[j]?'<p>'+name+' × '+counts[j]+'</p>':'').join('')+'<button class="hut-confirm">继续点单</button>';
            content.onclick=e=>{if(e.target.matches('button'))openHut(id);};
          }
        };
      }else{
        const deck=Array.from('★☾♫✿◆☀'.repeat(2));
        for(let i=11;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
        content.innerHTML='<p>翻出六对相同的符号</p><div class="memory">'+deck.map((s,i)=>'<button aria-label="第'+(i+1)+'张牌" data-card="'+i+'">?</button>').join('')+'</div><button class="hut-confirm">重新开始</button>';
        let pair=[],moves=0,score=0;
        content.onclick=e=>{
          if(e.target.matches('.hut-confirm')){openHut(id);return;}
          const b=e.target;
          if(!b.matches('[data-card]')||b.disabled||pair.length===2)return;
          b.disabled=true;b.textContent=deck[b.dataset.card];pair.push(b);
          if(pair.length===2){
            moves++;
            if(pair[0].textContent===pair[1].textContent){score++;pair=[];}
            else setTimeout(()=>{pair.forEach(k=>{k.disabled=false;k.textContent='?';});pair=[];},680);
            get('.hut-body p').textContent=(score===6?'配对成功！':score+' / 6 对')+' · '+moves+' 次翻牌';
          }
        };
      }
      if(!hut.open)hut.showModal();
    }
    return {update,cameraForShow,cancel,modal:hut,closeMenu:()=>{
      if(menu.hidden)return false;expand(false);return true;
    },dispose(){cancel();show.reset();host.remove();}};
  };
})();
