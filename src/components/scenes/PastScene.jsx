import{useRef,useState,useEffect,useMemo}from"react";
import{useFrame,useThree}from"@react-three/fiber";
import{Text,Html}from"@react-three/drei";
import*as THREE from"three";
import gsap from"gsap";
import TouchRotator from"../TouchRotator";

const nebV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const nebF=`
uniform float uTime;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.1;a*=0.5;}return v;}
void main(){
  vec2 uv=vUv-0.5;float t=uTime*0.02;
  float n1=fb(uv*2.5+vec2(t,t*0.7)),n2=fb(uv*3.0+vec2(-t*0.8,t*0.5)+3.0),n3=fb(uv*1.8+vec2(t*0.3,-t*0.6)+7.0);
  vec3 c=vec3(0.02,0.01,0.005);
  c+=vec3(0.6,0.25,0.05)*n1*0.5+vec3(0.8,0.4,0.08)*n2*0.35+vec3(0.4,0.15,0.03)*n3*0.3+vec3(1.0,0.7,0.3)*pow(n1*n2,2.0)*0.6;
  c*=smoothstep(0.6,0.0,length(uv));
  float s=step(0.97,h(floor(vUv*300.0)));
  c+=s*vec3(1.0,0.85,0.6)*0.3*(0.5+0.5*sin(uTime+h(floor(vUv*300.0))*30.0));
  gl_FragColor=vec4(c,1.0);
}`;

function Nebula(){
  const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:nebV,fragmentShader:nebF,uniforms:{uTime:{value:0}},depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<mesh ref={r} position={[0,0,-10]}><planeGeometry args={[80,50]}/><meshBasicMaterial/></mesh>;
}

// ═══ ANCIENT SIGIL — central hero ═══
const sigilV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const sigilF=`
uniform float uTime;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){
  vec2 uv=vUv*2.0-1.0;float d=length(uv);float a=atan(uv.y,uv.x);
  float ring1=smoothstep(0.02,0.0,abs(d-0.8))*0.8;
  float ring2=smoothstep(0.015,0.0,abs(d-0.6))*0.6;
  float ring3=smoothstep(0.01,0.0,abs(d-0.4))*0.5;
  float runes=smoothstep(0.01,0.0,abs(d-0.7))*step(0.7,sin(a*12.0+uTime*0.5))*0.7;
  float inner=smoothstep(0.01,0.0,abs(d-0.5))*step(0.6,cos(a*8.0-uTime*0.8))*0.5;
  float glow=exp(-d*2.5)*0.3*(0.8+0.2*sin(uTime*2.0));
  float total=ring1+ring2+ring3+runes+inner+glow;
  vec3 col=mix(vec3(1.0,0.4,0.05),vec3(1.0,0.8,0.3),d)*total;
  col+=vec3(1.0,0.6,0.1)*glow*2.0;
  float alpha=total*smoothstep(1.0,0.3,d);
  gl_FragColor=vec4(col,alpha);
}`;

function AncientSigil(){
  const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:sigilV,fragmentShader:sigilF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{
    if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();
    if(r.current)r.current.rotation.z=clock.getElapsedTime()*0.08;
  });
  return<mesh ref={r} position={[0,1.2,-1]} rotation={[0.3,0,0]}><planeGeometry args={[5,5]}/><meshBasicMaterial transparent/></mesh>;
}

// ═══ FIRE COLUMN ═══
function FireColumn({x,z,height=3}){
  const r=useRef();
  useFrame(({clock})=>{if(r.current){const t=clock.getElapsedTime();r.current.scale.y=1+Math.sin(t*3+x)*0.15;r.current.material.opacity=0.12+Math.sin(t*2+z)*0.05;}});
  return(
    <group position={[x,-2,z]}>
      <mesh><cylinderGeometry args={[0.22,0.26,height,8]}/><meshStandardMaterial color="#7d6050" roughness={0.8} metalness={0.1}/></mesh>
      <mesh ref={r} position={[0,height/2+0.5,0]}><cylinderGeometry args={[0.15,0.01,1.5,8]}/><meshBasicMaterial color="#ff6622" transparent opacity={0.15} blending={THREE.AdditiveBlending}/></mesh>
      <pointLight position={[0,height/2+0.5,0]} color="#ff8833" intensity={2} distance={5}/>
      <mesh position={[0,-0.1,0]}><boxGeometry args={[0.7,0.2,0.7]}/><meshStandardMaterial color="#5a4030" roughness={0.95}/></mesh>
    </group>
  );
}

// ═══ RUNE CIRCLE on ground ═══
const runeV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const runeF=`
uniform float uTime;varying vec2 vUv;
void main(){
  vec2 uv=vUv*2.0-1.0;float d=length(uv);float a=atan(uv.y,uv.x);
  float ring=smoothstep(0.02,0.0,abs(d-0.9))*0.6+smoothstep(0.015,0.0,abs(d-0.7))*0.4;
  float marks=step(0.8,sin(a*16.0+uTime*0.3))*smoothstep(0.02,0.0,abs(d-0.8))*0.5;
  float glow=exp(-d*3.0)*0.2*(0.7+0.3*sin(uTime*1.5));
  float total=ring+marks+glow;
  vec3 col=vec3(1.0,0.5,0.1)*total;
  gl_FragColor=vec4(col,total*smoothstep(1.0,0.5,d));
}`;

function RuneCircle({y=-1.99,scale=3}){
  const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:runeV,fragmentShader:runeF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();if(r.current)r.current.rotation.z=clock.getElapsedTime()*-0.05;});
  return<mesh ref={r} position={[0,y,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[scale,scale]}/><meshBasicMaterial transparent/></mesh>;
}

// ═══ EMBERS ═══
const eV=`attribute float aSize;attribute float aSpeed;attribute float aOffset;uniform float uTime;varying float vA;
void main(){vec3 p=position;p.x+=sin(uTime*aSpeed+aOffset)*1.2;p.y+=mod(uTime*aSpeed*0.3+aOffset,8.0)-4.0;p.z+=cos(uTime*aSpeed*0.5+aOffset)*0.8;
vA=0.2+0.15*sin(uTime*2.0+aOffset);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=aSize*(250.0/-mv.z);gl_Position=projectionMatrix*mv;}`;
const eF=`varying float vA;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float g=smoothstep(0.5,0.0,d);float c=smoothstep(0.15,0.0,d);
vec3 col=mix(vec3(1.0,0.4,0.05),vec3(1.0,0.8,0.3),c)+vec3(1.0,0.9,0.7)*c*0.5;gl_FragColor=vec4(col,g*vA);}`;

function Embers(){
  const r=useRef(),mt=useRef();const N=500;
  const d=useMemo(()=>{const p=new Float32Array(N*3),s=new Float32Array(N),sp=new Float32Array(N),o=new Float32Array(N);
    for(let i=0;i<N;i++){p[i*3]=(Math.random()-0.5)*20;p[i*3+1]=(Math.random()-0.5)*10;p[i*3+2]=(Math.random()-0.5)*14;s[i]=2+Math.random()*6;sp[i]=0.15+Math.random()*0.4;o[i]=Math.random()*Math.PI*2;}
    return{p,s,sp,o};},[]);
  useEffect(()=>{mt.current=new THREE.ShaderMaterial({vertexShader:eV,fragmentShader:eF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});if(r.current)r.current.material=mt.current;return()=>mt.current?.dispose();},[]);
  useFrame(({clock})=>{if(mt.current)mt.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<points ref={r}><bufferGeometry><bufferAttribute attach="attributes-position" args={[d.p,3]}/><bufferAttribute attach="attributes-aSize" args={[d.s,1]}/><bufferAttribute attach="attributes-aSpeed" args={[d.sp,1]}/><bufferAttribute attach="attributes-aOffset" args={[d.o,1]}/></bufferGeometry><meshBasicMaterial transparent/></points>;
}

// ═══ FOG ═══
const fV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const fF=`uniform float uTime;uniform float uOp;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.1;a*=0.5;}return v;}
void main(){vec2 uv=vUv-0.5;float f=fb((uv+vec2(uTime*0.015,uTime*0.008))*2.0)*0.6+fb((uv+vec2(-uTime*0.01,uTime*0.012))*1.5+3.1)*0.4;
float v=smoothstep(0.8,0.15,length(uv));vec3 c=mix(vec3(0.8,0.3,0.05),vec3(1.0,0.6,0.15),f);gl_FragColor=vec4(c,f*v*uOp*0.45);}`;

function Fog({y,op,sc=1}){
  const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:fV,fragmentShader:fF,uniforms:{uTime:{value:0},uOp:{value:op}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<mesh ref={r} position={[0,y,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[30*sc,20*sc]}/><meshBasicMaterial transparent/></mesh>;
}

// ═══ MEMORY RELIC ═══
function Relic({position,color,shape,title,memory,index}){
  const mr=useRef(),gr=useRef(),br=useRef(),or=useRef();
  const[hov,setH]=useState(false),[open,setO]=useState(false);
  const geo=useMemo(()=>{
    if(shape==="stone")return new THREE.DodecahedronGeometry(0.35,0);if(shape==="crystal")return new THREE.OctahedronGeometry(0.32,0);
    if(shape==="scroll")return new THREE.CylinderGeometry(0.12,0.12,0.6,8);if(shape==="clock")return new THREE.TorusGeometry(0.28,0.06,8,32);
    return new THREE.BoxGeometry(0.35,0.35,0.35);},[shape]);
  useFrame(({clock})=>{const t=clock.getElapsedTime();
    if(mr.current){mr.current.position.y=position[1]+Math.sin(t*0.8+index)*0.15;mr.current.rotation.y+=0.012;mr.current.rotation.x=Math.sin(t*0.5+index)*0.1;}
    if(gr.current){gr.current.material.opacity=(hov?0.5:0.2)+Math.sin(t*2+index)*0.06;gr.current.scale.setScalar((hov?1.2:1)+Math.sin(t*1.5)*0.05);}
    if(br.current){br.current.scale.y=2.5+Math.sin(t*1.5+index)*0.5;br.current.material.opacity=0.06+Math.sin(t*2+index)*0.03;}
    if(or.current){or.current.rotation.y=t*0.5+index;or.current.rotation.x=Math.sin(t*0.3+index)*0.5;}});
  return(
    <group position={position}>
      <mesh ref={br} position={[0,2,0]}><cylinderGeometry args={[0.015,0.015,5,4]}/><meshBasicMaterial color={color} transparent opacity={0.06}/></mesh>
      <mesh ref={or}><torusGeometry args={[0.7,0.008,8,32]}/><meshBasicMaterial color={color} transparent opacity={hov?0.4:0.15} blending={THREE.AdditiveBlending}/></mesh>
      <mesh ref={gr}><sphereGeometry args={[0.6,16,16]}/><meshBasicMaterial color={color} transparent opacity={0.2} side={THREE.BackSide}/></mesh>
      <mesh ref={mr} geometry={geo} onClick={e=>{e.stopPropagation();setO(o=>!o);}} onPointerEnter={()=>{setH(true);document.body.style.cursor="pointer";}} onPointerLeave={()=>{setH(false);document.body.style.cursor="default";}}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hov?1.2:0.5} roughness={0.2} metalness={0.8}/></mesh>
      <pointLight color={color} intensity={hov?2:0.8} distance={4}/>
      <Text position={[0,-0.8,0]} fontSize={0.09} color={hov?"#fff":"rgba(255,200,100,0.7)"} anchorX="center" anchorY="middle" letterSpacing={0.08}>{title}</Text>
      {open&&<Html position={[0,1.2,0]} center distanceFactor={6} style={{pointerEvents:"none"}}>
        <div style={{background:"rgba(10,5,0,0.94)",border:`1px solid ${color}55`,borderRadius:10,padding:"16px 22px",minWidth:200,maxWidth:250,fontFamily:"'Space Grotesk',monospace",boxShadow:`0 0 40px ${color}33, inset 0 0 20px ${color}11`,backdropFilter:"blur(14px)"}}>
          <div style={{color,fontSize:10,letterSpacing:"0.2em",marginBottom:8,textShadow:`0 0 12px ${color}55`}}>{title}</div>
          <div style={{color:"rgba(255,220,160,0.9)",fontSize:11,lineHeight:1.6}}>{memory}</div>
        </div></Html>}
    </group>);
}

// ═══ CONNECTION LINES between relics ═══
function ConnectionLines(){
  const r=useRef();const pts=[[-3.5,0,-1],[3.2,-0.2,-0.5],[0.5,0.3,1.5],[-1.5,-0.1,2.5]];
  useFrame(({clock})=>{if(r.current)r.current.material.opacity=0.06+Math.sin(clock.getElapsedTime()*1.5)*0.03;});
  const geo=useMemo(()=>{const g=new THREE.BufferGeometry();const p=[];
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){p.push(...pts[i],...pts[j]);}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;},[]);
  return<lineSegments ref={r} geometry={geo}><lineBasicMaterial color="#ff8833" transparent opacity={0.08} blending={THREE.AdditiveBlending}/></lineSegments>;
}

const MEMORIES=[
  {position:[-3.5,0,-1],color:"#ff5522",shape:"stone",title:"FIRST CODE",memory:"Hello World in C++. 2019. The moment everything changed.",index:0},
  {position:[3.2,-0.2,-0.5],color:"#22ccff",shape:"crystal",title:"FIRST PROJECT",memory:"A calculator app. Ugly but mine. Ran it 100 times just to watch it work.",index:1},
  {position:[0.5,0.3,1.5],color:"#ffdd00",shape:"clock",title:"THE SHIFT",memory:"The night I decided to build things, not just study them.",index:2},
  {position:[-1.5,-0.1,2.5],color:"#cc44ff",shape:"scroll",title:"INSPIRATION",memory:"Found a YouTube channel at 2AM. Coded till sunrise. Never looked back.",index:3},
];

export default function PastScene({onNext}){
  const g=useRef();
  const{camera,size}=useThree();
  const[hud,setHud]=useState(false),[fade,setFade]=useState(true);
  const mob=size.width<768;

  useEffect(()=>{camera.position.set(0,1,12);camera.lookAt(0,0,0);
    gsap.to(camera.position,{z:6,y:0.5,duration:2.8,ease:"power2.out",onComplete:()=>setHud(true)});
    setTimeout(()=>setFade(false),100);},[]);

  useFrame(({clock})=>{camera.position.y=0.5+Math.sin(clock.getElapsedTime()*0.4)*0.08;});

  const fs=mob?"clamp(7px,2.2vw,10px)":"clamp(9px,1.1vw,11px)",pd=mob?"clamp(8px,2vw,12px)":"clamp(16px,2vw,24px)";
  return(
    <group>
      <TouchRotator targetRef={g} sensitivity={3.5} maxX={0.6} maxY={0.35}/>
      <Nebula/><ambientLight intensity={0.3} color="#ff9944"/>
      <directionalLight position={[5,8,5]} intensity={1.5} color="#ffcc88"/>
      <pointLight position={[-6,2,0]} color="#ff6622" intensity={2} distance={14}/>
      <pointLight position={[0,4,-4]} color="#ffaa44" intensity={1.2} distance={12}/>
      <group ref={g}>
        <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2,0]}><planeGeometry args={[50,50]}/><meshStandardMaterial color="#3d2a18" roughness={1}/></mesh>
        <AncientSigil/><RuneCircle y={-1.98} scale={6}/><RuneCircle y={-1.97} scale={3.5}/>
        <FireColumn x={-4} z={-3} height={4}/><FireColumn x={-4} z={0} height={3.5}/><FireColumn x={-4} z={3} height={2.8}/>
        <FireColumn x={4} z={-3} height={3.8}/><FireColumn x={4} z={0} height={4.2}/><FireColumn x={4} z={3} height={2}/>
        <FireColumn x={-2} z={-5} height={3}/><FireColumn x={2} z={-5} height={2.5}/><FireColumn x={0} z={-6} height={3.5}/>
        <Fog y={-1.5} op={1.4} sc={1.3}/><Fog y={-0.5} op={0.9} sc={1.1}/><Fog y={0.5} op={0.5} sc={0.9}/>
        <Embers/><ConnectionLines/>
        <Text position={[0,3.8,-2]} fontSize={0.22} color="rgba(255,190,100,0.8)" letterSpacing={0.35} anchorX="center" anchorY="middle" outlineColor="#ff8800" outlineOpacity={0.2} outlineWidth={0.005}>ERA: PAST</Text>
        <Text position={[0,3.35,-2]} fontSize={0.11} color="rgba(255,160,70,0.5)" letterSpacing={0.15} anchorX="center" anchorY="middle">2019 — The Beginning</Text>
        {MEMORIES.map((m,i)=><Relic key={i}{...m}/>)}
      </group>
      {hud&&<Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"absolute",inset:0,fontFamily:"'Space Grotesk',monospace",fontSize:fs,letterSpacing:"0.08em"}}>
        <div style={{position:"absolute",top:pd,left:pd,color:"rgba(255,160,60,0.65)"}}><div style={{textShadow:"0 0 8px rgba(255,140,40,0.4)"}}>DHRUV — TIMELINE</div><div style={{marginTop:3,color:"rgba(255,120,40,0.55)"}}>ERA: PAST</div>{!mob&&<div style={{marginTop:2,color:"rgba(255,200,80,0.4)"}}>2019 — THE BEGINNING</div>}</div>
        <div style={{position:"absolute",top:pd,right:pd,textAlign:"right",color:"rgba(255,160,60,0.55)"}}><div style={{color:"rgba(255,200,80,0.75)",textShadow:"0 0 8px rgba(255,180,60,0.3)"}}>● MEMORY ACTIVE</div>{!mob&&<div style={{marginTop:4}}>TIMELINE v1.0</div>}</div>
        <div style={{position:"absolute",bottom:pd,left:0,right:0,textAlign:"center",color:"rgba(255,160,60,0.4)"}}>{mob?"SWIPE TO EXPLORE · PINCH TO ZOOM · TAP RELICS":"DRAG TO EXPLORE · SCROLL TO ZOOM · CLICK RELICS"}</div>
        <div style={{position:"absolute",bottom:pd,right:pd,color:"#fff",cursor:"pointer",pointerEvents:"all",background:"linear-gradient(135deg,rgba(255,120,30,0.85),rgba(255,60,80,0.85))",border:"1px solid rgba(255,180,80,0.6)",padding:"10px 24px",borderRadius:6,fontSize:fs,fontWeight:700,letterSpacing:"0.18em",transition:"all 0.3s",boxShadow:"0 0 20px rgba(255,100,30,0.4),inset 0 1px 0 rgba(255,255,255,0.15)",textShadow:"0 1px 3px rgba(0,0,0,0.4)",animation:"btnPulse 2s ease-in-out infinite"}} onClick={onNext}
          onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.08)";e.currentTarget.style.boxShadow="0 0 35px rgba(255,100,30,0.6),inset 0 1px 0 rgba(255,255,255,0.2)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 0 20px rgba(255,100,30,0.4),inset 0 1px 0 rgba(255,255,255,0.15)";}}>▶ PRESENT</div>
      </div></Html>}
      <Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"fixed",inset:0,background:"#0a0500",opacity:fade?1:0,transition:"opacity 1.5s ease-out",pointerEvents:"none",zIndex:9999}}/></Html>
    </group>);
}