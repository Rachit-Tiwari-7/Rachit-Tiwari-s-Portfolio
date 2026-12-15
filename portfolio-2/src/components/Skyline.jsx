import { afterPaint, reducedMotion } from '../utils/performance';
import { playSfx } from '../utils/sfx';
import {useEffect, useRef, useState} from 'react';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const BOT_QUIPS = [
  'CLICK TO FLY ✈️',
  '3AM PROD PUSH',
  'DELIVERING AI...',
  'PILOT ME →',
];

export default function Skyline({home, ready}) {
  const shade=useRef(null);
  const drone=useRef(null), roll=useRef(-5000), night=useRef(false);
  const moodRef=useRef('dawn'); // 'dawn' | 'midnight' | 'overdrive'
  const [mood,setMood]=useState('dawn');
  const [menuOpen,setMenuOpen]=useState(false);
  const [pilotMode,setPilotMode]=useState(false);
  const [touchPilot,setTouchPilot]=useState(false);
  const [hoverTarget,setHoverTarget]=useState(null); // { label, progress }
  const [quipIdx,setQuipIdx]=useState(0);
  const pilotRef=useRef(false);
  const touchPilotRef=useRef(false);
  const pilotVelRef=useRef({vx:0,vy:0,yaw:0.36,pitch:0.22,roll:-0.11});
  const trainBoostRef=useRef(0);
  const dragged=useRef(false);

  const midnight = mood !== 'dawn';

  function cycleMood(){
    const next = moodRef.current === 'dawn' ? 'midnight' : moodRef.current === 'midnight' ? 'overdrive' : 'dawn';
    moodRef.current = next;
    night.current = next !== 'dawn';
    setMood(next);
    roll.current = performance.now();
    playSfx('power');
  }

  function boostTrain(){
    trainBoostRef.current = performance.now();
    roll.current = performance.now();
    playSfx('boost');
    setMenuOpen(false);
  }

  function handleBotClick(event){
    if(event.detail && dragged.current) return;
    if(pilotRef.current){
      if (!touchPilotRef.current || event.detail === 0) exitPilotMode();
      return;
    }
    touchPilotRef.current=event.nativeEvent.pointerType==='touch';
    setTouchPilot(touchPilotRef.current);
    enterPilotMode();
  }

  function enterPilotMode(){
    setMenuOpen(false);
    setLoadScene(true);
    pilotRef.current=true;
    setPilotMode(true);
    roll.current=performance.now();
    playSfx('boost');
  }

  function exitPilotMode(){
    pilotRef.current=false;
    touchPilotRef.current=false;
    setPilotMode(false);
    setHoverTarget(null);
    const button=drone.current;
    if(button){
      button.classList.remove('piloting','flying');
      button.style.left='';
      button.style.top='';
      button.style.transform='';
      button.classList.toggle('docked', !home || scrollY >= innerHeight * 0.5);
    }
    playSfx('click');
  }
  const ref=useRef(null);
  const homeRef = useRef(home);
  const [loadScene, setLoadScene] = useState(ready);

  useEffect(() => {
    homeRef.current = home;
  }, [home]);

  useEffect(() => {
    if (ready) setLoadScene(true);
  }, [ready]);

  useEffect(() => {
    if (!loadScene) return;
    let disposed = false;
    let stopScene;
    const cancel = afterPaint(() => {
      import('./SkylineScene').then(({ mountSkyline }) => {
        if (disposed) return;
        stopScene = mountSkyline(ref.current, drone.current, {
          roll, night, moodRef, pilotRef, pilotVelRef, trainBoostRef, dragged, homeRef,
          onTrainClick: () => playSfx('power'),
        });
      });
    });
    return () => {
      disposed = true;
      cancel();
      stopScene?.();
    };
  }, [loadScene]);

  useEffect(()=>{
    const button=drone.current;
    function dock(){
      const screens=window.scrollY/innerHeight;
      const atHero=home && screens<.5;
      if (!pilotRef.current) button.classList.toggle('docked',!atHero);
      // Ease in as the hero leaves, then hold the same daylight tint.
      const t=home ? Math.min(1,Math.max(0,(screens-.15)/.85)) : 1;
      shade.current.style.opacity=midnight ? '0' : String(.30*t*t*(3-2*t));
    }
    dock();
    window.addEventListener('scroll',dock,{passive:true});
    window.addEventListener('resize',dock);
    return ()=>{
      window.removeEventListener('scroll',dock);
      window.removeEventListener('resize',dock);
    };
  },[home,midnight]);

  // Close bot menu on outside click or Escape
  useEffect(()=>{
    if(!menuOpen) return;
    const onDown=(e)=>{
      if(drone.current?.contains(e.target)) return;
      if(e.target.closest?.('.bot-action-menu')) return;
      setMenuOpen(false);
    };
    const onKey=(e)=>{
      if(e.key==='Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown',onDown);
    window.addEventListener('keydown',onKey);
    return ()=>{
      window.removeEventListener('pointerdown',onDown);
      window.removeEventListener('keydown',onKey);
    };
  },[menuOpen]);

  // Free-flight Pilot Mode: Arrow keys / WASD + hover-to-click navigation
  useEffect(()=>{
    if(!pilotMode) return;
    const button=drone.current;
    if(!button) return;

    const rect=button.getBoundingClientRect();
    let px=rect.left+rect.width/2;
    let py=rect.top+rect.height/2;
    let vx=0, vy=0;
    const keys=new Set();
    let activeTarget=null;
    let dwellStart=0;
    let nextHitTest=0;
    let targetLabel='';
    let lockedCooldownUntil=0;
    let rafId=0;
    let lastT=performance.now();
    let touch=null;

    button.classList.remove('docked');
    button.classList.add('piloting');

    const startTouch=(e)=>{
      if(e.pointerType!=='touch' || !e.isPrimary || touch) return;
      touchPilotRef.current=true;
      setTouchPilot(true);
      setHoverTarget(null);
      activeTarget=null;
      touch={id:e.pointerId, offsetX:px-e.clientX, offsetY:py-e.clientY, x:px, y:py};
      button.setPointerCapture(e.pointerId);
    };
    const moveTouch=(e)=>{
      if(touch?.id!==e.pointerId) return;
      touch.x=e.clientX+touch.offsetX;
      touch.y=e.clientY+touch.offsetY;
    };
    const endTouch=(e)=>{
      if(touch?.id!==e.pointerId) return;
      if(e.type==='pointerup'){
        px=clamp(e.clientX+touch.offsetX,44,innerWidth-44);
        py=clamp(e.clientY+touch.offsetY,44,innerHeight-44);
      }
      touch=null;
      vx=0;
      vy=0;
    };
    button.addEventListener('pointerdown',startTouch);
    button.addEventListener('pointermove',moveTouch);
    button.addEventListener('pointerup',endTouch);
    button.addEventListener('lostpointercapture',endTouch);

    const onKeyDown=(e)=>{
      const k=e.key.toLowerCase();
      if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){
        e.preventDefault();
        keys.add(k);
      } else if(e.key==='Escape'){
        e.preventDefault();
        exitPilotMode();
      }
    };
    const onKeyUp=(e)=>{
      keys.delete(e.key.toLowerCase());
    };
    const clearKeys=()=>keys.clear();
    window.addEventListener('blur',clearKeys);

    window.addEventListener('keydown',onKeyDown);
    window.addEventListener('keyup',onKeyUp);

    const step=(now)=>{
      const dt=Math.min(0.05,(now-lastT)/1000);
      lastT=now;

      let ax=0, ay=0;
      if(keys.has('arrowleft')||keys.has('a')) ax-=1;
      if(keys.has('arrowright')||keys.has('d')) ax+=1;
      if(keys.has('arrowup')||keys.has('w')) ay-=1;
      if(keys.has('arrowdown')||keys.has('s')) ay+=1;

      if(ax!==0 && ay!==0){ ax*=0.7071; ay*=0.7071; }
      const accel=1950;
      vx=(vx+ax*accel*dt)*Math.exp(-5.5*dt);
      vy=(vy+ay*accel*dt)*Math.exp(-5.5*dt);

      const nextX=clamp(touch ? touch.x : px+vx*dt,44,innerWidth-44);
      const nextY=clamp(touch ? touch.y : py+vy*dt,44,innerHeight-44);
      if(touch){
        vx=clamp((nextX-px)/Math.max(dt,0.01),-600,600);
        vy=clamp((nextY-py)/Math.max(dt,0.01),-600,600);
      }
      px=nextX;
      py=nextY;

      // Scroll the page smoothly when flying near bottom or top edges with user input
      if(py>=innerHeight-96 && (keys.has('arrowdown')||keys.has('s'))){
        window.scrollTo({top:window.scrollY+1050*dt,behavior:'instant'});
      } else if(py<=96 && (keys.has('arrowup')||keys.has('w'))){
        window.scrollTo({top:Math.max(0,window.scrollY-1050*dt),behavior:'instant'});
      }

      const tiltDeg=reducedMotion.matches?0:clamp(vx*0.04,-18,18);
      pilotVelRef.current.vx=vx;
      pilotVelRef.current.vy=vy;
      button.style.transform=`translate3d(${px}px,${py}px,0) rotate(${tiltDeg}deg)`;

      // Hit-test interactive buttons/links underneath the bot center
      if(!touchPilotRef.current && now>=lockedCooldownUntil && now>=nextHitTest){
        nextHitTest=now+75;
        const hits=document.elementsFromPoint(px,py);
        const found=hits.find((el)=>{
          if(el.closest('.courier,.bot-pilot-hud,.bot-action-menu')) return false;
          const clickable=el.closest('button, a[href], [role="button"]');
          if(!clickable) return false;
          const style=getComputedStyle(clickable);
          return style.visibility!=='hidden' && style.pointerEvents!=='none';
        });
        const targetEl=found ? found.closest('button, a[href], [role="button"]') : null;

        if(targetEl && targetEl===activeTarget){
          const elapsed=now-dwellStart;
          const pct=Math.min(1,elapsed/1050);
          setHoverTarget({label:targetLabel,progress:pct});
          if(pct>=1){
            playSfx('chime');
            lockedCooldownUntil=now+900;
            activeTarget=null;
            setHoverTarget(null);
            targetEl.click();
          }
        } else if(targetEl){
          activeTarget=targetEl;
          dwellStart=now;
          const rawLabel=(targetEl.getAttribute('aria-label')||targetEl.textContent||'TARGET').trim().replace(/\s+/g,' ');
          targetLabel=rawLabel.length>22 ? rawLabel.slice(0,22)+'…' : rawLabel;
          setHoverTarget({label:targetLabel,progress:0.05});
        } else {
          if(activeTarget){
            activeTarget=null;
            setHoverTarget(null);
          }
        }
      }

      rafId=requestAnimationFrame(step);
    };
    rafId=requestAnimationFrame(step);

    return ()=>{
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown',onKeyDown);
      window.removeEventListener('keyup',onKeyUp);
      window.removeEventListener('blur',clearKeys);
      button.removeEventListener('pointerdown',startTouch);
      button.removeEventListener('pointermove',moveTouch);
      button.removeEventListener('pointerup',endTouch);
      button.removeEventListener('lostpointercapture',endTouch);
      if(touch && button.hasPointerCapture(touch.id)) button.releasePointerCapture(touch.id);
    };
  },[pilotMode]);

  return <>
    <div className={`skyline${midnight?' midnight':''}${mood==='overdrive'?' overdrive':''}`} aria-hidden="true">
      <div className="sky-paint">
        <div className="night-disc"/>
        <svg viewBox="0 0 1440 700" preserveAspectRatio="none">
          <path fill="#ff937f" d="M0 240L120 224l81 3 68-26 50 1 40-30 96-8-40 19 61 2 44-11 100 5-190 30 60 2-201 30 83 6L0 308ZM1440 112l-180 22-23 20-118 12-37 17-121 18 84 2-251 43 216-15 430-46Z"/>
          <path fill="#ffcf83" d="M0 271l416-52-57 17 57-2-416 63zM1440 164l-426 66 211-20 215-19zM540 295l278-47-36 12 81-3z"/>
          <path fill="#ffd2a1" d="M0 320l823-88-156 26 79-2L0 356zM442 136l230-45-224 48z"/>
        </svg>
      </div>
      <canvas ref={ref} className="city-geometry"/>
      <svg viewBox="0 0 1440 700" preserveAspectRatio="none">
        <g fill="none" stroke="var(--ink)" strokeWidth="3">
          <path d="M-20 10 Q420 250 1010 -30 M520 -40 Q1090 300 1480 20 M750 -15 Q1200 350 1470 130"/>
          <path strokeWidth="1.6" d="M-20 25 Q420 280 1010 -30 M520 -30 Q1090 340 1480 20 M-10 260 Q220 200 400 -10"/>
        </g>
      </svg>
      <div ref={shade} className="city-shade"/>
    </div>
    <button ref={drone} className="courier" onClick={handleBotClick} type="button"
      aria-description="Activate pilot mode, then drag on a touch screen or use the arrow keys" aria-label="Fly Courier Bot" aria-pressed={pilotMode}>
      <canvas aria-hidden="true" className="courier-canvas"/>
      <span className="courier-fallback" aria-hidden="true">✈</span>
      {!pilotMode && (
        <span className="courier-thought-bubble" aria-hidden="true">
          fly me!
        </span>
      )}
      {pilotMode && hoverTarget ? (
        <span className="courier-lock-badge">
          <i className="courier-lock-fill" style={{width:`${Math.round(hoverTarget.progress*100)}%`}} />
          <b>LOCK: {hoverTarget.label}</b>
        </span>
      ) : !pilotMode ? (
        <span>{BOT_QUIPS[quipIdx]}</span>
      ) : null}
    </button>

    {pilotMode && (
      <div className="bot-pilot-hud" role="status" aria-live="polite">
        {touchPilot ? (
          <span>✈️ <strong>PILOT MODE</strong> · Drag the bot to fly</span>
        ) : (
          <span>✈️ <strong>PILOT MODE</strong> · Use <strong>Arrow Keys</strong> (or WASD) to fly · Hover any button to click it</span>
        )}
        <button type="button" className="bot-pilot-dock-btn" onClick={exitPilotMode}>
          {touchPilot ? 'DOCK BOT' : 'DOCK BOT (ESC)'}
        </button>
      </div>
    )}
  </>;
}
