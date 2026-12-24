"use client";

import { useEffect, useRef } from "react";

type Vector = readonly [number, number, number];
type Point = { x: number; y: number; depth: number };
const TAU = Math.PI * 2;
const GOLD = "255,190,108";
const ICE = "116,204,255";
const AQUA = "93,234,218";

// Deterministic geometry: the animation is a visual metaphor, not live data.
const stars = Array.from({ length: 95 }, (_, i) => ({
  x: ((i * 449 + 173) % 997) / 997,
  y: ((i * 227 + 71) % 991) / 991,
  size: 0.5 + (i % 4) * 0.19,
  phase: i * 1.7,
}));
const dots: Vector[] = Array.from({ length: 520 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 520;
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
});
const connections = [[11, 90], [34, 165], [82, 298], [120, 410], [181, 307], [201, 361], [253, 472], [329, 459], [75, 218], [142, 276], [32, 178], [280, 485]] as const;
const majorNodes = [11,34,82,90,120,142,165,181,201,218,253,276,298,307,329,361,410,459,472,485];
const signals = [34,82,142,201,307,410,472];
const latitude: Vector[][] = Array.from({length:9},(_,i)=>{
  const angle = -Math.PI/2 + (i+1)*Math.PI/10;
  return Array.from({length:81},(_,j)=>[Math.cos(angle)*Math.cos(j*TAU/80),Math.sin(angle),Math.cos(angle)*Math.sin(j*TAU/80)]);
});
const longitude: Vector[][] = Array.from({length:14},(_,i)=>{
  const angle=i*TAU/14;
  return Array.from({length:55},(_,j)=>{const phi=-Math.PI/2+j*Math.PI/54;return [Math.cos(phi)*Math.cos(angle),Math.sin(phi),Math.cos(phi)*Math.sin(angle)];});
});
const orbit = (angle:number, tilt:number, radius:number): Vector => [
  Math.cos(angle)*radius, Math.sin(angle)*radius*Math.sin(tilt), Math.sin(angle)*radius*Math.cos(tilt)
];

export function drawDataRealm(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  if (w <= 0 || h <= 0) return;
  ctx.clearRect(0,0,w,h);
  const narrow = w < 620;
  const cx = w*(narrow ? 0.50 : 0.715);
  const cy = h*(narrow ? 0.34 : 0.49);
  const reveal = 1 - Math.exp(-Math.max(0,time)*1.8);
  const radius = Math.min(w*(narrow?0.34:0.235),h*(narrow?0.29:0.37))*(0.88+0.12*reveal);
  // Small continuous rotation rather than a progress sweep; no timed navigation.
  const rotation = time*0.115 + 0.49;
  const c = Math.cos(rotation), s = Math.sin(rotation);
  const ct = Math.cos(0.30), st = Math.sin(0.30);
  function project(v: Vector, rotate=true): Point {
    const [x,y,z] = v;
    const rx = rotate ? x*c+z*s : x;
    const rz = rotate ? -x*s+z*c : z;
    const ry = y*ct-rz*st;
    const depth = y*st+rz*ct;
    const perspective = 3.9/(3.9-depth);
    return {x:cx+rx*radius*perspective,y:cy-ry*radius*perspective,depth};
  }
  function line(points: Point[], color:string, alpha:number, width=0.8) {
    if(!points.length)return;
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
    ctx.strokeStyle="rgba("+color+","+alpha+")";ctx.lineWidth=width;ctx.stroke();
  }
  function dot(p:Point, size:number, color:string, opacity:number) {
    ctx.beginPath();ctx.arc(p.x,p.y,size,0,TAU);ctx.fillStyle="rgba("+color+","+opacity+")";ctx.fill();
  }
  // Deep field: a restrained constellation, not fake records or readouts.
  for(const star of stars){
    const opacity=0.09+0.13*(0.5+0.5*Math.sin(time*0.48+star.phase));
    dot({x:star.x*w,y:star.y*h,depth:0},star.size,ICE,opacity);
  }
  // A perspective plane underneath the atlas reinforces depth and scale.
  const horizon = h*(narrow?0.53:0.61);
  const gridTop = horizon+6;
  for(let i=-11;i<=11;i++){
    line([{x:cx+i*radius*.065,y:gridTop,depth:0},{x:cx+i*radius*.65,y:h,depth:0}],ICE,0.105,.6);
  }
  for(let i=1;i<=11;i++){
    const y=gridTop+(h-gridTop)*Math.pow(i/11,2.5);
    line([{x:0,y,depth:0},{x:w,y,depth:0}],ICE,0.035+0.055*i/11,.65);
  }
  // A subtle atmosphere separates the rotating data atlas from the field.
  const halo=ctx.createRadialGradient(cx,cy,radius*.09,cx,cy,radius*1.7);
  halo.addColorStop(0,"rgba(44,133,223,0.17)");halo.addColorStop(0.55,"rgba(36,110,205,0.09)");halo.addColorStop(1,"rgba(22,82,156,0)");
  ctx.fillStyle=halo;ctx.fillRect(cx-radius*1.7,cy-radius*1.7,radius*3.4,radius*3.4);
  // Fine orbital paths, rendered without shadows or expensive blur filters.
  for (const [tilt,rad,alpha] of [[.22,1.30,.21],[-.46,1.50,.13],[.83,1.64,.10]] as const){
    const points=Array.from({length:115},(_,i)=>project(orbit(i*TAU/114,tilt,rad),false));
    line(points,ICE,alpha,.75);
  }
  // Batch the mesh into two strokes; avoids thousands of canvas draw calls per frame.
  const mesh = [...latitude, ...longitude].map(curve => curve.map(v => project(v)));
  for (const front of [false, true]) {
    ctx.beginPath();
    for (const points of mesh) {
      for (let i = 1; i < points.length; i++) {
        if (((points[i-1].depth + points[i].depth) / 2 > 0) !== front) continue;
        ctx.moveTo(points[i-1].x, points[i-1].y);
        ctx.lineTo(points[i].x, points[i].y);
      }
    }
    ctx.strokeStyle = "rgba(" + ICE + "," + (front ? .17 : .055) + ")";
    ctx.lineWidth = .65;
    ctx.stroke();
  }
  const projected=dots.map(v=>project(v));
  for(const p of projected) {
    const front=(p.depth+1)/2;
    dot(p,0.52+front*0.83,ICE,.16+front*.51);
  }
  // Curved signal paths rise off the sphere and carry small travelling pulses.
  connections.forEach(([a,b],i)=>{
    const va=dots[a], vb=dots[b];
    const points=Array.from({length:31},(_,j)=>{
      const t=j/30, lift=1+0.31*Math.sin(Math.PI*t);
      const x=(1-t)*va[0]+t*vb[0], y=(1-t)*va[1]+t*vb[1], z=(1-t)*va[2]+t*vb[2];
      const length=Math.hypot(x,y,z)||1;
      return project([x/length*lift,y/length*lift,z/length*lift]);
    });
    const tone=i%5===0?GOLD:i%3===0?AQUA:ICE;
    const front=points.some(p=>p.depth>.1);
    line(points,tone,front?.47:.12,front?1.05:.65);
    const phase=(time*.19+i*.173)%1;
    const index=Math.floor(phase*(points.length-1));
    const pulse=points[index];
    if(pulse.depth>-.08){dot(pulse,4.5,tone,.09);dot(pulse,1.7,tone,.91);}
  });
  for(const index of majorNodes){
    const p=projected[index];
    if(p.depth<-0.10)continue;
    const tone=index%5===0?GOLD:index%3===0?AQUA:ICE;
    const pulse=.5+.5*Math.sin(time*1.45+index);
    dot(p,5+pulse*2,tone,.075);
    dot(p,2.2,tone,.88);
    if(signals.includes(index)) {ctx.beginPath();ctx.arc(p.x,p.y,6+pulse*3,0,TAU);ctx.strokeStyle="rgba("+tone+",0.26)";ctx.lineWidth=.8;ctx.stroke();}
  }
  for(let i=0;i<3;i++){
    const p=project(orbit(time*(i%2?.28:-.23)+i*2.16,[.22,-.46,.83][i],[1.30,1.50,1.64][i]),false);
    const tone=i===1?GOLD:AQUA;
    dot(p,6,tone,.10);dot(p,2.3,tone,.95);
  }
}

export default function DataRealmCanvas() {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=canvasRef.current;
    const ctx=canvas?.getContext("2d");
    if(!canvas||!ctx)return;
    let width=0,height=0,frame=0,last=0,elapsed=0;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const paint=()=>drawDataRealm(ctx,width,height,reduced.matches?2.5:elapsed);
    const resize=()=>{
      const box=canvas.getBoundingClientRect();
      width=box.width;height=box.height;
      const dpr=Math.min(window.devicePixelRatio||1,1.75);
      canvas.width=Math.max(1,Math.round(width*dpr));
      canvas.height=Math.max(1,Math.round(height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);paint();
    };
    const loop=(now:number)=>{
      if(reduced.matches||document.hidden){frame=0;return;}
      if(!last)last=now;
      // Limit drawing to ~30 fps and do not jump after tab suspension.
      if(now-last>=32){elapsed+=Math.min((now-last)/1000,.08);last=now;paint();}
      frame=requestAnimationFrame(loop);
    };
    const restart=()=>{
      if(frame)cancelAnimationFrame(frame);
      frame=0;last=0;paint();
      if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(loop);
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    resize();restart();
    reduced.addEventListener("change",restart);
    document.addEventListener("visibilitychange",restart);
    return ()=>{if(frame)cancelAnimationFrame(frame);observer.disconnect();reduced.removeEventListener("change",restart);document.removeEventListener("visibilitychange",restart);};
  },[]);
  return <canvas ref={canvasRef} className="rivalmap-realm__canvas" aria-hidden="true"/>;
}
