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
  float n1=fb(uv*3.0+vec2(t,t*0.6)),n2=fb(uv*2.5+vec2(-t*0.7,t*0.4)+4.0),n3=fb(uv*2.0+vec2(t*0.3,-t*0.5)+8.0);
  vec3 c=vec3(0.0,0.02,0.06);
  c+=vec3(0.0,0.4,0.6)*n1*0.45+vec3(0.0,0.6,0.4)*n2*0.3+vec3(0.2,0.0,0.5)*n3*0.35+vec3(0.0,1.0,0.8)*pow(n1*n2,2.5)*0.5;
  c*=smoothstep(0.6,0.0,length(uv));
  float s=step(0.975,h(floor(vUv*350.0)));c+=s*vec3(0.5,0.9,1.0)*0.25*(0.5+0.5*sin(uTime+h(floor(vUv*350.0))*40.0));
  gl_FragColor=vec4(c,1.0);}`;

function CyberNeb(){const r=useRef(),m=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:nebV,fragmentShader:nebF,uniforms:{uTime:{value:0}},depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{if(m.current)m.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<mesh ref={r} position={[0,0,-10]}><planeGeometry args={[80,50]}/><meshBasicMaterial/></mesh>;}

// ═══ HOLO CORE — rotating central sphere ═══
const holoV=`varying vec3 vNorm;varying vec3 vPos;void main(){vNorm=normalize(normalMatrix*normal);vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const holoF=`
uniform float uTime;varying vec3 vNorm;varying vec3 vPos;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){
  float rim=pow(1.0-abs(dot(vNorm,vec3(0,0,1))),2.5);
  float scan=step(0.48,fract(vPos.y*8.0+uTime*0.5))*0.3;
  float grid=step(0.47,fract(vPos.x*12.0))*step(0.47,fract(vPos.y*12.0))*0.2;
  float pulse=0.15+0.1*sin(uTime*3.0+vPos.y*5.0);
  vec3 col=vec3(0.0,0.8,1.0)*rim*1.5+vec3(0.0,1.0,0.6)*scan+vec3(0.0,0.5,1.0)*grid+vec3(0.0,0.6,0.8)*pulse;
  float alpha=rim*0.8+scan*0.3+grid*0.15+pulse*0.2;
  gl_FragColor=vec4(col,alpha);}`;

function HoloCore(){
  const r=useRef(),m=useRef(),rr=useRef();
  useEffect(()=>{m.current=new THREE.ShaderMaterial({vertexShader:holoV,fragmentShader:holoF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});if(r.current)r.current.material=m.current;return()=>m.current?.dispose();},[]);
  useFrame(({clock})=>{const t=clock.getElapsedTime();if(m.current)m.current.uniforms.uTime.value=t;if(r.current)r.current.rotation.y=t*0.3;if(rr.current){rr.current.children.forEach((c,i)=>{c.rotation.x=t*(0.2+i*0.1);c.rotation.z=t*(0.15+i*0.08);});}});
  return(
    <group position={[0,0.5,0]}>
      <mesh ref={r}><sphereGeometry args={[1.2,32,32]}/><meshBasicMaterial transparent/></mesh>
      <group ref={rr}>
        {[1.6,1.9,2.3].map((rad,i)=><mesh key={i}><torusGeometry args={[rad,0.01,8,64]}/><meshBasicMaterial color={["#00ddff","#00ff88","#aa44ff"][i]} transparent opacity={0.25} blending={THREE.AdditiveBlending}/></mesh>)}
      </group>
      <pointLight color="#00ddff" intensity={3} distance={8}/>
      <mesh><sphereGeometry args={[0.3,16,16]}/><meshBasicMaterial color="#00ffcc" transparent opacity={0.4} blending={THREE.AdditiveBlending}/></mesh>
    </group>);
}

// ═══ HOLO GRID ═══
function HoloGrid(){const r=useRef();
  useFrame(({clock})=>{if(r.current)r.current.material.opacity=0.08+Math.sin(clock.getElapsedTime()*0.5)*0.03;});
  return<mesh ref={r} rotation={[-Math.PI/2,0,0]} position={[0,-2.5,0]}><planeGeometry args={[50,50,60,60]}/><meshBasicMaterial color="#00ccff" wireframe transparent opacity={0.1} blending={THREE.AdditiveBlending}/></mesh>;}

// ═══ DATA STREAMS ═══
const dsV=`attribute float aSize;attribute float aSpeed;attribute float aOffset;uniform float uTime;varying float vA;
void main(){vec3 p=position;p.x+=sin(uTime*aSpeed*0.8+aOffset)*0.6;p.y+=cos(uTime*aSpeed*0.5+aOffset)*0.5+sin(uTime*0.3+aOffset)*0.3;p.z+=sin(uTime*aSpeed*0.3+aOffset*2.0)*0.4;
vA=0.2+0.12*sin(uTime*3.0+aOffset);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=aSize*(220.0/-mv.z);gl_Position=projectionMatrix*mv;}`;
const dsF=`varying float vA;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float g=smoothstep(0.5,0.0,d);float c=smoothstep(0.12,0.0,d);
vec3 col=mix(vec3(0.0,0.7,1.0),vec3(0.0,1.0,0.8),c)+vec3(1.0)*c*0.4;gl_FragColor=vec4(col,g*vA);}`;

function DataStreams(){const r=useRef(),mt=useRef();const N=600;
  const d=useMemo(()=>{const p=new Float32Array(N*3),s=new Float32Array(N),sp=new Float32Array(N),o=new Float32Array(N);
    for(let i=0;i<N;i++){p[i*3]=(Math.random()-0.5)*22;p[i*3+1]=(Math.random()-0.5)*12;p[i*3+2]=(Math.random()-0.5)*16;s[i]=1.5+Math.random()*5;sp[i]=0.2+Math.random()*0.5;o[i]=Math.random()*Math.PI*2;}
    return{p,s,sp,o};},[]);
  useEffect(()=>{mt.current=new THREE.ShaderMaterial({vertexShader:dsV,fragmentShader:dsF,uniforms:{uTime:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});if(r.current)r.current.material=mt.current;return()=>mt.current?.dispose();},[]);
  useFrame(({clock})=>{if(mt.current)mt.current.uniforms.uTime.value=clock.getElapsedTime();});
  return<points ref={r}><bufferGeometry><bufferAttribute attach="attributes-position" args={[d.p,3]}/><bufferAttribute attach="attributes-aSize" args={[d.s,1]}/><bufferAttribute attach="attributes-aSpeed" args={[d.sp,1]}/><bufferAttribute attach="attributes-aOffset" args={[d.o,1]}/></bufferGeometry><meshBasicMaterial transparent/></points>;}

// ═══ SKILL NODE ═══
function SkillNode({position,color,title,desc,index}){
  const r=useRef(),gr=useRef(),pr=useRef();
  const[hov,setH]=useState(false),[open,setO]=useState(false);
  useFrame(({clock})=>{const t=clock.getElapsedTime();
    if(r.current){r.current.position.y=position[1]+Math.sin(t*0.6+index*1.5)*0.2;r.current.rotation.y=Math.sin(t*0.3+index)*0.15;}
    if(gr.current){gr.current.material.opacity=(hov?0.35:0.12)+Math.sin(t*2+index)*0.04;gr.current.scale.setScalar((hov?1.15:1)+Math.sin(t*1.5)*0.04);}
    if(pr.current){pr.current.rotation.y=t*0.8+index;pr.current.rotation.x=Math.sin(t*0.4+index)*0.4;}});
  return(
    <group ref={r} position={position}>
      <mesh ref={pr}><torusGeometry args={[0.55,0.008,8,32]}/><meshBasicMaterial color={color} transparent opacity={hov?0.5:0.2} blending={THREE.AdditiveBlending}/></mesh>
      <mesh ref={gr}><sphereGeometry args={[0.45,16,16]}/><meshBasicMaterial color={color} transparent opacity={0.12} side={THREE.BackSide}/></mesh>
      <mesh onClick={e=>{e.stopPropagation();setO(o=>!o);}} onPointerEnter={()=>{setH(true);document.body.style.cursor="pointer";}} onPointerLeave={()=>{setH(false);document.body.style.cursor="default";}}>
        <boxGeometry args={[0.7,0.45,0.04]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={hov?1:0.4} transparent opacity={0.9} metalness={0.85} roughness={0.15}/></mesh>
      <pointLight color={color} intensity={hov?2.5:1} distance={4}/>
      <Text position={[0,0,0.03]} fontSize={0.055} color="#fff" anchorX="center" anchorY="middle" letterSpacing={0.06}>{title}</Text>
      {open&&<Html position={[0,0.6,0]} center distanceFactor={6} style={{pointerEvents:"none"}}>
        <div style={{background:"rgba(0,10,25,0.94)",border:`1px solid ${color}44`,borderRadius:10,padding:"16px 22px",minWidth:210,maxWidth:260,fontFamily:"'Space Grotesk',monospace",boxShadow:`0 0 35px ${color}22`,backdropFilter:"blur(14px)"}}>
          <div style={{color,fontSize:10,letterSpacing:"0.2em",marginBottom:8,textShadow:`0 0 12px ${color}44`}}>{title}</div>
          <div style={{color:"rgba(180,230,255,0.9)",fontSize:11,lineHeight:1.6,whiteSpace:"pre-line"}}>{desc}</div>
        </div></Html>}
    </group>);
}

// ═══ CONNECTION LINES ═══
function Connections(){const r=useRef();const pts=[[-3.5,0.5,-1],[3.2,0,-0.5],[0.5,0.8,2],[-1.8,-0.3,2.5],[2,-0.5,1.5]];
  useFrame(({clock})=>{if(r.current)r.current.material.opacity=0.05+Math.sin(clock.getElapsedTime()*2)*0.03;});
  const geo=useMemo(()=>{const g=new THREE.BufferGeometry();const p=[];for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)p.push(...pts[i],...pts[j]);
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;},[]);
  return<lineSegments ref={r} geometry={geo}><lineBasicMaterial color="#00ddff" transparent opacity={0.06} blending={THREE.AdditiveBlending}/></lineSegments>;}

const SKILLS=[
  {position:[-3.5,0.5,-1],color:"#00eeff",title:"REACT / R3F",desc:"Building immersive 3D\nexperiences with React\nThree Fiber & WebGL",index:0},
  {position:[3.2,0,-0.5],color:"#00ff66",title:"NODE / APIs",desc:"RESTful backends,\nreal-time systems,\ncloud-native architecture",index:1},
  {position:[0.5,0.8,2],color:"#cc33ff",title:"AI / ML",desc:"Neural networks,\ncomputer vision,\nLLM integration",index:2},
  {position:[-1.8,-0.3,2.5],color:"#ff2266",title:"CREATIVE DEV",desc:"Shaders, particles,\nGSAP animations,\ninteractive storytelling",index:3},
  {position:[2,-0.5,1.5],color:"#ffcc00",title:"FULL STACK",desc:"End-to-end products\nfrom design to deploy.\nAlways shipping.",index:4},
];

export default function PresentScene({onNext}){
  const g=useRef();const{camera,size}=useThree();
  const[hud,setHud]=useState(false),[fade,setFade]=useState(true);const mob=size.width<768;

  useEffect(()=>{camera.position.set(0,0.5,10);camera.lookAt(0,0,0);
    gsap.to(camera.position,{z:5.5,duration:2.5,ease:"power2.out",onComplete:()=>setHud(true)});setTimeout(()=>setFade(false),100);},[]);

  const fs=mob?"clamp(7px,2.2vw,10px)":"clamp(9px,1.1vw,11px)",pd=mob?"clamp(8px,2vw,12px)":"clamp(16px,2vw,24px)";
  return(
    <group>
      <TouchRotator targetRef={g} sensitivity={3} maxX={0.5} maxY={0.3}/>
      <CyberNeb/><ambientLight intensity={0.2} color="#00aaff"/>
      <directionalLight position={[3,6,4]} intensity={0.8} color="#00ddff"/>
      <pointLight position={[-5,3,2]} color="#00ff88" intensity={1.5} distance={12}/>
      <pointLight position={[4,2,-3]} color="#aa44ff" intensity={1.2} distance={10}/>
      <group ref={g}>
        <HoloGrid/><HoloCore/><DataStreams/><Connections/>
        <Text position={[0,3.5,-2]} fontSize={0.22} color="rgba(0,220,255,0.8)" letterSpacing={0.35} anchorX="center" anchorY="middle" outlineColor="#00ddff" outlineOpacity={0.2} outlineWidth={0.005}>ERA: PRESENT</Text>
        <Text position={[0,3.05,-2]} fontSize={0.11} color="rgba(0,200,180,0.5)" letterSpacing={0.15} anchorX="center" anchorY="middle">The Builder Phase</Text>
        {SKILLS.map((s,i)=><SkillNode key={i}{...s}/>)}
      </group>
      {hud&&<Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"absolute",inset:0,fontFamily:"'Space Grotesk',monospace",fontSize:fs,letterSpacing:"0.08em"}}>
        <div style={{position:"absolute",top:pd,left:pd,color:"rgba(0,200,255,0.65)"}}><div style={{textShadow:"0 0 8px rgba(0,200,255,0.4)"}}>DHRUV — TIMELINE</div><div style={{marginTop:3,color:"rgba(0,255,180,0.55)"}}>ERA: PRESENT</div>{!mob&&<div style={{marginTop:2,color:"rgba(0,200,255,0.4)"}}>THE BUILDER PHASE</div>}</div>
        <div style={{position:"absolute",top:pd,right:pd,textAlign:"right"}}><div style={{color:"rgba(0,255,200,0.75)",textShadow:"0 0 8px rgba(0,255,180,0.3)"}}>● SKILLS ACTIVE</div>{!mob&&<div style={{marginTop:4,color:"rgba(0,200,255,0.55)"}}>TIMELINE v1.0</div>}</div>
        <div style={{position:"absolute",bottom:pd,left:0,right:0,textAlign:"center",color:"rgba(0,200,255,0.4)"}}>{mob?"SWIPE TO EXPLORE · PINCH TO ZOOM · TAP NODES":"DRAG TO EXPLORE · SCROLL TO ZOOM · CLICK NODES"}</div>
        <div style={{position:"absolute",bottom:pd,right:pd,color:"#fff",cursor:"pointer",pointerEvents:"all",background:"linear-gradient(135deg,rgba(0,180,255,0.85),rgba(0,255,180,0.75))",border:"1px solid rgba(0,220,255,0.6)",padding:"10px 24px",borderRadius:6,fontSize:fs,fontWeight:700,letterSpacing:"0.18em",transition:"all 0.3s",boxShadow:"0 0 20px rgba(0,200,255,0.4),inset 0 1px 0 rgba(255,255,255,0.15)",textShadow:"0 1px 3px rgba(0,0,0,0.4)",animation:"btnPulse 2s ease-in-out infinite"}} onClick={onNext}
          onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.08)";e.currentTarget.style.boxShadow="0 0 35px rgba(0,200,255,0.6),inset 0 1px 0 rgba(255,255,255,0.2)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 0 20px rgba(0,200,255,0.4),inset 0 1px 0 rgba(255,255,255,0.15)";}}>▶ FUTURE</div>
      </div></Html>}
      <Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"fixed",inset:0,background:"#000810",opacity:fade?1:0,transition:"opacity 1.5s ease-out",pointerEvents:"none",zIndex:9999}}/></Html>
    </group>);
}
