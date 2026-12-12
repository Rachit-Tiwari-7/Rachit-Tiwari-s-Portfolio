import { quality, pixelRatio } from '../utils/performance';
import {useEffect, useRef, useState} from 'react';
import * as T from 'three';
import {metropolis} from './Metropolis';
import {palette} from '../utils/anime';

// Batch the architecture by layer so all windows and trim share one draw call.
function blocks(build) {
  const parts = [];
  build((x,y,z,w,h,d,color) => parts.push({x,y,z,w,h,d,color}));
  const shape = new T.BoxGeometry();
  const normals = shape.getAttribute('normal');
  const values = [];
  for (let i=0; i<normals.count; i++) {
    const k = normals.getZ(i)>0 ? 1 : normals.getX(i)<0 ? .64 : .25;
    values.push(k,k,k);
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(values,3));
  const batch = new T.InstancedMesh(shape,new T.MeshBasicMaterial({vertexColors:true}),parts.length);
  parts.forEach(({x,y,z,w,h,d,color},i) => {
    batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    batch.setColorAt(i,new T.Color(color));
  });
  return batch;
}

export default function Skyline({home}) {
  const drone=useRef(null), roll=useRef(-5000), night=useRef(false);
  const [midnight,setMidnight]=useState(false);
  const dragged=useRef(false);
  function switchLights(event){
    if(event.detail && dragged.current) return;
    night.current=!night.current;
    setMidnight(night.current);
    roll.current=performance.now();
  }
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current, p=palette();
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true})) return;
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,60);
    const city=metropolis(p,blocks);
    const bridge=blocks(box=>{
      box(0,-4.3,1,48,.65,.42,p.ink);
      box(0,-4,1.25,48,.06,.1,p.cyan);
      for(let i=-10;i<=10;i++) {
        box(i*2,-4.28,1.25,1.92,.27,.08,p.panel);
        box(i*2,-4.38,1.3,1.9,.036,.025,p.cobalt);
        for(const dx of [-.87,.87]) box(i*2+dx,-4.22,1.31,.06,.06,.02,p.mint);
        box(i*2,-4.86,1,.36,.85,.4,p.ink);
      }
    });
    const train=blocks(box=>{
      for(let i=0;i<5;i++){
        const x=i*3.3;
        box(x,0,0,3.24,.86,.65,p.ink);
        box(x,0,.34,3.15,.76,.04,p.cream);
        box(x,-.24,.38,3.15,.13,.03,p.coral);
        box(x,.46,0,1.35,.13,.5,p.panel);
        box(x,.37,.38,3.15,.06,.05,p.mustard);
        for(const side of [-1,1]){
          box(x+side*1.05,-.43,0,.55,.16,.5,p.ink);
          box(x+side*1.06,-.06,.375,.46,.63,.015,p.panel);
          box(x+side*1.06,-.06,.39,.39,.59,.015,p.mint);
          box(x+side*1.06,-.06,.45,.018,.59,.01,p.ink);
        }
        for(let j=0;j<7;j++){
          if(j===1 || j===5) continue;
          const wx=x+(j===0?-1.42:j===6?1.42:(j-3)*.5);
          box(wx,.1,.38,.37,.38,.05,p.ink);
          box(wx,.1,.42,.29,.29,.04,j%3?p.cobalt:p.cyan);
          box(wx,.19,.45,.29,.03,.01,p.mint);
          if((j+i)%3===0){
            box(wx,.018,.45,.14,.12,.01,p.night);
            box(wx,.1,.45,.095,.1,.01,p.night);
          }
        }
      }
    });
    const rail=new T.Group();
    rail.add(bridge,train);
    rail.rotation.z=.062;
    train.position.set(-10,-3.48,1);

    // A hovering courier with two independent rotors.
    const bot=new T.Group();
    bot.add(blocks(box=>{
      box(0,0,0,1.5,.97,.9,p.ink);
      box(0,.06,.04,1.42,.85,.94,p.mustard);
      box(0,.05,.54,1.24,.62,.12,p.ink);
      box(0,-.4,0,.96,.38,.78,p.ink);
      box(0,-.42,.06,.84,.24,.72,p.coral);
      box(0,-.42,.44,.3,.24,.04,p.cream);
      for(const side of [-1,1]){
        box(side*.26,.06,.62,.108,.28,.05,p.cyan);
        box(side*.86,.04,0,.28,.58,.56,p.ink);
        box(side*.86,.04,.06,.19,.46,.55,p.coral);
        box(side*.86,.44,0,.1,.35,.16,p.ink);
        box(side*.86,.6,0,.21,.12,.22,p.mustard);
        box(side*.45,-.63,0,.13,.22,.23,p.ink);
      }
    }));
    for(const side of [-1,1]){
      const blade=blocks(box=>{
        box(0,0,0,1.38,.065,.15,p.ink);
        box(side*.55,.04,0,.2,.05,.16,p.cyan);
      });
      blade.position.set(side*.86,.69,0);
      bot.add(blade);
    }
    scene.add(city.group,rail);
    // Keep the courier independent of the street camera and accessible over the pages.
    const button=drone.current;
    const botScene=new T.Scene();
    const lens=new T.OrthographicCamera(-1.88,1.88,1.88,-1.88,.1,20);
    lens.position.z=6;
    const mini=new T.WebGLRenderer({canvas:button.querySelector('canvas'),alpha:true,antialias:true});
    mini.setSize(256,256,false);
    botScene.add(bot);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let drag=null;
    function grab(e){
      if(!e.isPrimary || e.button!==0) return;
      dragged.current=false;
      const bounds=button.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:bounds.left,top:bounds.top,size:bounds.width};
      button.setPointerCapture(e.pointerId);
    }
    function release(e){
      if(drag?.id!==e.pointerId) return;
      drag=null;
      button.classList.remove("flying");
      button.style.transform="";
    }
    button.addEventListener("pointerdown",grab);
    button.addEventListener("lostpointercapture",release);
    let drift=0;
    let frame,tx=0,ty=0,last=0,scroll=0,hover=false;
    function draw(t){
      const dt=Math.min(.08,(t-last)/1000);
      last=t;
      const time=motion.matches?0:t*.001;
      const flight=motion.matches?1:Math.min(1,Math.max(0,(t-roll.current)/980));
      const curve=flight*flight*(3-2*flight);
      const lift=Math.sin(curve*Math.PI);
      const blend=1-Math.exp(-dt*4);
      const delta = scrollY/innerHeight-scroll;
      drift += (T.MathUtils.clamp(delta, -.5, .5) - drift) * blend;
      scroll += delta * blend;
      camera.position.x+=((motion.matches?0:tx*.78+drift*.55+Math.sin(scroll*.65)*1.12)-camera.position.x)*blend;
      camera.position.y+=((motion.matches?0:ty*.5+Math.sin(scroll*.52)*.95)-camera.position.y)*blend;
      camera.lookAt(0,0,-3);
      train.position.x=15-((time*2.7+23+(motion.matches?0:scroll*1.7))%47);
      if(night.current) train.position.x=-train.position.x-13;
      for(const [i,sign] of city.signs.entries()){
        const pulse=.5+.5*Math.cos(time*2+i*2);
        sign.material.color.setScalar(.83+.17*pulse);
      }
      bot.rotation.set(.22-ty*.23,.36+tx*.63+curve*Math.PI*2,-.11+.08*Math.sin(time*2)+lift*.45);
      bot.position.y=.12*Math.sin(time*2.8)+lift*.42;
      bot.scale.setScalar(hover?1.09:1);
      bot.children[1].rotation.y=time*17+curve*12;
      bot.children[2].rotation.y=-bot.children[1].rotation.y;
      renderer.render(scene,camera);
      mini.render(botScene,lens);
    }
    function tick(t){
      // Limit background work while other scroll-driven scenes are active.
      if(t-last>=1000/quality.fps-1) draw(t);
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(document.hidden) return;
      draw(performance.now());
      if(!motion.matches) frame=requestAnimationFrame(tick);
    }
    const resize=new ResizeObserver(()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w || !h) return;
      renderer.setPixelRatio(Math.min(pixelRatio(),1.45));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.position.z=12;
      city.layout(w/h);
      camera.updateProjectionMatrix();
      refresh();
    });
    resize.observe(canvas);
    function move(e){
      if(drag && e.pointerId===drag.id){
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)>5) dragged.current=true;
        if(dragged.current){
          const x=T.MathUtils.clamp(dx,-drag.left,innerWidth-drag.left-drag.size);
          const y=T.MathUtils.clamp(dy,-drag.top,innerHeight-drag.top-drag.size);
          button.classList.add("flying");
          button.style.transform="translate("+x+"px,"+y+"px)";
        }
      }
      if(motion.matches) return;
      tx=(e.clientX/innerWidth-.5)*2;
      ty=(.5-e.clientY/innerHeight)*2;
      hover=button.contains(e.target);
    }
    window.addEventListener('pointermove',move);
    document.addEventListener('visibilitychange',refresh);
    motion.addEventListener('change',refresh);
    button.addEventListener('click',refresh);
    return ()=>{
      window.removeEventListener('pointermove',move);
      document.removeEventListener('visibilitychange',refresh);
      motion.removeEventListener('change',refresh);
      button.removeEventListener('click',refresh);
      cancelAnimationFrame(frame);
      button.removeEventListener("pointerdown",grab);
      button.removeEventListener("lostpointercapture",release);
      resize.disconnect();
      const resources=new Set();
      for(const world of [scene,botScene]) world.traverse(mesh=>{
        if(!mesh.isMesh) return;
        resources.add(mesh.geometry);
        resources.add(mesh.material);
        if(mesh.material.map) resources.add(mesh.material.map);
        if(mesh.isInstancedMesh) resources.add(mesh);
      });
      resources.forEach(resource=>resource.dispose());
      mini.dispose();
      renderer.dispose();
    };
  },[]);

  useEffect(()=>{
    const button=drone.current;
    function dock(){
      const atHero=home && window.scrollY<innerHeight*.5;
      button.classList.toggle('docked',!atHero);
    }
    dock();
    window.addEventListener('scroll',dock,{passive:true});
    window.addEventListener('resize',dock);
    return ()=>{
      window.removeEventListener('scroll',dock);
      window.removeEventListener('resize',dock);
    };
  },[home,midnight]);

  return <>
    <div className={midnight?'skyline midnight':'skyline'} aria-hidden="true">
      <div className="sky-paint">
        <div className="night-disc"/>
        <svg viewBox="0 0 1440 700" preserveAspectRatio="none">
          <path fill="#ff937f" d="M0 240L120 224l81 3 68-26 50 1 40-30 96-8-40 19 61 2 44-11 100 5-190 30 60 2-201 30 83 6L0 308ZM1440 112l-180 22-23 20-118 12-37 17-121 18 84 2-251 43 216-15 430-46Z"/>
          <path fill="#ffcf83" d="M0 271l416-52-57 17 57-2-416 63zM1440 164l-426 66 211-20 215-19zM540 295l278-47-36 12 81-3z"/>
          <path fill="#ffd2a1" d="M0 320l823-88-156 26 79-2L0 356zM442 136l230-45-224 48z"/>
        </svg>
      </div>
      <canvas ref={ref}/>
      <svg viewBox="0 0 1440 700" preserveAspectRatio="none">
        <g fill="none" stroke="var(--ink)" strokeWidth="3">
          <path d="M-20 10 Q420 250 1010 -30 M520 -40 Q1090 300 1480 20 M750 -15 Q1200 350 1470 130"/>
          <path strokeWidth="1.6" d="M-20 25 Q420 280 1010 -30 M520 -30 Q1090 340 1480 20 M-10 260 Q220 200 400 -10"/>
        </g>
      </svg>
    </div>
    <button ref={drone} className="courier" onClick={switchLights} type="button"
      aria-description="Drag to fly, or activate to switch city lighting" aria-label="Midnight city lighting" aria-pressed={midnight}>
      <canvas aria-hidden="true"/>
      <span>{midnight?"Dusk":"Midnight"} · Drag to fly</span>
    </button>
  </>;
}
