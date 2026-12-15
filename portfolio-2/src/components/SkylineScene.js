import * as T from 'three';
import { metropolis } from './Metropolis';
import { palette } from '../utils/anime';
import { fitPixelRatio, quality, pixelRatio, reducedMotion } from '../utils/performance';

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
  const matrix = new T.Matrix4();
  const tint = new T.Color();
  parts.forEach(({x,y,z,w,h,d,color},i) => {
    batch.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    batch.setColorAt(i,tint.set(color));
  });
  return batch;
}

export function mountSkyline(canvas, button, { roll, night, moodRef, pilotRef, pilotVelRef, trainBoostRef, dragged, homeRef, onTrainClick }) {
  const p=palette();
  const antialias = pixelRatio() > 1;
  const context = canvas.getContext('webgl2', { alpha: true, antialias });
  if (!context) return;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias});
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
  const TRAIN_THEMES = [
    { body: p.cream, stripe: p.coral, trim: p.mustard, door: p.mint, winA: p.cobalt, winB: p.cyan },
    { body: p.panel, stripe: p.cyan, trim: p.mustard, door: p.cobalt, winA: p.cream, winB: p.coral },
    { body: p.mustard, stripe: p.cobalt, trim: p.coral, door: p.cream, winA: p.ink, winB: p.cyan },
  ];

  function buildTrain(carCount, initialThemeIdx = 0) {
    const roles = [];
    const mesh = blocks((box) => {
      const addRole = (x, y, z, w, h, d, color, role) => {
        roles.push(role);
        box(x, y, z, w, h, d, color);
      };
      const t0 = TRAIN_THEMES[initialThemeIdx];
      for (let i = 0; i < carCount; i++) {
        const x = i * 3.3;
        addRole(x, 0, 0, 3.24, .86, .62, p.ink, 'ink');
        addRole(x, 0, .34, 3.15, .76, .04, t0.body, 'body');
        addRole(x, -.24, .385, 3.15, .13, .03, t0.stripe, 'stripe');
        addRole(x, .46, 0, 1.35, .13, .48, p.panel, 'static');
        addRole(x, .37, .385, 3.15, .06, .03, t0.trim, 'trim');
        for (const side of [-1, 1]) {
          addRole(x + side * 1.05, -.43, 0, .55, .16, .48, p.ink, 'ink');
          addRole(x + side * 1.06, -.06, .425, .46, .63, .02, p.panel, 'static');
          addRole(x + side * 1.06, -.06, .45, .39, .59, .016, t0.door, 'door');
          addRole(x + side * 1.06, -.06, .472, .02, .59, .01, p.ink, 'ink');
        }
        for (let j = 0; j < 7; j++) {
          if (j === 1 || j === 5) continue;
          const wx = x + (j === 0 ? -1.42 : j === 6 ? 1.42 : (j - 3) * .5);
          addRole(wx, .1, .425, .37, .38, .025, p.ink, 'ink');
          addRole(wx, .1, .455, .29, .29, .02, j % 3 ? t0.winA : t0.winB, j % 3 ? 'winA' : 'winB');
          addRole(wx, .19, .478, .29, .03, .01, p.mint, 'static');
          if ((j + i) % 3 === 0) {
            addRole(wx, .018, .482, .14, .12, .01, p.night, 'static');
            addRole(wx, .1, .482, .095, .1, .01, p.night, 'static');
          }
        }
      }
    });
    return { mesh, roles, themeIdx: initialThemeIdx };
  }

  function cycleTrainTheme(trainObj) {
    trainObj.themeIdx = (trainObj.themeIdx + 1) % TRAIN_THEMES.length;
    const theme = TRAIN_THEMES[trainObj.themeIdx];
    const tint = new T.Color();
    for (let i = 0; i < trainObj.roles.length; i++) {
      const role = trainObj.roles[i];
      if (role in theme) {
        trainObj.mesh.setColorAt(i, tint.set(theme[role]));
      }
    }
    if (trainObj.mesh.instanceColor) trainObj.mesh.instanceColor.needsUpdate = true;
  }

  const lowerTrain = buildTrain(5, 0);
  const train = lowerTrain.mesh;
  const rail = new T.Group();
  rail.add(bridge, train);
  rail.rotation.z = .062;
  train.position.set(-10, -3.48, 1);

  // Upper express sky-track towards the top of the skyline
  const upperBridge = blocks((box) => {
    box(0, -.54, 0, 56, .42, .32, p.ink);
    box(0, -.32, .18, 56, .055, .08, p.coral);
    box(0, -.75, .14, 56, .04, .06, p.cyan);
    for (let i = -12; i <= 12; i++) {
      box(i * 2.2, -.54, .19, 1.9, .18, .05, p.panel);
      for (const dx of [-.85, .85]) box(i * 2.2 + dx, -.5, .23, .05, .05, .02, p.mustard);
      if (i % 3 === 0) box(i * 2.2, -1.25, -.05, .26, 1.1, .26, p.ink);
    }
  });
  const upperTrain = buildTrain(4, 1);
  upperTrain.mesh.scale.setScalar(.74);
  upperTrain.mesh.position.set(-16, .08, .06);
  const upperRail = new T.Group();
  upperRail.add(upperBridge, upperTrain.mesh);
  upperRail.position.set(0, 3.35, -3.8);
  upperRail.rotation.z = -.036;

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
  scene.add(city.group, rail, upperRail);
  // Keep the courier independent of the street camera and accessible over the pages.
  const botScene=new T.Scene();
  const lens=new T.OrthographicCamera(-1.88,1.88,1.88,-1.88,.1,20);
  lens.position.z=6;
  const botCanvas = button.querySelector('canvas');
  const botContext = botCanvas.getContext('webgl2', { alpha: true, antialias: true });
  const mini = botContext && new T.WebGLRenderer({ canvas: botCanvas, context: botContext, alpha: true });
  mini?.setSize(192,192,false);
  botScene.add(bot);
  const motion = reducedMotion;
  let drag=null;
  function grab(e){
    if(!e.isPrimary || e.button!==0 || pilotRef.current) return;
    dragged.current=false;
    const bounds=button.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,left:bounds.left,top:bounds.top,size:bounds.width};
    button.setPointerCapture(e.pointerId);
  }
  function release(e){
    if(drag?.id!==e.pointerId) return;
    drag=null;
    pilotVelRef.current.vx=0;
    pilotVelRef.current.vy=0;
    button.classList.remove("flying");
    button.style.transform="";
    if (motion.matches) drawBot(performance.now());
  }
  button.addEventListener("pointerdown",grab);
  button.addEventListener("lostpointercapture",release);
  let drift=0;
  let frame,tx=0,ty=0,lastCity=0,lastBot=0,scroll=0,hover=false;
  let nextCity=0, nextBot=0, backgroundMode, width=0, height=0;

  function drawCity(t){
    const dt=Math.min(.08,(t-lastCity)/1000);
    lastCity=t;
    const time=motion.matches?0:t*.001;
    const blend=1-Math.exp(-dt*4);
    const delta = scrollY/innerHeight-scroll;
    drift += (T.MathUtils.clamp(delta, -.5, .5) - drift) * blend;
    scroll += delta * blend;
    camera.position.x+=((motion.matches?0:tx*.78+drift*.55+Math.sin(scroll*.65)*1.12)-camera.position.x)*blend;
    camera.position.y+=((motion.matches?0:ty*.5+Math.sin(scroll*.52)*.95)-camera.position.y)*blend;
    camera.lookAt(0,0,-3);
    const boostActive = Math.max(0, 1 - (t - trainBoostRef.current) / 2600);
    const upperBoostActive = Math.max(0, 1 - (t - upperBoostAt) / 2600);
    const speedMult = moodRef.current === 'overdrive' ? 2.1 : 1;

    trainTravel += dt * (3.1 * speedMult + boostActive * 5.8);
    const totalShift = trainTravel + (motion.matches ? 0 : scroll * 1.15);
    train.position.x = 18 - (totalShift % 56);
    if(night.current) train.position.x=-train.position.x-13;

    upperTravel += dt * (4.1 * speedMult + upperBoostActive * 6.5);
    const upperShift = upperTravel + (motion.matches ? 0 : scroll * 0.9);
    upperTrain.mesh.position.x = -26 + (upperShift % 62);
    if(night.current) upperTrain.mesh.position.x = -upperTrain.mesh.position.x - 10;
    city.signs.forEach((sign, i) => {
      const pulse=.5+.5*Math.cos(time*(moodRef.current==='overdrive'?4.5:2)+i*2);
      sign.material.color.setScalar(.83+.17*pulse);
    });
    renderer.render(scene,camera);
    if (!canvas.classList.contains('scene-ready')) canvas.classList.add('scene-ready');
  }

  function drawBot(t) {
    if (!mini) return;
    const dt = Math.min(.08, (t - lastBot) / 1000);
    lastBot = t;
    const time = motion.matches ? 0 : t * .001;
    const flight = motion.matches ? 1 : T.MathUtils.clamp((t - roll.current) / 980, 0, 1);
    const curve = flight * flight * (3 - 2 * flight);
    const lift = Math.sin(curve * Math.PI);
    if(pilotRef.current || dragged.current){
      const pv=pilotVelRef.current;
      const targetYaw=T.MathUtils.clamp(pv.vx*0.0022,-1.18,1.18);
      const targetPitch=0.22+T.MathUtils.clamp(pv.vy*0.0012,-0.45,0.45);
      const targetRoll=T.MathUtils.clamp(-pv.vx*0.0008,-0.38,0.38);
      const turnBlend=1-Math.exp(-dt*10);
      pv.yaw+=(targetYaw-pv.yaw)*turnBlend;
      pv.pitch+=(targetPitch-pv.pitch)*turnBlend;
      pv.roll+=(targetRoll-pv.roll)*turnBlend;
      bot.rotation.set(pv.pitch,pv.yaw,pv.roll);
    }else{
      bot.rotation.set(.22-ty*.23,.36+tx*.63+curve*Math.PI*2,-.11+.08*Math.sin(time*2)+lift*.45);
    }
    bot.position.y=.12*Math.sin(time*2.8)+lift*.42;
    bot.scale.setScalar((hover || pilotRef.current)?1.12:1);
    const rotorSpin = pilotRef.current ? 32 : 17;
    bot.children[1].rotation.y=time*rotorSpin+curve*12;
    bot.children[2].rotation.y=-bot.children[1].rotation.y;
    mini.render(botScene,lens);
    if (!button.classList.contains('has-courier-model')) button.classList.add('has-courier-model');
  }

  function updateResolution() {
    const compact = !homeRef.current || scrollY > innerHeight * 1.55;
    if (compact === backgroundMode || !width || !height) return;
    backgroundMode = compact;
    const pixels = compact ? 750_000 : 1_450_000;
    renderer.setPixelRatio(fitPixelRatio(width, height, pixels));
    renderer.setSize(width,height,false);
    nextCity = 0;
  }

  function tick(t){
    updateResolution();
    if (width && t >= nextCity) {
      const period = 1000 / Math.min(quality.fps, backgroundMode ? 45 : 60);
      drawCity(t);
      nextCity = (t - nextCity > period ? t : nextCity) + period;
    }
    if (pilotRef.current || drag || t >= nextBot) {
      drawBot(t);
      nextBot = t + (hover ? 28 : 48);
    }
    frame=requestAnimationFrame(tick);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    if(document.hidden) return;
    nextCity = nextBot = 0;
    if (!motion.matches) frame=requestAnimationFrame(tick);
    else {
      if (width) drawCity(performance.now());
      drawBot(performance.now());
    }
  }
  const resize=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    if (w === width && h === height) return;
    width = w;
    height = h;
    backgroundMode = undefined;
    updateResolution();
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
        pilotVelRef.current.vx=(e.clientX-drag.lx)*26;
        pilotVelRef.current.vy=(e.clientY-drag.ly)*26;
        drag.lx=e.clientX;
        drag.ly=e.clientY;
        button.classList.add("flying");
        button.style.transform="translate("+x+"px,"+y+"px)";
      }
    }
    if(motion.matches) return;
    tx=(e.clientX/innerWidth-.5)*2;
    ty=(.5-e.clientY/innerHeight)*2;
    hover=button.contains(e.target);
  }
  let trainTravel = 23;
  let upperTravel = 11;
  let upperBoostAt = -5000;
  const trainRaycaster = new T.Raycaster();
  const trainPointer = new T.Vector2();

  function onWindowClick(e) {
    if (!width || !height) return;
    if (e.target?.closest?.('button, a, input, textarea, select, [role="button"], .academic-stats-canvas, .trophy-embedded-section, .comic-book-stage')) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    trainPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    trainPointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    trainRaycaster.setFromCamera(trainPointer, camera);
    const hits = trainRaycaster.intersectObjects([train, upperTrain.mesh], false);
    if (hits.length > 0) {
      const hitUpper = hits[0].object === upperTrain.mesh;
      const targetTrain = hitUpper ? upperTrain : lowerTrain;
      cycleTrainTheme(targetTrain);
      if (hitUpper) {
        upperBoostAt = performance.now();
      } else {
        trainBoostRef.current = performance.now();
      }
      onTrainClick?.(targetTrain.themeIdx);
    }
  }

  window.addEventListener('pointermove',move);
  window.addEventListener('click',onWindowClick);
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('change',refresh);
  button.addEventListener('click',refresh);
  return ()=>{
    window.removeEventListener('pointermove',move);
    window.removeEventListener('click',onWindowClick);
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
    button.classList.remove('has-courier-model');
    canvas.classList.remove('scene-ready');
    mini?.dispose();
    renderer.dispose();
  };
}
