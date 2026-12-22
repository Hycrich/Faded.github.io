import {joinRoom,getRelaySockets} from './trystero.js';

const places=['主舞台','乌托邦','火星营地','摩天轮'];
const gestures=['','👋 你好呀','🫶 比心','🏆 天霸'];
const crowdLimit=12;
const round=n=>Math.round(n*100)/100;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

// Only send bounded numeric game state. All strings, labels and assets are local.
function valid(data,count,cabins){
  if(!Array.isArray(data)||![9,10].includes(data.length)||!data.every(Number.isFinite))return false;
  if(data.length===10&&(data[6]!==3||!Number.isInteger(data[9])||data[9]<0||data[9]>=cabins))return false;
  const [x,y,z,angle,speed,id,site,gesture,serial]=data;
  if(gesture===3&&(!championPose.eligible(id)||data.length!==9))return false;
  return x>=-345&&x<=490&&y>=-385&&y<=610&&z>=0&&z<=185&&Math.abs(angle)<=6.29&&
    speed>=0&&speed<=1&&Number.isInteger(id)&&id>=1&&id<=count&&
    Number.isInteger(site)&&site>=0&&site<places.length&&
    Number.isInteger(gesture)&&gesture>=0&&gesture<gestures.length&&Number.isSafeInteger(serial);
}

export function joinPark({dialog,world,meet,on,online,thumbnail,names,model,site}){
  const room=joinRoom({
    appId:'hycrich.github.io/Faded.github.io/park',identity:'none',
    maxUsers:crowdLimit,maxReceiveBytes:4096,
    relayConfig:{urls:['wss://relay.nostr.net','wss://relay.ditto.pub','wss://relay.primal.net'],redundancy:3}
  },'sunflower-v1');
  const action=room.makeAction('pose');
  const peers=world.peers;
  const panel=document.createElement('div');
  panel.className='walk-company';
  panel.innerHTML=`
    <div class="company-tools">
      <button class="company-count" aria-expanded="false" aria-controls="company-list">连接中</button>
      <button data-say="1" aria-label="挥手打招呼" title="挥手">👋</button>
      <button data-say="2" aria-label="比心" title="比心">🫶</button>
    </div>
    <section id="company-list" hidden>
      <header>一起漫游 <span></span></header>
      <div class="company-rows"></div>
      <p role="status"></p>
      <button class="company-leave">切换到单人漫游</button>
    </section>`;
  const labels=document.createElement('div');
  labels.className='company-labels';
  const mine=document.createElement('span');
  mine.hidden=true;
  labels.append(mine);
  dialog.append(labels,panel);
  const find=s=>panel.querySelector(s);
  const count=find('.company-count'),list=find('section'),hint=find('p');
  const born=performance.now();
  let self='',closed=false,ready=false,busy=false,serial=0,last='',sent=0,failed=false;
  room.getSelf().then(({peerId})=>{
    self=peerId;
    find('header span').textContent='我 · '+self.slice(-4);
  }).catch(()=>{failed=true;});
  const connected=()=>Object.values(getRelaySockets()).some(socket=>socket.readyState===1);
  function refresh(){
    const waiting=performance.now()-born<10000&&!failed;
    const signal=connected();
    count.textContent=peers.size||signal?'同行 '+(peers.size+1):waiting?'连接中':'未连接';
    count.classList.toggle('linked',!!peers.size||signal);
    hint.textContent=peers.size?'点击头像，前往同伴身边':signal?'等待其他火星人加入…':
      waiting?'正在寻找同伴…':'暂时无法连接，可继续单人漫游';
    for(const peer of peers.values()){
      const riding=peer.seat>=0;
      peer.row.querySelector('i').textContent=riding?'去湖畔':'会合';
      peer.row.querySelector('small').textContent=(riding?'乘坐中':places[peer.site])+' · '+Math.round(distance(world.pos,peer.pos))+' 米';
    }
  }
  function expand(value){
    list.hidden=!value;count.setAttribute('aria-expanded',String(value));
    if(value)refresh();
  }
  on(count,'click',()=>expand(list.hidden));
  on(dialog,'pointerdown',e=>{if(!panel.contains(e.target))expand(false);});
  on(dialog,'keydown',e=>{
    if(e.key==='Escape'&&!list.hidden){e.preventDefault();expand(false);count.focus();}
  });
  function remove(id){
    const p=peers.get(id);
    if(!p)return;
    p.label.remove();p.row.remove();peers.delete(id);
    world.releaseUnused();refresh();
  }
  function add(id,pos){
    const row=document.createElement('button'),label=document.createElement('span');
    row.innerHTML='<img alt=""><span><b></b><small></small></span><i>会合</i>';
    label.hidden=true;labels.append(label);
    const p={pos:[...pos],phase:0,speed:0,label,row,serial:0};
    peers.set(id,p);
    row.onclick=()=>{
      if(meet(p))expand(false);
      else hint.textContent='同伴身边没有空位，请稍后再试';
    };
    find('.company-rows').append(row);
    return p;
  }
  function receive(data,{peerId:id}){
    if(closed||id===self||!valid(data,names.length,world.wheel.cabins))return;
    const now=performance.now(),[x,y,z,heading,speed,actor,area,say,sequence]=data;
    let p=peers.get(id);
    if((!p&&peers.size>=crowdLimit-1)||(p&&now-p.seen<25))return;
    const target=[x,y,z];
    const arrived=!p||p.site!==area||distance(target,p.target)>12;
    if(!p)p=add(id,target);
    if(arrived){p.pos=[...target];p.heading=heading;p.checkSight=0;}
    Object.assign(p,{target,angle:heading,moving:speed,site:area,seen:now,seat:data[9]??-1});
    if(p.actor!==actor&&(!p.actor||now-p.changed>900)){
      p.actor=actor;p.changed=now;
      p.name=names[actor-1]+' · '+id.slice(-4);
      p.row.querySelector('img').src=thumbnail(actor);
      p.row.querySelector('b').textContent=p.name;
      p.row.setAttribute('aria-label','前往 '+p.name+' 身边');
      Promise.resolve(model(actor)).then(()=>world.releaseUnused()).catch(()=>{p.actor=null;});
      refresh();
    }
    if(say!==3)p.cupStart=null;
    if(say&&p.serial!==sequence){
      if(say===3)p.cupStart=now;
      p.serial=sequence;p.say=say;p.since=now;
    }
  }
  function send(force=false){
    if(closed||!ready||!world.actor||busy||!Object.keys(room.getPeers()).length)return;
    const now=performance.now();
    const lifting=world.cupStart!=null&&championPose.eligible(world.actor)&&world.seat<0;
    const gesture=lifting?3:now-world.since<2300?world.say:0;
    const state=[...world.pos.map(round),round(world.heading%(2*Math.PI)),round(world.speed),
      world.actor,site(),gesture,lifting?Math.round(world.cupStart)+1000000:serial];
    if(world.seat>=0)state.push(world.seat);
    const key=state.join();
    if(!force&&last===key&&now-sent<1800)return;
    last=key;sent=now;busy=true;
    action.send(state).catch(()=>{last='';}).finally(()=>{busy=false;});
  }
  action.onMessage(receive);
  room.onPeerJoin(()=>send(true));
  room.onPeerLeave(({peerId})=>remove(peerId));
  room.onError(()=>{failed=true;});
  for(const btn of panel.querySelectorAll('[data-say]'))on(btn,'click',()=>{
    const now=performance.now();
    if(now-world.since<700)return;
    world.since=now;world.say=+btn.dataset.say;
    serial++;send(true);expand(false);
  });
  const network=setInterval(()=>send(),90);
  const cleanup=setInterval(()=>{
    const now=performance.now();
    for(const [id,p] of peers)if(now-p.seen>12000)remove(id);
    refresh();
  },1000);
  function animate(p,now){
    const elapsed=(now-p.since)/1000;
    const active=p.say!==3&&elapsed<2.3;
    p.wave=active&&p.say===1?Math.min(1,elapsed*5,(2.3-elapsed)*5)*(2.45+.51*Math.sin(elapsed*12)):0;
    return active?gestures[p.say]:'';
  }
  // Project each label with the same camera basis and focal length as the WebGL scene.
  function update(cam,dt){
    if(closed)return;
    ready=true;
    const now=performance.now();
    const w=dialog.clientWidth,h=dialog.clientHeight;
    const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),a=Math.sin(cam.pitch),b=Math.cos(cam.pitch);
    function project(label,p,text,peer){
      const x=p[0]-cam.pos[0],y=p[1]-cam.pos[1],z=p[2]+2.1-cam.pos[2];
      const front=x*s+y*c,d=front*b+z*a;
      const scale=.69*h*cam.zoom/d;
      const left=w*.5+(x*c-y*s)*scale,top=h*.5-(z*b-front*a)*scale;
      label.hidden=!text||d<.5||d>42||left<0||left>w||top<0||top>h;
      if(label.hidden)return;
      if(peer){
        if(now>=peer.checkSight){
          const range=Math.hypot(x,y,z);
          peer.obscured=world.ray(cam.pos,[x/range,y/range,z/range],range)<range-.25;
          peer.checkSight=now+200;
        }
        if(peer.obscured){label.hidden=true;return;}
      }
      if(label.textContent!==text)label.textContent=text;
      label.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-100%)';
    }
    const speech=animate(world,now);
    if(world.first)project(mine,[cam.pos[0]+s*b*4,cam.pos[1]+c*b*4,cam.pos[2]+a*4-1.65],speech);
    else project(mine,world.pos,speech);
    const t=1-Math.exp(-dt*15);
    for(const [id,p] of peers){
      if(p.seat>=0)p.pos=world.seatPosition(p.seat);
      else for(let i=0;i<3;i++)p.pos[i]+=(p.target[i]-p.pos[i])*t;
      const turn=p.angle-p.heading;
      p.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*t;
      p.speed+=((now-p.seen<500?p.moving:0)-p.speed)*t;
      p.phase+=dt*12;
      if(world.seat<0&&p.seat<0&&self>id&&distance(world.pos,p.pos)<.55&&!world.goal&&world.speed<.05&&p.speed<.05)meet(p,true);
      const greeting=animate(p,now);
      project(p.label,p.pos,greeting||p.name,p);
    }
  }
  function close(){
    if(closed)return;
    closed=true;clearInterval(network);clearInterval(cleanup);
    panel.remove();labels.remove();peers.clear();
    world.wave=world.say=0;world.since=undefined;
    world.releaseUnused();
    room.leave().catch(()=>{});
  }
  on(find('.company-leave'),'click',()=>{online.checked=false;close();});
  return {update,close};
}
