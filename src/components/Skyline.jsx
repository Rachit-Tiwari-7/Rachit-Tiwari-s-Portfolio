import {useEffect, useRef} from 'react';
import * as T from 'three';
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

function district(p) {
  let seed = 87;
  const random = () => (seed = seed * 16807 % 2147483647)/2147483647;
  return blocks(box => {
    for (let layer=0;layer<3;layer++) {
      const z = -14 + layer*6;
      for (let i=-14;i<=14;i++) {
        const x = i*2.25;
        const top = -3 + random()*6 + Math.min(5,Math.abs(x)*.4) - layer*1.6;
        const base = [p.panel,p.night,p.ink][layer];
        box(x,top-8,z,2.22,16,1.6,base);
        box(x,top,z,2.32,.12,1.7,p.ink);
        box(x-.4,top+.26,z,1,.5,.7,base);
        box(x+.52,top+.65,z,.04,1.4,.08,p.ink);
        box(x+.52,top+1.3,z,.08,.08,.08,p.coral);
        for(let row=0;row<13;row++) {
          for(let col=0;col<5;col++) {
            if(random()<.39) continue;
            const colors=[p.panel,p.cobalt,p.mint,p.coral,p.mustard];
            box(x-.82+col*.39,top-.38-row*.55,z+.81,.26,.22,.03,colors[Math.floor(random()**3*5)]);
          }
        }
      }
    }
    for(const side of [-1,1]) {
      const x=side*8.6;
      box(x,0,2,4,14,2,p.ink);
      for(let i=-5;i<=5;i++) {
        box(x,i*1.25,3,3.82,1.15,.08,p.panel);
        box(x,i*1.25+.46,3.1,4,.08,.16,p.cobalt);
        for(let j=0;j<4;j++) box(x+j*.9-1.33,i*1.25,3.1,.76,.66,.1,random()<.24?p.mint:p.night);
      }
      for(let j=0;j<3;j++){
        const y=2.65-j*2.72;
        const sx=side*(5.85+j*.23);
        box(sx,y,3.4,.73,2.46,.42,p.ink);
        box(sx,y,3.63,.6,2.28,.06,[p.coral,p.cyan,p.mustard][j]);
        for(let k=0;k<6;k++) box(sx,y+.88-k*.35,3.68,k%2?.19:.38,.14,.04,p.ink);
        for(const dy of [-.82,.82]) box(sx+side*.69,y+dy,3.2,.78,.09,.14,p.ink);
      }
    }
  });
}

export default function Skyline() {
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current, p=palette();
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true})) return;
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,60);
    const city=district(p);
    const bridge=blocks(box=>{
      box(0,-4.3,1,48,.65,.42,p.ink);
      box(0,-4,1.25,48,.06,.1,p.cyan);
      for(let i=-10;i<=10;i++) box(i*2,-4.28,1.25,1.92,.27,.08,p.panel);
    });
    const train=blocks(box=>{
      for(let i=0;i<5;i++){
        const x=i*3.3;
        box(x,0,0,3.24,.86,.65,p.ink);
        box(x,0,.34,3.15,.76,.04,p.cream);
        box(x,-.24,.38,3.15,.13,.03,p.coral);
        box(x,.46,0,1.35,.13,.5,p.panel);
        for(let j=0;j<7;j++){
          const wx=x-1.29+j*.43;
          box(wx,.1,.38,.37,.38,.05,p.ink);
          box(wx,.1,.42,.29,.29,.04,j%3?p.cobalt:p.cyan);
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
    scene.add(city,rail,bot);
    const portrait=canvas.closest('.dot-hero-sticky').querySelector('.dot-circle-frame');
    let baseY=0;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let frame,visible=false,tx=0,ty=0;
    function draw(t){
      if(!motion.matches){
        train.position.x=12-(t*.0024+20)%42;
        camera.position.x+=(tx-camera.position.x)*.045;
        camera.position.y+=(ty-camera.position.y)*.045;
        camera.lookAt(0,0,-3);
      }
      const time=motion.matches ? 0 : t*.001;
      bot.position.y=baseY+.08*Math.sin(time*2);
      bot.rotation.set(.22,.38+(motion.matches?0:tx*.3),-.13+.08*Math.sin(time*1.6));
      bot.children[1].rotation.y=time*16;
      bot.children[2].rotation.y=-time*16;
      renderer.render(scene,camera);
    }
    function tick(t){
      draw(t);
      if(visible && !motion.matches) frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(visible) tick(performance.now());
    }
    const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});
    intersection.observe(canvas);
    const resize=new ResizeObserver(()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.position.z=12;
      const rect=portrait.getBoundingClientRect(), bounds=canvas.getBoundingClientRect();
      const unit=12*Math.tan(24*Math.PI/180)/h;
      bot.position.set((rect.left-bounds.left+rect.width*.14-w/2)*unit,0,6);
      baseY=(h/2-rect.top+bounds.top-rect.height*.15)*unit;
      bot.scale.setScalar(rect.width*unit*.12);
      camera.updateProjectionMatrix();
      refresh();
    });
    resize.observe(canvas);
    resize.observe(portrait);
    function move(e){tx=(e.clientX/innerWidth-.5)*1.8;ty=(.5-e.clientY/innerHeight)*.9}
    window.addEventListener('pointermove',move);
    motion.addEventListener('change',refresh);
    return ()=>{
      window.removeEventListener('pointermove',move);
      motion.removeEventListener('change',refresh);
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      for(const mesh of [city,bridge,train,...bot.children]){
        mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose();
      }
      renderer.dispose();
    };
  },[]);
  return <div className="skyline" aria-hidden="true">
    <canvas ref={ref}/>
    <svg viewBox="0 0 1440 700" preserveAspectRatio="none">
      <g fill="none" stroke="var(--ink)" strokeWidth="4">
        <path d="M-20 10 Q420 250 1010 -30 M520 -40 Q1090 300 1480 20 M750 -15 Q1200 350 1470 130"/>
        <path strokeWidth="2" d="M-20 25 Q420 280 1010 -30 M520 -30 Q1090 340 1480 20 M-10 260 Q220 200 400 -10"/>
      </g>
    </svg>
  </div>
}
