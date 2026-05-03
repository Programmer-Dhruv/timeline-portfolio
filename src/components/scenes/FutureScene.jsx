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
  vec2 uv=vUv-0.5;float t=uTime*0.015;
  float n1=fb(uv*2.0+vec2(t,t*0.5)),n2=fb(uv*2.8+vec2(-t*0.6,t*0.3)+5.0),n3=fb(uv*1.5+vec2(t*0.2,-t*0.4)+9.0);
  vec3 c=vec3(0.02,0.01,0.04);
  c+=vec3(0.4,0.2,0.7)*n1*0.5+vec3(0.8,0.6,0.2)*n2*0.3+vec3(0.3,0.1,0.5)*n3*0.4+vec3(1.0,0.9,0.7)*pow(n1*n3,3.0)*0.8+vec3(0.6,0.4,1.0)*pow(n2,3.0)*0.3;
  c*=smoothstep(0.55,0.0,length(uv));
  float s=step(0.97,h(floor(vUv*400.0)));c+=s*vec3(0.9,0.85,1.0)*0.35*(0.5+0.5*sin(uTime*0.5+h(floor(vUv*400.0))*50.0));
  gl_FragColor=vec4(c,1.0);}`;

function CosmicNeb(){const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:nebV,fragmentShader:nebF,uniforms:{uTime:{value:0}},depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<mesh ref={r} position={[0,0,-10]}><planeGeometry args={[80,50]}/><meshBasicMaterial/></mesh>;}

// ═══ CRYSTAL PRISM — central hero ═══
const prismV=`varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const prismF=`
uniform float uTime;varying vec3 vN;varying vec3 vP;
void main(){
  float rim=pow(1.0-abs(dot(vN,vec3(0,0,1))),3.0);
  float pulse=0.5+0.5*sin(uTime*2.0+vP.y*4.0);
  float facet=abs(sin(vP.x*20.0+uTime))*abs(sin(vP.y*20.0-uTime*0.5))*0.3;
  vec3 c1=vec3(0.6,0.3,1.0)*rim*2.0;
  vec3 c2=vec3(1.0,0.8,0.3)*pulse*0.4;
  vec3 c3=vec3(0.8,0.6,1.0)*facet;
  vec3 core=vec3(1.0,0.95,0.8)*exp(-length(vP)*1.5)*0.5;
  vec3 col=c1+c2+c3+core;
  float alpha=rim*0.7+pulse*0.2+facet*0.15+0.1;
  gl_FragColor=vec4(col,alpha);}`;

function CrystalPrism(){
  const r=useRef(),m=useRef(),rr=useRef(),br=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:prismV,fragmentShader:prismF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{const t=clock.getElapsedTime();
    if(m.current)m.current.uniforms.uTime.value=t;
    if(r.current){r.current.rotation.y=t*0.15;r.current.rotation.x=Math.sin(t*0.1)*0.2;r.current.position.y=0.8+Math.sin(t*0.4)*0.15;}
    if(rr.current)rr.current.children.forEach((c,i)=>{c.rotation.x=t*(0.15+i*0.08);c.rotation.z=t*(0.1+i*0.06);c.rotation.y=t*(0.05+i*0.03);});
    if(br.current){br.current.scale.y=4+Math.sin(t*1.5)*0.5;br.current.material.opacity=0.04+Math.sin(t*2)*0.02;}});
  return(
    <group position={[0,0,0]}>
      <mesh ref={r}><octahedronGeometry args={[1.3,0]}/><meshBasicMaterial transparent/></mesh>
      <mesh ref={br} position={[0,2,0]}><cylinderGeometry args={[0.02,0.02,8,4]}/><meshBasicMaterial color="#bb88ff" transparent opacity={0.04} blending={THREE.AdditiveBlending}/></mesh>
      <group ref={rr}>
        {[1.8,2.2,2.7].map((rad,i)=><mesh key={i}><torusGeometry args={[rad,0.012,8,64]}/><meshBasicMaterial color={["#bb88ff","#ffcc44","#ff66aa"][i]} transparent opacity={0.2} blending={THREE.AdditiveBlending}/></mesh>)}
      </group>
      <pointLight color="#bb88ff" intensity={3} distance={10}/>
      <pointLight color="#ffcc44" intensity={1.5} distance={6} position={[0,1,0]}/>
      <mesh><sphereGeometry args={[0.25,16,16]}/><meshBasicMaterial color="#ffe8cc" transparent opacity={0.5} blending={THREE.AdditiveBlending}/></mesh>
    </group>);
}

// ═══ AURORA PARTICLES ═══
const aV=`attribute float aSize;attribute float aSpeed;attribute float aOffset;uniform float uTime;varying float vA;varying float vM;
void main(){vec3 p=position;p.x+=sin(uTime*aSpeed*0.4+aOffset)*1.5;p.y+=sin(uTime*aSpeed*0.3+aOffset*2.0)*0.8+cos(uTime*0.2+aOffset)*0.4;p.z+=cos(uTime*aSpeed*0.2+aOffset)*1.0;
vA=0.18+0.12*sin(uTime*1.5+aOffset);vM=0.5+0.5*sin(aOffset*3.0);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=aSize*(280.0/-mv.z);gl_Position=projectionMatrix*mv;}`;
const aF=`varying float vA;varying float vM;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float g=smoothstep(0.5,0.0,d);float c=smoothstep(0.1,0.0,d);
vec3 col=mix(vec3(0.6,0.3,1.0),vec3(1.0,0.8,0.3),vM)+vec3(1.0)*c*0.5;gl_FragColor=vec4(col,g*vA);}`;

function Aurora(){const r=useRef(),mt=useRef();const N=500;
  const d=useMemo(()=>{const p=new Float32Array(N*3),s=new Float32Array(N),sp=new Float32Array(N),o=new Float32Array(N);
    for(let i=0;i<N;i++){p[i*3]=(Math.random()-0.5)*24;p[i*3+1]=(Math.random()-0.5)*14;p[i*3+2]=(Math.random()-0.5)*18;s[i]=2+Math.random()*6;sp[i]=0.1+Math.random()*0.35;o[i]=Math.random()*Math.PI*2;}
    return{p,s,sp,o};},[]);
  useEffect(()=>{mt.current=new THREE.ShaderMaterial({vertexShader:aV,fragmentShader:aF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});if(r.current)r.current.material=mt.current;return()=>mt.current?.dispose();},[]);
  useFrame(({clock})=>{if(mt.current)mt.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<points ref={r}><bufferGeometry><bufferAttribute attach="attributes-position" args={[d.p,3]}/><bufferAttribute attach="attributes-aSize" args={[d.s,1]}/><bufferAttribute attach="attributes-aSpeed" args={[d.sp,1]}/><bufferAttribute attach="attributes-aOffset" args={[d.o,1]}/></bufferGeometry><meshBasicMaterial transparent/></points>;}

// ═══ FLOATING CRYSTAL ═══
function Crystal({position,color,scale=1}){
  const r=useRef();
  useFrame(({clock})=>{const t=clock.getElapsedTime();if(r.current){r.current.rotation.y=t*0.2+position[0];r.current.rotation.x=Math.sin(t*0.3+position[2])*0.3;r.current.position.y=position[1]+Math.sin(t*0.5+position[0]*2)*0.2;}});
  return<group ref={r} position={position}><mesh scale={scale}><octahedronGeometry args={[0.4,0]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.7} metalness={0.9} roughness={0.1}/></mesh>
    <mesh scale={scale*1.4}><octahedronGeometry args={[0.4,0]}/><meshBasicMaterial color={color} transparent opacity={0.08} side={THREE.BackSide} blending={THREE.AdditiveBlending}/></mesh>
    <pointLight color={color} intensity={0.8} distance={4}/></group>;}

// ═══ VISION CARD ═══
function VisionCard({position,color,title,vision,index}){
  const r=useRef(),gr=useRef(),pr=useRef();
  const[hov,setH]=useState(false),[open,setO]=useState(false);
  useFrame(({clock})=>{const t=clock.getElapsedTime();
    if(r.current){r.current.position.y=position[1]+Math.sin(t*0.5+index*1.8)*0.2;r.current.rotation.y=Math.sin(t*0.25+index)*0.12;}
    if(gr.current){gr.current.material.opacity=(hov?0.3:0.1)+Math.sin(t*2+index)*0.04;gr.current.scale.setScalar((hov?1.15:1)+Math.sin(t*1.5)*0.04);}
    if(pr.current){pr.current.rotation.y=t*0.6+index;pr.current.rotation.z=Math.sin(t*0.3+index)*0.3;}});
  return(
    <group ref={r} position={position}>
      <mesh ref={pr}><torusGeometry args={[0.6,0.008,8,32]}/><meshBasicMaterial color={color} transparent opacity={hov?0.4:0.15} blending={THREE.AdditiveBlending}/></mesh>
      <mesh ref={gr}><sphereGeometry args={[0.5,16,16]}/><meshBasicMaterial color={color} transparent opacity={0.1} side={THREE.BackSide}/></mesh>
      <mesh onClick={e=>{e.stopPropagation();setO(o=>!o);}} onPointerEnter={()=>{setH(true);document.body.style.cursor="pointer";}} onPointerLeave={()=>{setH(false);document.body.style.cursor="default";}}>
        <planeGeometry args={[0.9,0.55]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={hov?0.8:0.3} transparent opacity={0.65} metalness={0.9} roughness={0.15} side={THREE.DoubleSide}/></mesh>
      <pointLight color={color} intensity={hov?2:0.6} distance={4}/>
      <Text position={[0,0,0.02]} fontSize={0.06} color="#fff" anchorX="center" anchorY="middle" letterSpacing={0.06}>{title}</Text>
      {open&&<Html position={[0,0.6,0]} center distanceFactor={6} style={{pointerEvents:"none"}}>
        <div style={{background:"rgba(15,5,30,0.94)",border:`1px solid ${color}44`,borderRadius:10,padding:"16px 22px",minWidth:210,maxWidth:260,fontFamily:"'Space Grotesk',monospace",boxShadow:`0 0 35px ${color}22`,backdropFilter:"blur(14px)"}}>
          <div style={{color,fontSize:10,letterSpacing:"0.2em",marginBottom:8,textShadow:`0 0 12px ${color}44`}}>{title}</div>
          <div style={{color:"rgba(220,200,255,0.9)",fontSize:11,lineHeight:1.6,whiteSpace:"pre-line"}}>{vision}</div>
        </div></Html>}
    </group>);
}

// ═══ CONNECTIONS ═══
function Connections(){const r=useRef();const pts=[[-3,0.5,-1],[3,0,-0.5],[0,0.8,2],[-1.5,-0.3,2.5]];
  useFrame(({clock})=>{if(r.current)r.current.material.opacity=0.04+Math.sin(clock.getElapsedTime()*1.5)*0.02;});
  const geo=useMemo(()=>{const g=new THREE.BufferGeometry();const p=[];for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)p.push(...pts[i],...pts[j]);
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;},[]);
  return<lineSegments ref={r} geometry={geo}><lineBasicMaterial color="#bb88ff" transparent opacity={0.05} blending={THREE.AdditiveBlending}/></lineSegments>;}

const VISIONS=[
  {position:[-3,0.5,-1],color:"#dd66ff",title:"AI-NATIVE APPS",vision:"Building products where\nAI isn't a feature —\nit IS the product.",index:0},
  {position:[3,0,-0.5],color:"#ffdd00",title:"OPEN SOURCE",vision:"Contributing to the\ncommunity that built me.\nGiving back, always.",index:1},
  {position:[0,0.8,2],color:"#ff3388",title:"STARTUP VISION",vision:"One day, building\nsomething that changes\nhow people create.",index:2},
  {position:[-1.5,-0.3,2.5],color:"#33eeff",title:"INFINITE LEARNER",vision:"Every day, a new\nskill. Every project,\na new frontier.",index:3},
];

export default function FutureScene({onHome}){
  const g=useRef();const{camera,size}=useThree();
  const[hud,setHud]=useState(false),[fade,setFade]=useState(true);const mob=size.width<768;

  useEffect(()=>{camera.position.set(0,0.5,11);camera.lookAt(0,0,0);
    gsap.to(camera.position,{z:6,duration:3,ease:"power2.out",onComplete:()=>setHud(true)});setTimeout(()=>setFade(false),100);},[]);

  const fs=mob?"clamp(7px,2.2vw,10px)":"clamp(9px,1.1vw,11px)",pd=mob?"clamp(8px,2vw,12px)":"clamp(16px,2vw,24px)";
  return(
    <group>
      <TouchRotator targetRef={g} sensitivity={3} maxX={0.5} maxY={0.3}/>
      <CosmicNeb/><ambientLight intensity={0.2} color="#ccaaff"/>
      <directionalLight position={[4,7,3]} intensity={0.9} color="#eeddff"/>
      <pointLight position={[-5,3,-2]} color="#bb88ff" intensity={1.5} distance={14}/>
      <pointLight position={[4,2,3]} color="#ffcc44" intensity={1} distance={10}/>
      <group ref={g}>
        <CrystalPrism/><Aurora/><Connections/>
        <Crystal position={[-5,1,-4]} color="#bb88ff" scale={1.2}/><Crystal position={[4.5,2,1]} color="#ffcc44"/><Crystal position={[0,3.5,-6]} color="#ff66aa" scale={0.8}/>
        <Crystal position={[-3,-1,3]} color="#66ddff" scale={0.9}/><Crystal position={[2.5,-0.5,-2]} color="#bb88ff" scale={0.7}/>
        <Text position={[0,3.5,-2]} fontSize={0.24} color="rgba(200,170,255,0.85)" letterSpacing={0.35} anchorX="center" anchorY="middle" outlineColor="#bb88ff" outlineOpacity={0.2} outlineWidth={0.005}>ERA: FUTURE</Text>
        <Text position={[0,3,-2]} fontSize={0.12} color="rgba(255,220,150,0.5)" letterSpacing={0.15} anchorX="center" anchorY="middle">The Visionary Phase</Text>
        {VISIONS.map((v,i)=><VisionCard key={i}{...v}/>)}
      </group>
      {hud&&<Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"absolute",inset:0,fontFamily:"'Space Grotesk',monospace",fontSize:fs,letterSpacing:"0.08em"}}>
        <div style={{position:"absolute",top:pd,left:pd,color:"rgba(180,150,255,0.65)"}}><div style={{textShadow:"0 0 8px rgba(180,150,255,0.4)"}}>DHRUV — TIMELINE</div><div style={{marginTop:3,color:"rgba(255,200,100,0.55)"}}>ERA: FUTURE</div>{!mob&&<div style={{marginTop:2,color:"rgba(180,150,255,0.4)"}}>THE VISIONARY PHASE</div>}</div>
        <div style={{position:"absolute",top:pd,right:pd,textAlign:"right"}}><div style={{color:"rgba(255,200,150,0.75)",textShadow:"0 0 8px rgba(255,180,100,0.3)"}}>● VISION ACTIVE</div>{!mob&&<div style={{marginTop:4,color:"rgba(180,150,255,0.55)"}}>TIMELINE v1.0</div>}</div>
        <div style={{position:"absolute",bottom:pd,left:0,right:0,textAlign:"center",color:"rgba(180,150,255,0.4)"}}>{mob?"SWIPE TO EXPLORE · PINCH TO ZOOM · TAP CARDS":"DRAG TO EXPLORE · SCROLL TO ZOOM · CLICK CARDS"}</div>
        <div style={{position:"absolute",bottom:pd,right:pd,color:"#fff",cursor:"pointer",pointerEvents:"all",background:"linear-gradient(135deg,rgba(180,100,255,0.85),rgba(255,180,60,0.8))",border:"1px solid rgba(200,150,255,0.6)",padding:"10px 24px",borderRadius:6,fontSize:fs,fontWeight:700,letterSpacing:"0.18em",transition:"all 0.3s",boxShadow:"0 0 20px rgba(180,100,255,0.4),inset 0 1px 0 rgba(255,255,255,0.15)",textShadow:"0 1px 3px rgba(0,0,0,0.4)",animation:"btnPulse 2s ease-in-out infinite"}} onClick={onHome}
          onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.08)";e.currentTarget.style.boxShadow="0 0 35px rgba(180,100,255,0.6),inset 0 1px 0 rgba(255,255,255,0.2)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 0 20px rgba(180,100,255,0.4),inset 0 1px 0 rgba(255,255,255,0.15)";}}>↩ RETURN HOME</div>
      </div></Html>}
      <Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"fixed",inset:0,background:"#080410",opacity:fade?1:0,transition:"opacity 1.5s ease-out",pointerEvents:"none",zIndex:9999}}/></Html>
    </group>);
}
