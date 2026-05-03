import { useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Text, Html } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";

const voidVert = `
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const voidFrag = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  void main() {
    float rim = pow(1.0 - abs(dot(vNormal, vec3(0,0,1))), 2.5);
    vec2 uv2 = vUv * 4.0;
    uv2.x += uTime * 0.08; uv2.y += uTime * 0.05;
    float n = noise(uv2)*0.6 + noise(uv2*2.0 - uTime*0.1)*0.4;
    float n2 = noise(uv2*3.0 + uTime*0.06)*0.5;
    float stars = step(0.96, hash(floor(vUv * 200.0)));
    vec3 col = mix(vec3(0.0,0.15,0.5), vec3(0.6,0.0,0.8), n*0.7);
    col += vec3(0.0,0.85,1.0) * rim * 1.8;
    col += vec3(1.0,0.0,0.4) * n2 * 0.4;
    col += vec3(0.9,0.95,1.0) * stars * (0.6 + 0.4*sin(uTime*3.0 + vUv.x*50.0));
    col *= 0.9 + 0.1*sin(uTime*1.5);
    gl_FragColor = vec4(col, 0.6 + rim*0.4);
  }
`;

const ringVert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const ringFrag = `
  uniform float uTime; uniform vec3 uColor; uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    float flow = fract(vUv.x*3.0 - uTime*uSpeed);
    float glow = pow(sin(flow*3.14159), 3.0);
    float rim  = sin(vUv.x*3.14159*2.0);
    gl_FragColor = vec4(uColor*glow*2.5, glow*0.9*abs(rim));
  }
`;

const coreVert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const coreFrag = `
  uniform float uTime; varying vec2 vUv;
  void main() {
    vec2 c = vUv-0.5; float dist=length(c); float ang=atan(c.y,c.x);
    float swirl = sin(ang*8.0 - dist*22.0 + uTime*3.5)*0.5+0.5;
    float swirl2 = sin(ang*4.0 + dist*15.0 - uTime*2.0)*0.5+0.5;
    float hole  = smoothstep(0.0,0.16,dist)*smoothstep(0.5,0.26,dist);
    vec3 col = mix(vec3(0.0,0.7,1.0), vec3(0.7,0.0,1.0), swirl);
    col = mix(col, vec3(1.0,0.0,0.5), swirl2*0.3);
    col += vec3(0.0,1.0,0.9)*pow(1.0-dist*2.0,5.0);
    col += vec3(1.0,0.9,0.5)*pow(1.0-dist*2.0,8.0)*0.5;
    gl_FragColor = vec4(col, hole*0.95);
  }
`;

const starVert = `
  attribute float aSize; attribute float aBrightness; varying float vBrightness; uniform float uTime;
  void main() {
    vBrightness = aBrightness;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.7 + 0.3 * sin(uTime * 2.0 + aBrightness * 20.0);
    gl_PointSize = aSize * twinkle * (300.0 / -mvPosition.z);
    gl_Position  = projectionMatrix * mvPosition;
  }
`;
const starFrag = `
  varying float vBrightness;
  void main() {
    vec2 uv = gl_PointCoord - 0.5; float dist = length(uv);
    if (dist > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, dist) * vBrightness * 1.3;
    vec3 col = mix(vec3(0.4,0.6,1.0), vec3(0.9,0.7,1.0), vBrightness);
    col = mix(col, vec3(0.0,1.0,0.9), step(0.8, vBrightness)*0.3);
    gl_FragColor = vec4(col, alpha);
  }
`;

const nebulaVert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const nebulaFrag = `
  uniform float uTime; varying vec2 vUv;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.1;a*=0.5;}return v;}
  void main() {
    vec2 uv=vUv-0.5;
    float n1=fbm((uv+vec2(uTime*0.012,uTime*0.008))*2.5);
    float n2=fbm((uv+vec2(-uTime*0.007,uTime*0.011))*1.8+vec2(3.2,1.7));
    float n3=fbm((uv+vec2(uTime*0.005,-uTime*0.009))*3.2+vec2(1.1,4.3));
    float n4=fbm((uv+vec2(uTime*0.009,uTime*0.006))*2.0+vec2(5.0,2.0));
    float vignette=smoothstep(0.5,0.05,length(uv));
    vec3 col=vec3(0.5,0.0,0.8)*n1*0.7+vec3(0.0,0.5,1.0)*n2*0.6+vec3(0.0,0.8,0.6)*n3*0.35+vec3(1.0,0.0,0.4)*n4*0.25;
    col*=vignette*1.3;
    gl_FragColor=vec4(col,(n1*0.5+n2*0.3+n3*0.2)*vignette*0.65);
  }
`;

const shootVert = `attribute float aAlpha; varying float vAlpha; void main(){ vAlpha=aAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const shootFrag = `varying float vAlpha; void main(){ gl_FragColor=vec4(0.8,0.95,1.0,vAlpha); }`;

// ── HOLLOW PURPLE MERGE ──
const mergeVert = `varying vec2 vUv; varying vec3 vPos; void main(){ vUv=uv; vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const mergeFrag = `
  uniform float uTime; uniform vec3 uColor; uniform float uIntensity;
  varying vec2 vUv; varying vec3 vPos;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){
    float dist=length(vUv-0.5)*2.0;
    float rim=pow(1.0-abs(dot(normalize(vPos),vec3(0,0,1))),2.5);
    float n=noise(vUv*8.0+uTime*2.0)*0.5+noise(vUv*16.0-uTime*3.0)*0.3;
    float energy=rim*1.5+n*0.5;
    float core=smoothstep(0.5,0.0,dist)*0.8;
    vec3 col=uColor*(energy+core)*uIntensity;
    col+=vec3(1.0)*pow(core,3.0)*uIntensity*0.5;
    float alpha=(rim*0.7+core+n*0.3)*uIntensity;
    alpha=clamp(alpha,0.0,1.0);
    gl_FragColor=vec4(col,alpha);
  }
`;
const shockVert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const shockFrag = `
  uniform float uProgress; uniform float uTime;
  varying vec2 vUv;
  void main(){
    float dist=length(vUv-0.5)*2.0;
    float ring=smoothstep(0.02,0.0,abs(dist-uProgress*1.2))*step(0.01,uProgress);
    float inner=smoothstep(uProgress*1.2,0.0,dist)*0.3;
    vec3 col=mix(vec3(0.6,0.0,1.0),vec3(0.9,0.5,1.0),ring);
    float alpha=(ring*0.8+inner)*(1.0-uProgress);
    gl_FragColor=vec4(col,clamp(alpha,0.0,1.0));
  }
`;

function HollowPurpleMerge({ triggered, onComplete }) {
  const redRef=useRef();
  const blueRef=useRef();
  const purpleRef=useRef();
  const shockRef=useRef();
  const groupRef=useRef();
  const redMatRef=useRef();
  const blueMatRef=useRef();
  const purpleMatRef=useRef();
  const shockMatRef=useRef();
  const burstRef=useRef();
  const animRef=useRef({phase:'idle',progress:0});
  const prevTriggered=useRef(0);

  // Burst particles
  const BURST=80;
  const burstPos=useRef(new Float32Array(BURST*3));
  const burstVel=useRef([]);
  const burstAlpha=useRef(new Float32Array(BURST));

  useEffect(()=>{
    redMatRef.current=new THREE.ShaderMaterial({vertexShader:mergeVert,fragmentShader:mergeFrag,uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(1,0.1,0.15)},uIntensity:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    blueMatRef.current=new THREE.ShaderMaterial({vertexShader:mergeVert,fragmentShader:mergeFrag,uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0.1,0.3,1)},uIntensity:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    purpleMatRef.current=new THREE.ShaderMaterial({vertexShader:mergeVert,fragmentShader:mergeFrag,uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0.55,0.0,1.0)},uIntensity:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    shockMatRef.current=new THREE.ShaderMaterial({vertexShader:shockVert,fragmentShader:shockFrag,uniforms:{uProgress:{value:0},uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    if(redRef.current)redRef.current.material=redMatRef.current;
    if(blueRef.current)blueRef.current.material=blueMatRef.current;
    if(purpleRef.current)purpleRef.current.material=purpleMatRef.current;
    if(shockRef.current)shockRef.current.material=shockMatRef.current;
    // init burst
    for(let i=0;i<BURST;i++){burstPos.current[i*3]=-999;burstPos.current[i*3+1]=0;burstPos.current[i*3+2]=0;burstAlpha.current[i]=0;burstVel.current.push({x:(Math.random()-0.5)*0.15,y:(Math.random()-0.5)*0.15,z:(Math.random()-0.5)*0.08});}
    return()=>{redMatRef.current?.dispose();blueMatRef.current?.dispose();purpleMatRef.current?.dispose();shockMatRef.current?.dispose();};
  },[]);

  useFrame(({clock})=>{
    const t=clock.getElapsedTime();
    const a=animRef.current;
    if(triggered>prevTriggered.current){prevTriggered.current=triggered;a.phase='converge';a.progress=0;a.startTime=t;}
    if(a.phase==='idle')return;

    const elapsed=t-a.startTime;
    [redMatRef,blueMatRef,purpleMatRef].forEach(m=>{if(m.current)m.current.uniforms.uTime.value=t;});
    if(shockMatRef.current)shockMatRef.current.uniforms.uTime.value=t;

    if(a.phase==='converge'){
      // Phase 1: 0-1.2s — spheres fly in from sides
      const p=Math.min(elapsed/1.2,1);
      const ease=1-Math.pow(1-p,3); // easeOutCubic
      const startX=8;
      if(redRef.current){redRef.current.position.x=-startX*(1-ease);redRef.current.visible=true;}
      if(blueRef.current){blueRef.current.position.x=startX*(1-ease);blueRef.current.visible=true;}
      if(redMatRef.current)redMatRef.current.uniforms.uIntensity.value=0.5+p*0.5;
      if(blueMatRef.current)blueMatRef.current.uniforms.uIntensity.value=0.5+p*0.5;
      // Shrink as they approach
      const sc=0.6+0.4*(1-ease);
      if(redRef.current)redRef.current.scale.setScalar(sc);
      if(blueRef.current)blueRef.current.scale.setScalar(sc);
      if(purpleRef.current)purpleRef.current.visible=false;
      if(p>=1){a.phase='merge';a.startTime=t;}
    }
    else if(a.phase==='merge'){
      // Phase 2: 0-0.6s — collapse and form purple sphere
      const p=Math.min(elapsed/0.6,1);
      const ease=p*p; // easeInQuad
      if(redRef.current){redRef.current.scale.setScalar(0.6*(1-ease));redRef.current.position.x=0;}
      if(blueRef.current){blueRef.current.scale.setScalar(0.6*(1-ease));blueRef.current.position.x=0;}
      if(redMatRef.current)redMatRef.current.uniforms.uIntensity.value=1-ease;
      if(blueMatRef.current)blueMatRef.current.uniforms.uIntensity.value=1-ease;
      if(purpleRef.current){purpleRef.current.visible=true;purpleRef.current.scale.setScalar(ease*1.2);}
      if(purpleMatRef.current)purpleMatRef.current.uniforms.uIntensity.value=ease*1.5;
      if(p>=1){a.phase='explode';a.startTime=t;
        if(redRef.current)redRef.current.visible=false;
        if(blueRef.current)blueRef.current.visible=false;
        // init burst particles
        for(let i=0;i<BURST;i++){burstPos.current[i*3]=0;burstPos.current[i*3+1]=0;burstPos.current[i*3+2]=0;burstAlpha.current[i]=1;}
      }
    }
    else if(a.phase==='explode'){
      // Phase 3: 0-1.5s — purple sphere pulses, shockwave, burst particles
      const p=Math.min(elapsed/1.8,1);
      const pulse=1.2+Math.sin(t*12)*0.15*(1-p);
      if(purpleRef.current)purpleRef.current.scale.setScalar(pulse*(1-p*0.3));
      if(purpleMatRef.current)purpleMatRef.current.uniforms.uIntensity.value=(1.5-p*1.2);
      if(shockMatRef.current){shockMatRef.current.uniforms.uProgress.value=p;}
      if(shockRef.current){shockRef.current.visible=true;shockRef.current.scale.setScalar(1+p*6);}
      // Burst particles
      for(let i=0;i<BURST;i++){
        const v=burstVel.current[i];
        burstPos.current[i*3]+=v.x*(1+p*2);burstPos.current[i*3+1]+=v.y*(1+p*2);burstPos.current[i*3+2]+=v.z;
        burstAlpha.current[i]=Math.max(0,(1-p)*0.8);
      }
      if(burstRef.current?.geometry){burstRef.current.geometry.attributes.position.needsUpdate=true;burstRef.current.geometry.attributes.aAlpha.needsUpdate=true;}
      if(p>=1){a.phase='fade';a.startTime=t;}
    }
    else if(a.phase==='fade'){
      const p=Math.min(elapsed/0.8,1);
      if(purpleRef.current)purpleRef.current.scale.setScalar((1-p)*0.9);
      if(purpleMatRef.current)purpleMatRef.current.uniforms.uIntensity.value=(1-p)*0.3;
      if(shockRef.current){shockRef.current.visible=p<0.5;}
      if(p>=1){a.phase='idle';if(purpleRef.current)purpleRef.current.visible=false;if(shockRef.current)shockRef.current.visible=false;if(onComplete)onComplete();}
    }
  });

  return(
    <group ref={groupRef} position={[0,0,0.5]}>
      <mesh ref={redRef} visible={false}><sphereGeometry args={[0.8,32,32]}/><meshBasicMaterial transparent/></mesh>
      <mesh ref={blueRef} visible={false}><sphereGeometry args={[0.8,32,32]}/><meshBasicMaterial transparent/></mesh>
      <mesh ref={purpleRef} visible={false}><sphereGeometry args={[1.0,48,48]}/><meshBasicMaterial transparent/></mesh>
      <mesh ref={shockRef} visible={false} rotation={[0,0,0]}><planeGeometry args={[5,5]}/><meshBasicMaterial transparent/></mesh>
      <points ref={burstRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[burstPos.current,3]}/>
          <bufferAttribute attach="attributes-aAlpha" args={[burstAlpha.current,1]}/>
        </bufferGeometry>
        <pointsMaterial color="#aa44ff" size={0.08} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false}/>
      </points>
    </group>
  );
}

// ── ORBITING DOTS (new) ──────────────────────
function OrbitDots() {
  const groupRef = useRef();
  const DOTS = 12;
  const dots = Array.from({length: DOTS}, (_, i) => ({
    angle:  (i / DOTS) * Math.PI * 2,
    radius: 3.2 + (i % 3) * 0.3,
    speed:  0.3 + (i % 4) * 0.15,
    size:   0.04 + Math.random() * 0.06,
    color:  i % 4 === 0 ? "#00ddff" : i % 4 === 1 ? "#a000ff" : i % 4 === 2 ? "#ff0066" : "#ffaa00",
  }));

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.children.forEach((mesh, i) => {
      const d = dots[i];
      const a = d.angle + t * d.speed;
      mesh.position.x = Math.cos(a) * d.radius;
      mesh.position.y = Math.sin(a) * d.radius * 0.35; // ellipse orbit
      mesh.position.z = Math.sin(a) * 0.5;
    });
  });

  return (
    <group ref={groupRef}>
      {dots.map((d, i) => (
        <mesh key={i}>
          <sphereGeometry args={[d.size, 8, 8]}/>
          <meshBasicMaterial color={d.color} transparent opacity={0.85}/>
        </mesh>
      ))}
    </group>
  );
}

function EnergyRing({ radius, tube, color, speed, tiltX=0, tiltY=0 }) {
  const meshRef = useRef(); const matRef = useRef();
  useEffect(() => {
    matRef.current = new THREE.ShaderMaterial({
      vertexShader:ringVert, fragmentShader:ringFrag,
      uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(color)},uSpeed:{value:speed}},
      transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide,
    });
    if(meshRef.current) meshRef.current.material=matRef.current;
    return()=>matRef.current?.dispose();
  },[]);
  useFrame(({clock})=>{
    if(matRef.current) matRef.current.uniforms.uTime.value=clock.getElapsedTime();
    if(meshRef.current) meshRef.current.rotation.z+=0.004*speed;
  });
  return <mesh ref={meshRef} rotation={[tiltX,tiltY,0]}><torusGeometry args={[radius,tube,3,120]}/><meshBasicMaterial transparent/></mesh>;
}

function Nebula() {
  const meshRef=useRef(); const matRef=useRef();
  useEffect(()=>{
    matRef.current=new THREE.ShaderMaterial({vertexShader:nebulaVert,fragmentShader:nebulaFrag,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    if(meshRef.current) meshRef.current.material=matRef.current;
    return()=>matRef.current?.dispose();
  },[]);
  useFrame(({clock})=>{if(matRef.current) matRef.current.uniforms.uTime.value=clock.getElapsedTime();});
  return <mesh ref={meshRef} position={[0,0,-8]}><planeGeometry args={[80,50]}/><meshBasicMaterial transparent/></mesh>;
}

function StarDust() {
  const pointsRef=useRef(); const matRef=useRef();
  const COUNT=2500;
  const positions=useRef(new Float32Array(COUNT*3));
  const sizes=useRef(new Float32Array(COUNT));
  const brightness=useRef(new Float32Array(COUNT));
  const initialized=useRef(false);
  if(!initialized.current){
    initialized.current=true;
    for(let i=0;i<COUNT;i++){
      const spread=30;
      positions.current[i*3]=(Math.random()-0.5)*spread;
      positions.current[i*3+1]=(Math.random()-0.5)*spread;
      positions.current[i*3+2]=(Math.random()-0.5)*spread*0.4;
      const r=Math.random();
      sizes.current[i]=r<0.92?0.1+Math.random()*0.2:r<0.99?0.25+Math.random()*0.25:0.35+Math.random()*0.15;
      brightness.current[i]=0.2+Math.random()*0.4;
    }
  }
  useEffect(()=>{
    matRef.current=new THREE.ShaderMaterial({vertexShader:starVert,fragmentShader:starFrag,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
    if(pointsRef.current) pointsRef.current.material=matRef.current;
    return()=>matRef.current?.dispose();
  },[]);
  useFrame(({clock})=>{if(matRef.current) matRef.current.uniforms.uTime.value=clock.getElapsedTime();});
  return(
    <points ref={pointsRef} renderOrder={-1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position"    args={[positions.current,3]}/>
        <bufferAttribute attach="attributes-aSize"       args={[sizes.current,1]}/>
        <bufferAttribute attach="attributes-aBrightness" args={[brightness.current,1]}/>
      </bufferGeometry>
      <meshBasicMaterial transparent/>
    </points>
  );
}

function ShootingStars() {
  const geomRef=useRef(); const matRef=useRef(); const linesRef=useRef();
  const MAX=6,SEG=12,VC=MAX*SEG;
  const posArr=useRef(new Float32Array(VC*3));
  const alphaArr=useRef(new Float32Array(VC));
  const stars=useRef(Array.from({length:MAX},()=>({active:false,life:0})));
  const spawn=()=>{const s=stars.current.find(s=>!s.active);if(!s)return;s.active=true;s.x=(Math.random()-0.5)*28;s.y=6+Math.random()*4;s.z=-2-Math.random()*4;s.vx=(Math.random()-0.5)*0.18;s.vy=-(0.12+Math.random()*0.12);s.life=0;s.maxLife=60+Math.random()*60;};
  useEffect(()=>{
    matRef.current=new THREE.ShaderMaterial({vertexShader:shootVert,fragmentShader:shootFrag,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
    if(linesRef.current) linesRef.current.material=matRef.current;
    spawn();
    const id=setInterval(()=>{if(Math.random()<0.6)spawn();},1800);
    return()=>{clearInterval(id);matRef.current?.dispose();};
  },[]);
  useFrame(()=>{
    let vi=0;
    for(const s of stars.current){
      if(!s.active){for(let k=0;k<SEG;k++){posArr.current[vi*3+2]=-999;alphaArr.current[vi]=0;vi++;}continue;}
      s.life++;s.x+=s.vx;s.y+=s.vy;
      const p=s.life/s.maxLife;
      const fade=p<0.2?p/0.2:p>0.7?1-(p-0.7)/0.3:1;
      for(let k=0;k<SEG;k++){const t=k/(SEG-1);posArr.current[vi*3]=s.x-s.vx*t*SEG*0.6;posArr.current[vi*3+1]=s.y-s.vy*t*SEG*0.6;posArr.current[vi*3+2]=s.z;alphaArr.current[vi]=(1-t)*fade*0.9;vi++;}
      if(s.life>=s.maxLife)s.active=false;
    }
    if(geomRef.current){geomRef.current.attributes.position.needsUpdate=true;geomRef.current.attributes.aAlpha.needsUpdate=true;}
  });
  return(
    <lineSegments ref={linesRef}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" args={[posArr.current,3]}/>
        <bufferAttribute attach="attributes-aAlpha"   args={[alphaArr.current,1]}/>
      </bufferGeometry>
      <meshBasicMaterial transparent/>
    </lineSegments>
  );
}

function ChromaFlash({ triggered }) {
  const [active,setActive]=useState(false);
  const [progress,setProgress]=useState(0);
  const rafRef=useRef(null);
  useEffect(()=>{
    if(!triggered)return;
    if(rafRef.current)cancelAnimationFrame(rafRef.current);
    setActive(true);setProgress(0);
    let start=null;
    const animate=ts=>{if(!start)start=ts;const p=Math.min((ts-start)/1600,1);setProgress(p);if(p<1)rafRef.current=requestAnimationFrame(animate);else{setActive(false);setProgress(0);}};
    rafRef.current=requestAnimationFrame(animate);
    return()=>{if(rafRef.current)cancelAnimationFrame(rafRef.current);};
  },[triggered]);
  if(!active)return null;
  const ease=1-Math.pow(progress,2.5);
  const split=ease*22,glow=ease*0.9,blur=ease*4,scale=1+ease*0.015;
  return(
    <Html fullscreen style={{pointerEvents:"none"}}>
      <div style={{position:"absolute",inset:0,overflow:"hidden",transform:`scale(${scale})`,transformOrigin:"center"}}>
        <div style={{position:"absolute",inset:0,background:"rgba(255,20,0,0.22)",transform:`translateX(-${split}px)`,mixBlendMode:"screen",opacity:glow,filter:`blur(${blur*0.6}px)`}}/>
        <div style={{position:"absolute",inset:0,background:"rgba(0,140,255,0.22)",transform:`translateX(${split}px)`,mixBlendMode:"screen",opacity:glow,filter:`blur(${blur*0.6}px)`}}/>
        <div style={{position:"absolute",inset:0,background:"rgba(0,255,120,0.08)",transform:`translateY(-${split*0.3}px)`,mixBlendMode:"screen",opacity:glow*0.5}}/>
        <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at center,rgba(255,255,255,0.5) 0%,rgba(255,120,0,0.15) 35%,transparent 70%)",opacity:glow,filter:`blur(${blur}px)`}}/>
        <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,0.6) 100%)",opacity:ease*0.7}}/>
        <div style={{position:"absolute",inset:0,backgroundImage:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.08) 2px,rgba(0,0,0,0.08) 4px)",opacity:ease*0.6}}/>
      </div>
    </Html>
  );
}

function HUD({ visible, isMobile }) {
  const [tick,setTick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>setTick(t=>t+1),1200);return()=>clearInterval(id);},[]);
  if(!visible)return null;
  const coords=`X:${(Math.sin(tick*0.3)*180).toFixed(2)}° Y:${(Math.cos(tick*0.2)*90).toFixed(2)}°`;
  const epoch=`T-${String(tick*137+4829).padStart(6,"0")}`;
  const fs=isMobile?"clamp(7px,2.2vw,10px)":"clamp(9px,1.1vw,11px)";
  const pad=isMobile?"clamp(8px,2vw,12px)":"clamp(16px,2vw,24px)";
  const vPad=isMobile?"clamp(8px,1.5vh,12px)":"clamp(16px,2vh,24px)";
  return(
    <Html fullscreen style={{pointerEvents:"none"}}>
      <div style={{position:"absolute",inset:0,fontFamily:"'Space Grotesk',monospace",fontSize:fs,color:"rgba(0,220,255,0.65)",letterSpacing:"0.1em"}}>
        <div style={{position:"absolute",top:vPad,left:pad}}>
          <div style={{textShadow:"0 0 8px rgba(0,220,255,0.5)"}}>DHRUV — TIMELINE</div>
          <div style={{marginTop:3,color:"rgba(160,0,255,0.7)",textShadow:"0 0 6px rgba(160,0,255,0.3)"}}>{epoch}</div>
          {!isMobile&&<div style={{marginTop:2,color:"rgba(0,220,255,0.5)"}}>{coords}</div>}
        </div>
        <div style={{position:"absolute",top:vPad,right:pad,textAlign:"right"}}>
          <div style={{color:"rgba(0,255,180,0.7)",textShadow:"0 0 8px rgba(0,255,150,0.3)"}}>● SYSTEM ONLINE</div>
          {!isMobile&&<div style={{marginTop:4,color:"rgba(0,220,255,0.55)"}}>TIMELINE v1.0</div>}
          <div style={{marginTop:2,color:"rgba(255,170,0,0.6)",textShadow:"0 0 6px rgba(255,170,0,0.2)"}}>PORTAL STABLE</div>
        </div>
        <div style={{position:"absolute",bottom:vPad,left:pad}}>
          <div style={{color:"rgba(0,220,255,0.7)",textShadow:"0 0 10px rgba(0,220,255,0.4)"}}>[ CLICK TO ENTER ]</div>
          {!isMobile&&<div style={{marginTop:4,color:"rgba(160,0,255,0.5)"}}>ERA: PRESENT</div>}
        </div>
        <div style={{position:"absolute",bottom:vPad,right:pad,textAlign:"right"}}>
          {!isMobile&&<div style={{color:"rgba(0,220,255,0.55)"}}>SCROLL TO TRAVEL</div>}
          <div style={{marginTop:4,color:"rgba(255,0,100,0.6)",textShadow:"0 0 6px rgba(255,0,100,0.3)"}}>⚠ VOID DETECTED</div>
        </div>
        <div style={{position:"absolute",left:0,right:0,height:"1px",background:"linear-gradient(to right,transparent,rgba(0,220,255,0.2),rgba(160,0,255,0.15),transparent)",top:`${30+(tick%40)*1.75}%`,transition:"top 1.2s linear"}}/>
      </div>
    </Html>
  );
}

// ── VOICE INTRO (module-level flag prevents StrictMode double-play) ──
let __voiceSpoken = false;
function useVoiceIntro() {
  useEffect(() => {
    return () => {
      // Cancel any in-progress speech on unmount
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);
  const speak=(text)=>{
    if(__voiceSpoken||typeof window==='undefined'||!window.speechSynthesis)return;
    __voiceSpoken=true;
    window.speechSynthesis.cancel(); // kill any queued utterances first
    const trySpeak=()=>{
      const synth=window.speechSynthesis;
      synth.cancel(); // ensure clean slate
      const voices=synth.getVoices();
      const utter=new SpeechSynthesisUtterance(text);
      const preferred=voices.find(v=>/Google UK English Male|Daniel|Microsoft Mark|en.*GB|en.*US/i.test(v.name+v.lang)&&!/female/i.test(v.name));
      if(preferred)utter.voice=preferred;
      utter.rate=0.88;
      utter.pitch=0.9;
      utter.volume=0.8;
      synth.speak(utter);
    };
    if(window.speechSynthesis.getVoices().length>0)trySpeak();
    else window.speechSynthesis.onvoiceschanged=trySpeak;
  };
  return speak;
}

export default function PortalScene({ onEnterPast }) {
  const groupRef=useRef(); const portalGroup=useRef();
  const sphereRef=useRef(); const coreRef=useRef();
  const textRef=useRef(); const subRef=useRef();
  const light1Ref=useRef(); const light2Ref=useRef();
  const clicked=useRef(false); const mouse=useRef({x:0,y:0});
  const voidMatRef=useRef(); const coreMatRef=useRef();
  const voiceIntro=useVoiceIntro();

  const [hovered,setHovered]=useState(false);
  const [typedText,setTypedText]=useState("");
  const [typedSub,setTypedSub]=useState("");
  const [chromaTrigger,setChromaTrigger]=useState(0);
  const [entryMerge,setEntryMerge]=useState(0);
  const [hudVisible,setHudVisible]=useState(false);
  const [fadeOut,setFadeOut]=useState(false);
  const portalRevealed=useRef(false);

  const MAIN_TEXT="ENTER THE TIMELINE";
  const SUB_TEXT="— click the void to begin —";
  const {camera,size}=useThree();
  const isMobile=size.width<768;
  const isPortrait=size.height>size.width;

  useEffect(()=>{
    voidMatRef.current=new THREE.ShaderMaterial({vertexShader:voidVert,fragmentShader:voidFrag,uniforms:{uTime:{value:0}},transparent:true,side:THREE.BackSide,depthWrite:false});
    if(sphereRef.current) sphereRef.current.material=voidMatRef.current;
    coreMatRef.current=new THREE.ShaderMaterial({vertexShader:coreVert,fragmentShader:coreFrag,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
    if(coreRef.current) coreRef.current.material=coreMatRef.current;
    return()=>{voidMatRef.current?.dispose();coreMatRef.current?.dispose();};
  },[]);

  // Adapt camera FOV for portrait/mobile
  useEffect(()=>{
    if(isPortrait) camera.fov=90;
    else if(isMobile) camera.fov=85;
    else camera.fov=75;
    camera.updateProjectionMatrix();
  },[isMobile,isPortrait,camera]);

  // Auto-trigger entry merge on mount — portal stays hidden until merge completes
  useEffect(()=>{
    if(!portalGroup.current)return;
    portalGroup.current.scale.set(0,0,0);
    // Trigger the merge animation after a brief delay
    const t0=setTimeout(()=>setEntryMerge(1),400);
    return()=>clearTimeout(t0);
  },[]);

  const onMergeComplete=()=>{
    if(portalRevealed.current)return;
    portalRevealed.current=true;
    // Portal sphere scales in from the purple merge result
    if(portalGroup.current){
      gsap.to(portalGroup.current.scale,{x:1,y:1,z:1,duration:1.8,ease:"elastic.out(1,0.7)"});
    }
    setTimeout(()=>setHudVisible(true),1200);
    let i=0;
    const t1=setTimeout(()=>{const iv=setInterval(()=>{i++;setTypedText(MAIN_TEXT.slice(0,i));if(i>=MAIN_TEXT.length)clearInterval(iv);},65);},600);
    let j=0;
    const t2=setTimeout(()=>{const iv=setInterval(()=>{j++;setTypedSub(SUB_TEXT.slice(0,j));if(j>=SUB_TEXT.length)clearInterval(iv);},45);},600+MAIN_TEXT.length*65+400);
    // Voice intro — cinematic welcome
    setTimeout(()=>voiceIntro("Welcome to the Timeline. You have entered Dhruv's dimension. A space where code, creativity, and vision converge. Explore the void. Discover what lies within."),1500);
  };

  const handleClick = () => {
    if (clicked.current) return;
    clicked.current = true;
    setChromaTrigger(v => v + 1);
    // Quick fade-to-black then swap — no slow camera zoom
    setTimeout(() => setFadeOut(true), 300);
    setTimeout(() => { if (onEnterPast) onEnterPast(); }, 1100);
  };

  useFrame(({clock})=>{
    const t=clock.getElapsedTime();
    if(voidMatRef.current) voidMatRef.current.uniforms.uTime.value=t;
    if(coreMatRef.current) coreMatRef.current.uniforms.uTime.value=t;
    if(sphereRef.current){
      sphereRef.current.rotation.y=t*0.05;
      sphereRef.current.rotation.x=t*0.02;
      // breathing scale
      if(!clicked.current){
        const breath=1+Math.sin(t*0.9)*0.025;
        sphereRef.current.scale.setScalar(breath);
      }
    }
    if(coreRef.current){const s=1+Math.sin(t*2)*0.06;coreRef.current.scale.set(s,s,s);}
    if(light1Ref.current) light1Ref.current.intensity=3+Math.sin(t*2.5);
    if(light2Ref.current) light2Ref.current.intensity=2+Math.sin(t*1.8+1)*0.8;
    if(textRef.current)   textRef.current.position.y=-3.3+Math.sin(t*0.8)*0.1;
    if(subRef.current)    subRef.current.position.y=-3.75+Math.sin(t*0.8+1)*0.1;
    if(groupRef.current){
      groupRef.current.rotation.x+=(-mouse.current.y*0.08-groupRef.current.rotation.x)*0.04;
      groupRef.current.rotation.y+=(mouse.current.x*0.08-groupRef.current.rotation.y)*0.04;
    }
  });

  return(
    <>
      <Nebula/><StarDust/><ShootingStars/>
      <group ref={groupRef} onPointerMove={e=>{mouse.current.x=(e.clientX/window.innerWidth)*2-1;mouse.current.y=-(e.clientY/window.innerHeight)*2+1;}}>
        <ambientLight intensity={0.1}/>
        <pointLight ref={light1Ref} position={[0,0,0.5]}  color="#00ddff" intensity={4} distance={12}/>
        <pointLight ref={light2Ref} position={[0,0,-1]}   color="#a000ff" intensity={3} distance={10}/>
        <ChromaFlash triggered={chromaTrigger}/>
        <HollowPurpleMerge triggered={entryMerge} onComplete={onMergeComplete}/>
        <HUD visible={hudVisible} isMobile={isMobile}/>
        <group ref={portalGroup}>
          <mesh ref={sphereRef} onClick={handleClick}
            onPointerEnter={()=>{setHovered(true);document.body.style.cursor="pointer";}}
            onPointerLeave={()=>{setHovered(false);document.body.style.cursor="default";}}>
            <sphereGeometry args={[2.6,64,64]}/><meshBasicMaterial transparent/>
          </mesh>
          <mesh ref={coreRef} onClick={handleClick}>
            <planeGeometry args={[3.2,3.2]}/><meshBasicMaterial transparent/>
          </mesh>
          <OrbitDots/>
          <EnergyRing radius={2.65} tube={0.02}  color="#00ddff" speed={1.0} tiltX={0}            tiltY={0}/>
          <EnergyRing radius={2.65} tube={0.015} color="#a000ff" speed={1.6} tiltX={Math.PI*0.33} tiltY={0}/>
          <EnergyRing radius={2.65} tube={0.012} color="#ff0066" speed={2.2} tiltX={-Math.PI*0.2} tiltY={Math.PI*0.15}/>
          <EnergyRing radius={2.65} tube={0.01}  color="#00ffaa" speed={0.7} tiltX={Math.PI*0.5}  tiltY={Math.PI*0.1}/>
          <EnergyRing radius={2.65} tube={0.008} color="#ffaa00" speed={1.9} tiltX={Math.PI*0.15} tiltY={Math.PI*0.4}/>
        </group>
        <Text ref={textRef} position={[0,isPortrait?-3.8:-3.3,0]} fontSize={isMobile?0.22:0.28}
          color={hovered?"#00ddff":"#e0e8ff"} letterSpacing={0.22} anchorX="center" anchorY="middle"
          outlineColor="#00ddff" outlineOpacity={hovered?0.4:0.15} outlineWidth={0.006}>
          {typedText}
        </Text>
        <Text ref={subRef} position={[0,isPortrait?-4.15:-3.75,0]} fontSize={isMobile?0.1:0.13}
          color="#8888aa" letterSpacing={0.1} anchorX="center" anchorY="middle">
          {typedSub}
        </Text>
      </group>
      {/* Fade-to-black overlay for seamless scene transition */}
      <Html fullscreen style={{pointerEvents:"none"}}>
        <div style={{
          position:"fixed",inset:0,
          background:"#000",
          opacity:fadeOut?1:0,
          transition:"opacity 0.8s ease-in",
          pointerEvents:"none",
          zIndex:9999,
        }}/>
      </Html>
    </>
  );
}