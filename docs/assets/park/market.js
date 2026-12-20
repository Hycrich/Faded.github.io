// The six fascia signs repeat in this order in both rows and again on the hill.
// Keep a separate identity for every counter, including those with the same sign.
window.parkMarket=(()=>{
  const names=['MARS BEER','火星特饮','火星咖啡','向阳花屋','火星来信','火星快递站','风之海','火星烧烤局'];
  const verbs=['选麦饮','调特饮','点咖啡','扎花束','写明信片','玩游戏','点小吃','选烤串'];
  const hues=['#ffd172','#7fe4d3','#f2bb92','#ffadbd','#a8d7ff','#cab3ff','#8fe2ff','#ffab75'];
  const specials=[
    ['橙皮小麦','青苹果麦饮','海盐柠檬麦饮','黑莓麦芽','白桃小麦','蜂蜜琥珀麦饮','桂花小麦','百香果麦饮','烤焦糖黑麦','菠萝小麦'],
    ['落日橙冰','青提薄荷苏打','杨梅荔枝饮','山楂气泡水','桃桃乌龙','蓝莓星云冰','柚子茉莉茶','西瓜冰沙','青柠椰椰','玫瑰莓果茶'],
    ['日出美式','海盐拿铁','橘皮摩卡','焦糖玛奇朵','椰香拿铁','桂花澳白','榛果拿铁','黑糖燕麦咖啡','抹茶拿铁','星空阿芙佳朵'],
    ['向日葵','粉玫瑰','蓝雏菊','橙色波斯菊','白山茶','紫菀','金盏花','红色康乃馨'],
    ['写给第一次来火星的自己','写给陪你看演出的人','写给今晚的月亮','写给明年再见的我们','写给山顶的风','写给远方的朋友','写给十年后的自己'],
    ['月球邮包配对','星轨分拣','神树灯光接力','花田邮包配对','倒序发车','营地灯光接力','乐器邮包配对'],
    ['海盐鳕鱼堡'],['炭烤鱿鱼']
  ];
  const blooms=['#ffca36','#ff88ad','#8fbdff','#ff8554','#fff9ed','#c6a3ff','#ffad29','#ff5b70'];
  const pairings=[
    ['烤玉米片','椒盐薯角','柠香鸡翅','芝士玉米脆','黄桃干','蜂蜜烤花生','桂花米糕','香辣腰果','黑麦脆片','菠萝干'],
    ['椰果','芦荟粒','荔枝冻','山楂球','白桃冻','蓝莓果粒','茶冻','西瓜丁','椰奶冻','玫瑰冻'],
    ['黄油可颂','海盐曲奇','橙香布朗尼','焦糖布丁','椰蓉球','桂花蛋糕','榛果挞','燕麦棒','抹茶卷','提拉米苏']
  ];
  const stalls=[];
  const serial=names.map(()=>0);
  function add(type,area,no,x,y,angle=0){
    const n=serial[type]++,id=stalls.length;
    const label=area+(no?' '+String(no).padStart(2,'0')+' 号':'');
    const dx=Math.sin(angle),dy=-Math.cos(angle);
    const dist=type===6?6:8;
    const spot=type===7?[x+3,y-dist,.35,-.24,.19]:[x+dist*dx,y+dist*dy,.28,-angle,.015];
    stalls.push({id,type,n,x,y,dx,dy,label,name:names[type],verb:verbs[type],color:hues[type],
      special:specials[type][n],spot});
  }
  for(const side of [-1,1])for(let j=0;j<15;j++)
    add(j%6,side<0?'西街':'东街',j+1,285+side*73,-65+16*j,-side*Math.PI/2);
  const hillside=[
    [36,267,-.15],[49,267,-.09],[62,268,-.04],[15,296,.16],[28,299,.15],[41,302,.16],[54,303,.12],
    [18,329,.19],[31,332,.14],[44,334,.08],[110,318,-.29],[122,324,-.24],[134,328,-.12],
    [87,354,-.25],[100,357,-.16],[113,358,.04],[194,266,-.04],[207,266,.02],[220,266,.04],
    [172,322,.29],[184,328,.36],[196,334,.35]
  ];
  hillside.forEach((pad,i)=>add(i%6,'山路草地',i+1,...pad));
  add(6,'复古餐车',0,325,19);
  add(7,'山路草地',0,94,273);

  // Measure in the rotated frame of the storefront. The nearest counter wins
  // at the edge of overlapping approach areas, regardless of array order.
  function nearest([x,y,z]){
    if(z>7)return null;
    let best=null,min=Infinity;
    for(const s of stalls){
      const u=x-s.x,v=y-s.y;
      const across=Math.abs(u*s.dy-v*s.dx),depth=u*s.dx+v*s.dy;
      const big=s.type===7;
      if(across>(big?15:7.5)||depth< -4||depth>(big?15:12))continue;
      const score=across*across+(depth-3)**2;
      if(score<min){min=score;best=s;}
    }
    return best;
  }

  function flower(x,y,r,color){
    let petals='';
    for(let i=0;i<12;i++)petals+=`<ellipse cy="-6" rx="2.15" ry="4.5" fill="${color}" transform="rotate(${30*i})"/>`;
    return `<g transform="translate(${x} ${y}) scale(${r/10})">${petals}<circle r="3.5" fill="#803a26"/><circle r="2" fill="#f5ad4d"/></g>`;
  }
  function art(type,n){
    const items=[
      '<path d="M52 25h13q9 11-2 21H52" fill="none" stroke="#ffc849" stroke-width="6"/><rect x="23" y="18" width="32" height="39" rx="6" fill="#ffa91d"/><path d="M31 29v21m8-21v21m8-21v21" stroke="#ffdb76" stroke-width="4"/><path fill="#fff4d8" d="M22 25q-6-13 6-13Q35 1 44 11q16-2 13 14z"/>',
      '<path d="M48 35l8-27h11" stroke="#ff927c" stroke-width="4" fill="none"/><path d="M21 17h40l-6 41H27z" fill="#e7fffe"/><path d="M25 25h32l-5 30H30z" fill="#36c6b6"/><path fill="#b4f5dc" d="M25 26q10-7 17 0t15 0l-2 13H27z"/><circle cx="22" cy="20" r="11" fill="#ffb633" stroke="#fff0c0" stroke-width="3"/><path d="M22 10v20M12 20h20" stroke="#fff0c0" stroke-width="2"/>',
      '<path d="M54 28q25-4 7 14h-8M15 54h49" stroke="#e4ac79" stroke-width="5" fill="none"/><path d="M17 24h42q0 30-21 30T17 24" fill="#ffe5b9"/><ellipse cx="38" cy="24" rx="21" ry="6" fill="#995438"/><path d="M32 15q5-4 0-10m11 10q5-4 0-10" fill="none" stroke="#fff3df" stroke-width="3"/>',
      flower(40,32,26,blooms[n]),
      '<path d="M9 13h62v40H9z" fill="#ffebc9"/><path d="M9 13l31 27 31-27M9 53l23-20m39 20L48 33" stroke="#d08a5f" stroke-width="2" fill="none"/><circle cx="40" cy="37" r="8" fill="#ee6758"/>',
      '<path d="M13 19l27-12 27 12v27L40 58 13 46z" fill="#ffcc91"/><path d="M40 31l27-12v27L40 58z" fill="#d78a63"/><path d="M13 19l27 12 27-12M40 31v27" stroke="#875360" fill="none"/><path d="M28 12l26 13v10" stroke="#fff0c9" stroke-width="7" fill="none"/>',
      '<rect x="13" y="40" width="54" height="14" rx="7" fill="#e28b48"/><path d="M11 38l10-7 13 7 11-7 12 7 12-7" stroke="#93d565" stroke-width="7"/><path fill="#ffb544" d="M13 28Q14 7 40 7t27 21z"/>',
      '<path d="M12 58L66 4M26 61L76 11" stroke="#ffe3bb" stroke-width="4"/><path d="M23 47L56 14M38 49L68 19" stroke="#ff8852" stroke-width="12" stroke-dasharray="10 3"/>'
    ];
    return `<svg aria-hidden="true" viewBox="0 0 80 64">${items[type]}</svg>`;
  }

  function create(hut,go){
    const body=hut.querySelector('.hut-body'),title=hut.querySelector('strong');
    const book=new Map();
    let ticket=0,cleanup;
    function clear(){
      cleanup?.();cleanup=null;
      body.onclick=body.oninput=null;
      body.replaceChildren();
      hut.scrollTop=0;
    }
    function start(name,accent){
      clear();
      title.textContent=name;
      hut.style.setProperty('--shop',accent);
      if(!hut.open)hut.showModal();
    }
    function guide(current){
      start('小屋导览','#ffda85');
      body.innerHTML=`<div class="stall-filters"><select aria-label="选择店铺类型">
        <option value="-1">全部店铺</option>${names.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select>
        <span>本次集章　${book.size} / ${stalls.length}</span></div><div class="stall-list"></div>`;
      const select=body.querySelector('select'),list=body.querySelector('.stall-list');
      function draw(){
        const rows=stalls.filter(s=>select.value==='-1'||s.type===Number(select.value));
        list.innerHTML=rows.map(s=>`<button data-stall="${s.id}" style="--shop:${s.color}">${art(s.type,s.n)}
          <span>${s.name} <small>${s.label}</small><b>${s.special}</b></span>
          <em>${book.has(s.id)?'✓ ':''}${s===current?'进店':'前往 ›'}</em></button>`).join('');
        list.scrollTop=0;
      }
      draw();select.onchange=draw;
      list.onclick=e=>{
        const b=e.target.closest('[data-stall]');
        if(!b)return;
        const s=stalls[b.dataset.stall];
        if(s===current)open(s);
        else{hut.close();go(s);}
      };
    }
    function open(s){
      start(s.name,s.color);
      body.innerHTML=`<div class="stall-sign">${art(s.type,s.n)}<div><small>${s.label}</small><b>${s.special}</b></div>
        <button data-guide>导览 ›</button></div><div class="stall-work"></div>`;
      body.querySelector('[data-guide]').onclick=()=>guide(s);
      const work=body.querySelector('.stall-work');
      const done=(text,html='')=>{
        const repeat=book.has(s.id);
        book.set(s.id,text);
        work.innerHTML=`<div class="stall-result">${html}<p></p><strong>${repeat?'已收集':'获得'}本店印章　${book.size} / ${stalls.length}</strong></div>
          <button class="hut-confirm">再来一次</button>`;
        work.querySelector('p').textContent=text;
        work.onclick=null;
        work.querySelector('button').onclick=()=>open(s);
      };
      if(s.type===3)bouquet(s,work,done);
      else if(s.type===4)letter(s,work,done,book.get(s.id));
      else if(s.type===5)game(s,work,done);
      else order(s,work,done);
    }

    function order(s,work,done){
      const [options,price,a,b]={
        0:[['原味','加柠檬','加薄荷'],10,['海盐椒圈',5],[pairings[0][s.n],6]],
        1:[['正常甜','半糖','不加糖'],8,[pairings[1][s.n],2],['脆波波',3]],
        2:[['单份浓缩','双份浓缩','低因'],12,['向日葵饼干',6],[pairings[2][s.n],8]],
        6:[['塔塔酱','蜂蜜芥末','不加酱'],16,['香草薯角',6],['海风柠檬水',7]],
        7:[['不辣','微辣','香辣'],12,['孜然羊肉串',7],['烤香菇',4]]
      }[s.type];
      const foods=[[s.special,price],a,b],counts=[1,0,0];
      work.innerHTML=`<div class="stall-options">${options.map((v,i)=>`<label><input type="radio" name="flavor" value="${v}" ${i?'':'checked'}><span>${v}</span></label>`).join('')}</div>
        ${foods.map(([name,cost],i)=>`<div class="food-row"><span>${name}<small>${cost} 星币</small></span>
        <button data-minus="${i}" aria-label="减少${name}">−</button><b>0</b><button data-plus="${i}" aria-label="增加${name}">+</button></div>`).join('')}
        <p>${s.type===0?'无酒精麦饮 · ':''}模拟点单，仅使用虚拟星币</p><button class="hut-confirm"></button>`;
      const pay=work.querySelector('.hut-confirm'),rows=work.querySelectorAll('.food-row');
      function update(){
        let total=0;
        counts.forEach((n,i)=>{
          rows[i].querySelector('b').textContent=n;
          rows[i].querySelector('[data-minus]').disabled=n===0;
          rows[i].querySelector('[data-plus]').disabled=n===9;
          total+=n*foods[i][1];
        });
        pay.disabled=!total;
        work.querySelectorAll('input').forEach(option=>option.disabled=!counts[0]);
        pay.textContent=total?'确认购买 · '+total+' 星币':'请选择商品';
      }
      update();
      work.onclick=e=>{
        const {minus,plus}=e.target.dataset,i=minus??plus;
        if(i!=null){counts[i]+=plus!=null?1:-1;update();}
        else if(e.target===pay){
          const choice=work.querySelector(':checked').value;
          const items=foods.map(([name],j)=>counts[j]?name+(j?'':'（'+choice+'）')+' × '+counts[j]:'').filter(Boolean);
          done(items.join('\n'),'<h3>取餐号 M'+String(++ticket).padStart(3,'0')+'</h3>');
        }
      };
    }

    function bouquet(s,work,done){
      const wraps=['#92cdb8','#c3adfc','#ffb386'];
      const choices=[1,3,5].map(i=>(s.n+i)%blooms.length);
      let companion=choices[0],paper=0;
      work.innerHTML=`<div class="bouquet"></div><p>挑一种配花</p><div class="stall-options">
        ${choices.map(i=>`<button data-bloom="${i}">${specials[3][i]}</button>`).join('')}</div>
        <p>选择包装纸</p><div class="stall-options">${['薄荷绿','丁香紫','杏子橙'].map((v,i)=>`<button data-paper="${i}">${v}</button>`).join('')}</div>
        <button class="hut-confirm">系上丝带，收下花束</button>`;
      const preview=work.querySelector('.bouquet');
      function draw(){
        preview.innerHTML=`<svg viewBox="0 0 220 126" aria-label="花束预览" role="img">
          <path fill="${wraps[paper]}" d="M46 36l57 88 21-4 49-83-60-27z"/><path fill="#245747" d="M110 91Q58 85 43 22Q80 22 110 91Q140 17 178 18Q165 68 110 91"/>
          ${flower(83,44,24,blooms[companion])}${flower(135,43,26,blooms[companion])}${flower(110,31,28,blooms[s.n])}
          ${flower(96,60,17,blooms[s.n])}${flower(124,58,16,blooms[s.n])}
          <path d="M46 36l58 87 18-4 52-82-63 45z" fill="${wraps[paper]}"/><path d="M47 37l65 45-7 39" fill="#fff" opacity=".26"/>
          <path d="M110 91q-39-27-22 2q-5 8 22-2q38 17 22-7q-7-7-22 7l-15 26m15-26 18 24" fill="none" stroke="#f45462" stroke-width="5"/></svg>`;
        for(const b of work.querySelectorAll('.stall-options button'))
          b.setAttribute('aria-pressed',String(Number(b.dataset.bloom)===companion||Number(b.dataset.paper)===paper));
      }
      draw();
      work.onclick=e=>{
        const {bloom,paper:wrap}=e.target.dataset;
        if(bloom!=null)companion=Number(bloom);
        else if(wrap!=null)paper=Number(wrap);
        else if(e.target.matches('.hut-confirm')){
          done(s.special+'和'+specials[3][companion]+'扎成了一束。',preview.outerHTML);return;
        }
        draw();
      };
    }
    function letter(s,work,done,saved){
      work.innerHTML=`<div class="stall-card"><small>火星邮局　✦　${s.label}</small>
        <textarea aria-label="${s.special}" maxlength="120" placeholder="此刻最想说的话……"></textarea></div>
        <p>只在本次漫游中留存，离开后清空。</p><button class="hut-confirm">盖上邮戳</button>`;
      const field=work.querySelector('textarea'),save=work.querySelector('button');
      field.value=saved||'';
      field.oninput=()=>{save.disabled=!field.value.trim();};
      field.oninput();
      save.onclick=()=>done(field.value.trim(),'<h3>✉　已盖章留念</h3>');
    }
    function game(s,work,done){
      let timer;
      cleanup=()=>clearTimeout(timer);
      const later=(fn,ms)=>{timer=setTimeout(fn,ms);};
      const mode=s.n%3;
      work.innerHTML='<p aria-live="polite"></p><div class="memory"></div><button class="hut-confirm">重新开始</button>';
      const msg=work.querySelector('p'),grid=work.querySelector('.memory');
      work.querySelector('.hut-confirm').onclick=()=>open(s);
      const cards=values=>{
        grid.innerHTML=values.map((v,i)=>`<button aria-label="第${i+1}格 ${v}" data-card="${i}">${v}</button>`).join('');
        return Array.from(grid.children);
      };
      function shuffle(a){
        for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
        return a;
      }
      if(mode===0){
        const symbols=Array.from(['🌙⭐🪐☀🚀🌎','🌻🌷🌸🌹🌺🌼','🎸🎺🎹🎵🥁🎻'][s.n/3]);
        const deck=shuffle([...symbols,...symbols]);
        cards(deck.map(()=>'?'));
        let pair=[],moves=0,score=0;
        msg.textContent='翻出 6 对相同的邮包标记';
        grid.onclick=e=>{
          const b=e.target;
          if(!b.matches('button')||b.disabled||pair.length===2)return;
          b.disabled=true;b.textContent=deck[b.dataset.card];pair.push(b);
          if(pair.length<2)return;
          moves++;
          if(pair[0].textContent===pair[1].textContent){score++;pair=[];}
          else later(()=>{pair.forEach(k=>{k.disabled=false;k.textContent='?';});pair=[];},750);
          if(score===6)done('全部邮包配对成功，共翻了 '+moves+' 轮。');
          else msg.textContent=score+' / 6 对　·　'+moves+' 轮';
        };
      }else if(mode===1){
        const order=Array.from({length:12},(_,i)=>s.n===1?i+1:12-i);
        cards(shuffle(order.slice()));
        let next=0;
        msg.textContent=s.n===1?'按 1 到 12 的顺序分拣邮包':'从 12 开始倒数，依次装车';
        grid.onclick=e=>{
          const b=e.target;
          if(!b.matches('button')||b.disabled)return;
          if(Number(b.textContent)===order[next]){b.disabled=true;next++;}
          if(next===order.length)done('12 件邮包全部装车，准时出发！');
          else msg.textContent='下一件请选 '+order[next]+' 号';
        };
      }else{
        const keys=cards(s.n===2?['★','☾','♫','◆']:['🔥','⛺','🌲','🌙']);
        const seq=Array.from({length:s.n===2?4:6},()=>Math.floor(Math.random()*keys.length));
        let next=0;
        function flash(i){
          keys.forEach(b=>b.disabled=true);
          if(i===seq.length){
            keys.forEach(b=>b.disabled=false);msg.textContent='按亮灯顺序点一遍';return;
          }
          msg.textContent='记住亮灯顺序　'+(i+1)+' / '+seq.length;
          keys[seq[i]].classList.add('lit');
          later(()=>{keys[seq[i]].classList.remove('lit');later(()=>flash(i+1),210);},620);
        }
        later(()=>flash(0),400);
        keys.forEach((b,i)=>{
          b.disabled=true;
          b.onclick=()=>{
            if(i!==seq[next]){
              next=0;keys.forEach(k=>k.disabled=true);msg.textContent='再看一次';
              later(()=>flash(0),500);
            }else if(++next===seq.length)done('灯光接力成功！');
            else msg.textContent='已点亮 '+next+' / '+seq.length;
          };
        });
      }
    }
    return {open,guide,clear};
  }
  return {stalls,nearest,create,blooms};
})();
