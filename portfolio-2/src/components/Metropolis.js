import * as T from 'three';

// The painted detail stays on the walls. Only the structures that project
// from them (balconies, service pipes, sign boxes) need actual geometry.
function paint(width, height, draw) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext('2d');
  draw(ctx, (x,y,w,h,color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  });
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.MeshBasicMaterial({map:texture});
}

function facade(p, index, random) {
  const wall = ['#304486','#233670','#155483','#32377a'][index];
  const edge = ['#4670d9','#3865b3','#238fb1','#6054a0'][index];
  return paint(384,1536,(ctx,rect) => {
    rect(0,0,384,1536,wall);
    rect(0,0,15,1536,p.ink);
    rect(15,0,6,1536,edge);
    for(let row=0;row<16;row++){
      const y=row*96;
      rect(0,y,384,7,p.ink);
      rect(0,y+7,384,9,p.night);
      rect(0,y+91,384,5,edge);
      const bays=index%2?3:5;
      const width=324/bays;
      for(let i=0;i<bays;i++){
        const x=29+i*width;
        const light=random();
        const tint=light<.48?p.night:light<.73?'#2669bc':light<.87?p.mint:light<.95?p.coral:p.mustard;
        rect(x,y+24,width-7,56,p.ink);
        rect(x+5,y+29,width-17,44,tint);
        rect(x+5,y+29,width-17,8,'#12143566');
        rect(x+width*.54,y+27,4,48,p.ink);
        rect(x,y+80,width-5,3,edge);
        if(random()>.65) {
          for(let k=0;k<4;k++) rect(x+4,y+32+6*k,width-14,3,p.ink);
        }
        if(random()>.84){
          rect(x,y+52,46,32,p.ink);
          rect(x+3,y+55,40,25,edge);
          for(let j=0;j<5;j++) rect(x+8,y+59+j*4,29,2,p.night);
        }
      }
      if(row%3===0) {
        rect(12,y+73,360,16,p.ink);
        rect(12,y+73,360,4,edge);
      }
    }
    ctx.fillStyle='#10103e52';
    ctx.beginPath();
    ctx.moveTo(0,230); ctx.lineTo(384,70); ctx.lineTo(384,850); ctx.lineTo(0,1030);
    ctx.fill();
    for (let i=0;i<2;i++){
      rect(352+i*14,0,11,1536,p.ink);
      rect(354+i*14,0,4,1536,edge);
      for(let k=0;k<18;k++) rect(350+i*14,k*90,14,7,p.night);
    }
  });
}

function lettering(p,text,color) {
  return paint(192,768,(ctx,rect)=>{
    rect(0,0,192,768,p.ink);
    rect(8,8,176,752,color);
    rect(16,16,160,736,p.ink);
    rect(21,21,150,726,color);
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='900 124px "Yu Gothic",sans-serif';
    ctx.fillStyle=p.ink;
    [...text].forEach((letter,i)=>ctx.fillText(letter,96,149+i*148,134));
    rect(30,665,132,66,p.ink);
    ctx.fillStyle=color;
    ctx.font='bold 40px monospace';
    ctx.fillText('◆ RT',96,700);
    for(const x of [33,159]) for(const y of [35,649]) rect(x-4,y-4,8,8,p.ink);
  });
}

export function metropolis(p,blocks) {
  let seed=211;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const group=new T.Group();
  const walls=[0,1,2,3].map(i=>facade(p,i,random));
  const plane=new T.PlaneGeometry();
  function panel(parent,material,x,y,z,w,h) {
    const mesh=new T.Mesh(plane,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,1);
    parent.add(mesh);
    return mesh;
  }
  // Reuse four printed wall patterns over a staggered street grid.
  const fronts=walls.map(()=>[]);
  const structure=blocks(box=>{
    for(let layer=0;layer<3;layer++){
      const z=-15+layer*6;
      let x=-31;
      while(x<31) {
        const w=1.55+random()*2.1;
        x+=w*.5;
        const top=(random()-.5)*5+Math.min(4,Math.abs(x)*.32)-layer*1.9;
        const depth=1+random();
        const front=z+random()*1.2;
        const h=w*4;
        box(x,top-9,front-depth/2,w,18,depth,layer===0?p.panel:p.night);
        fronts[Math.floor(random()*4)].push(new T.Matrix4().makeScale(w,h,1).setPosition(x,top-h/2,front+.012));
        box(x,top,front-depth/2,w+.09,.09,depth+.08,p.ink);
        box(x,top+.04,front+.05,w,.028,.04,layer?p.cobalt:p.mint);
        // Rooftop service huts, railings, signal aerials and water tanks.
        const roof=x+w*(random()-.5)*.5;
        box(roof,top+.23,front-.51,w*.39,.46,.85,p.night);
        for(let k=0;k<4;k++) box(roof,top+.1+k*.078,front-.075,w*.32,.025,.033,'#4762a4');
        const mast=x-w*.34;
        const height=.45+random()*1.25;
        box(mast,top+height/2,front-.2,.033,height,.04,p.ink);
        for(let k=0;k<3;k++) box(mast,top+height-.15-k*.12,front-.2,.42-k*.07,.026,.025,p.ink);
        box(mast,top+height,front-.2,.072,.08,.06,p.coral);
        if(random()>.5) {
          box(x+.54,top+.59,front-.56,.58,.72,.6,p.panel);
          for(const dy of [.28,.64,.96]) box(x+.54,top+dy,front-.56,.64,.05,.64,p.ink);
        }
        if(layer>0){
          for(let j=0;j<8;j++) box(x+w*(j/8-.5),top+.12,front,.022,.24,.02,p.ink);
          box(x,top+.24,front,w,.025,.024,p.ink);
        }
        x+=w*.5+.08;
      }
    }
  });
  group.add(structure);
  fronts.forEach((matrices,i)=>{
    const windows=new T.InstancedMesh(plane,walls[i],matrices.length);
    matrices.forEach((matrix,k)=>windows.setMatrixAt(k,matrix));
    group.add(windows);
  });
  const signs=[];
  const sides=[-1,1].map((side,i)=>{
    const sideGroup=new T.Group();
    group.add(sideGroup);
    sideGroup.rotation.y=-side*.38;
    panel(sideGroup,walls[i+1],side*1.63,0,0,3.26,13.04);
    const fittings=blocks(box=>{
      box(side*1.63,0,-1.5,3.3,14,2.98,p.night);
      box(0,0,0,.13,14,.18,p.ink);
      box(-side*.04,0,.12,.04,14,.05,p.cyan);
      for(let j=-4;j<=4;j++){
        const y=j*1.63;
        box(side*1.5,y,.2,3.2,.14,.55,p.ink);
        box(side*1.5,y+.04,.49,3.2,.036,.04,j%2?p.cobalt:p.coral);
        for(let k=0;k<10;k++) box(side*k*.21,y+.23,.42,.025,.44,.035,p.ink);
        box(side*1.05,y+.45,.42,2.16,.045,.045,p.ink);
      }
      for(let j=0;j<3;j++){
        const y=2.15-j*2.63+i*.27;
        const x=side*(j===1?.32:-.43);
        for(const dy of [-.76,.76]) box(x+side*.34,y+dy,.38,.85,.09,.15,p.ink);
        box(x,y,.57,.63,2.27,.36,p.ink);
        box(x-side*.31,y,.59,.033,2.1,.26,p.cobalt);
        const colors=[p.coral,p.mustard,p.mint,p.mustard,p.coral,p.cyan];
        const names=['電脳商店','ゲーム館','音楽喫茶','夜行電車','中央通り','写真工房'];
        const n=i*3+j;
        signs.push(panel(sideGroup,lettering(p,names[n],colors[n]),x,y,.76,.55,2.19));
      }
    });
    sideGroup.add(fittings);
    return sideGroup;
  });
  return {group,signs,layout(aspect) {
    sides.forEach((side,i)=>{
      const scale=Math.min(1,aspect*.77);
      side.scale.set(scale,Math.max(.78,scale),scale);
      side.position.set((i?1:-1)*(4.5*aspect-.47*scale),0,1.42);
    });
  }};
}
