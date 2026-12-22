// Same local coordinates as the V18 cast. The two arm chains reach the
// sides of the base independently. All distances here are in model units.
window.championPose=(()=>{
  const eligible=id=>id>=32&&id<=35;
  const seconds=15;
  const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
  const add=(a,b,t=1)=>a.map((v,i)=>v+t*b[i]);
  const sub=(a,b)=>add(a,b,-1);
  const mix=(a,b,t)=>add(a,sub(b,a),t);
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const unit=v=>v.map(x=>x/Math.max(1e-9,Math.hypot(...v)));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];

  // Shortest rotation between two limb vectors with translation at the joint.
  function bone(m,i,pivot,at,from,to){
    const a=unit(from),b=unit(to),v=cross(a,b),k=1/Math.max(.0001,1+dot(a,b));
    function rotate(p){
      const q=cross(v,p);
      return add(add(p,q),cross(v,q),k);
    }
    m.set([...rotate([1,0,0]),0,...rotate([0,1,0]),0,...rotate([0,0,1]),0,
      ...sub(at,rotate(pivot)),1],16*i);
  }
  function arm(m,joints,side,target,reach){
    const i=side<0?3:6;
    const [a,b,c]=joints.slice(i,i+3).map(j=>j.slice(1));
    const upper=sub(b,a),lower=sub(c,b);
    const l=Math.hypot(...upper),r=Math.hypot(...lower);
    const hand=[0,0,-.061];
    const grip=unit(mix([0,0,-1],[-.27*side,-.82,.48],reach));
    const wrist=add(mix(add(c,hand),target,reach),grip,-.061);
    const axis=unit(sub(wrist,a));
    const d=Math.min(l+r-.00001,Math.hypot(...sub(wrist,a)));
    const along=(l*l-r*r+d*d)/(2*d);
    const pole=mix(upper,[.6*side,.18,-.85],reach);
    const bend=unit(add(pole,axis,-dot(pole,axis)));
    const elbow=add(add(a,axis,along),bend,Math.sqrt(Math.max(0,l*l-along*along)));
    const end=add(a,axis,d);
    bone(m,i,a,a,upper,sub(elbow,a));
    bone(m,i+1,b,elbow,lower,sub(end,elbow));
    bone(m,i+2,c,end,hand,grip);
  }
  // Face the same cup from four marks. Turn each player slightly towards
  // the audience so the inside shoulder lines up with the rim of the base.
  function mark(i){
    const side=i%2?1:-1,back=i<2;
    const x=side*(back ? .395 : .51),y=back ? .47 : -.225;
    const heading=back?Math.atan2(-x,-y)-side*.37:-side*1.28;
    return {x,y:43+y,heading,hand:back?-side:side};
  }
  // The piston rises before the players reach for it. Reverse on return.
  function timing(t){
    const edge=Math.min(t,seconds-t);
    const deck=.95*smooth(edge/2.42);
    const piston=1.5*(smooth((edge-.22)/1.78)-1);
    const reach=smooth((edge-2)/.92);
    const rise=smooth((edge-3)/1.35);
    const lift=.49*rise+.012*rise*Math.sin(4*t);
    return {deck,piston,reach,lift};
  }
  function pose(m,joints,t,scale,slot){
    const {reach,lift}=timing(t);
    const {hand}=mark(slot);
    const z=(.77+lift+.062-.022)/scale;
    const grip=slot<2?[hand*.19,-.405]:[hand*.018,-.408];
    arm(m,joints,hand,[grip[0]/scale,grip[1]/scale,z],reach);
    const neck=joints[2].slice(1);
    bone(m,2,neck,neck,[0,0,1],[0,.21*reach+.12*lift,1]);
  }
  function shot(t,aspect){
    const {deck}=timing(t);
    // Pull out for a second volley that spans the two wings and the runway.
    if(t>=6.7&&t<10.65){
      const slide=smooth((t-6.7)/3.95);
      return {pos:[-69+11*slide,-44-11*slide,61+6*slide],yaw:.54-.1*slide,
        pitch:-.365-.03*slide,distance:125,zoom:Math.min(1.22,aspect*.91)};
    }
    const end=t>=10.65;
    const u=end?1-smooth((t-11.3)/3.45):smooth(t/4.1);
    const radius=5.2-2.05*u;
    const a=.12-.19*u;
    const pitch=-.46+.18*u;
    return {pos:[-radius*Math.sin(a),43-radius*Math.cos(a),
                6.38+deck-radius*Math.tan(pitch)],yaw:a,pitch,
            distance:radius,zoom:Math.min(1.08,aspect*(.86+.03*u))};
  }
  return {eligible,seconds,pose,timing,shot,mark};
})();
