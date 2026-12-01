"use client";

import { useEffect, useRef, useState } from "react";

type Props = { exercise: string; compact?: boolean };
type BodyStyle = "male" | "female";
const skinChoices = [{label:"Warm",color:"#b97852"},{label:"Deep",color:"#75452f"},{label:"Light",color:"#e0b18b"}];
const outfitChoices = [{label:"Forest",color:"#355b45"},{label:"Blue",color:"#315b83"},{label:"Plum",color:"#70465f"}];

export default function Exercise3D({ exercise, compact = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [bodyStyle,setBodyStyle] = useState<BodyStyle>("male");
  const [skinIndex,setSkinIndex] = useState(0);
  const [outfitIndex,setOutfitIndex] = useState(0);

  useEffect(() => {
    let renderer: any;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const THREE = await import("three");
        if (disposed || !host.current) return;
        const root = host.current;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#e5efdf");
        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        camera.position.set(0, 1.55, 7.3);
        camera.lookAt(0, 1.12, 0);
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        root.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x819477, 2.1));
        const key = new THREE.DirectionalLight(0xffffff, 2.4);
        key.position.set(3, 6, 5); key.castShadow = true; scene.add(key);
        const fill = new THREE.DirectionalLight(0xd7e8ff, 0.85);
        fill.position.set(-4, 2, -3); scene.add(fill);
        const floor = new THREE.Mesh(new THREE.CircleGeometry(2.25, 48), new THREE.MeshStandardMaterial({ color: 0xcbdac2, roughness: 1 }));
        floor.rotation.x = -Math.PI / 2; floor.position.y = -0.045; floor.receiveShadow = true; scene.add(floor);

        const skin = new THREE.MeshStandardMaterial({ color: skinChoices[skinIndex].color, roughness: 0.76 });
        const shirt = new THREE.MeshStandardMaterial({ color: outfitChoices[outfitIndex].color, roughness: 0.72 });
        const shorts = new THREE.MeshStandardMaterial({ color: 0x263b31, roughness: 0.82 });
        const shoe = new THREE.MeshStandardMaterial({ color: 0xe6e9dc, roughness: 0.8 });
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x30251f, roughness: 0.9 });
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x241b18, roughness: 0.55 });
        const soleMat = new THREE.MeshStandardMaterial({ color: 0x526356, roughness: 0.9 });
        const v = (x:number,y:number,z=0) => new THREE.Vector3(x,y,z);
        const addMesh = (geometry:any,material:any) => { const m=new THREE.Mesh(geometry,material);m.castShadow=true;scene.add(m);return m; };
        const torso = addMesh(new THREE.CapsuleGeometry(bodyStyle==="female"?0.255:0.29,bodyStyle==="female"?0.57:0.62,8,18),shirt);
        const chest = addMesh(new THREE.SphereGeometry(1,24,18),shirt);
        const pelvis = addMesh(new THREE.SphereGeometry(1,20,16),shorts);
        const head = addMesh(new THREE.SphereGeometry(0.205,28,22),skin);
        const neck = addMesh(new THREE.CylinderGeometry(0.075,0.09,0.15,16),skin);
        const hair = addMesh(new THREE.SphereGeometry(0.21,24,18,0,Math.PI*2,0,Math.PI*0.62),hairMat);
        const fringe = addMesh(new THREE.SphereGeometry(0.12,18,12),hairMat);
        const eyes = [-1,1].map(side=>addMesh(new THREE.SphereGeometry(0.022,12,10),eyeMat));
        const ears = [-1,1].map(()=>addMesh(new THREE.SphereGeometry(0.045,12,10),skin));
        const nose = addMesh(new THREE.SphereGeometry(0.028,12,10),skin);
        const makeSegment = (radius:number,material:any) => {
          const mesh=addMesh(new THREE.CapsuleGeometry(radius,0.48,5,12),material);
          const jointA=addMesh(new THREE.SphereGeometry(radius*1.04,14,12),material);
          const jointB=addMesh(new THREE.SphereGeometry(radius*1.04,14,12),material);
          return {mesh,jointA,jointB,radius};
        };
        const limbs:any = {
          upperArmL:makeSegment(.078,skin),upperArmR:makeSegment(.078,skin),
          forearmL:makeSegment(.065,skin),forearmR:makeSegment(.065,skin),
          thighL:makeSegment(bodyStyle==="female" ? .115 : .105,shorts),thighR:makeSegment(bodyStyle==="female" ? .115 : .105,shorts),
          shinL:makeSegment(.078,skin),shinR:makeSegment(.078,skin)
        };
        const feet = [-1,1].map(()=>addMesh(new THREE.BoxGeometry(.18,.1,.34),shoe));
        const soles = [-1,1].map(()=>addMesh(new THREE.BoxGeometry(.19,.035,.35),soleMat));
        const setSegment=(part:any,a:any,b:any)=>{
          part.jointA.position.copy(a);part.jointB.position.copy(b);
          const delta=new THREE.Vector3().subVectors(b,a);
          part.mesh.position.copy(a).add(b).multiplyScalar(.5);
          part.mesh.quaternion.setFromUnitVectors(v(0,1),delta.clone().normalize());
          part.mesh.scale.set(1,Math.max(.01,delta.length()/.48),1);
        };
        const label=exercise.toLowerCase();
        const mode=label.includes("jack")?"jack":
          label.includes("squat")?"squat":
          label.includes("lunge")?"lunge":
          label.includes("push")||label.includes("plank")||label.includes("mountain")?"push":
          label.includes("crunch")?"crunch":
          label.includes("bridge")?"bridge":
          label.includes("superman")?"superman":
          label.includes("stretch")||label.includes("circle")?"stretch":"stand";

        const renderPose=(time:number)=>{
          const phase=(Math.sin(time*(mode==="jack"?3.4:2.2))+1)/2;
          let shoulder=v(0,1.83),hip=v(0,1.02),headP=v(0,2.38),neckP=v(0,2.12);
          let lHip=v(-.17,.98),rHip=v(.17,.98),lKnee=v(-.2,.51),rKnee=v(.2,.51),lAnkle=v(-.2,.08),rAnkle=v(.2,.08);
          let lElbow=v(-.43,1.48),rElbow=v(.43,1.48),lHand=v(-.55,1.2),rHand=v(.55,1.2);
          let bodyRotation=0;
          if(mode==="squat"){
            const bend=phase*.38;hip.y=1.02-bend;shoulder.y=1.83-bend*.62;headP.y=2.38-bend*.62;neckP.y=2.12-bend*.62;
            lHip=v(-.18,hip.y);rHip=v(.18,hip.y);lKnee=v(-.32,.48+bend*.2);rKnee=v(.32,.48+bend*.2);
            lAnkle=v(-.25,.08);rAnkle=v(.25,.08);lElbow=v(-.48,1.45);rElbow=v(.48,1.45);lHand=v(-.52,1.7);rHand=v(.52,1.7);
          } else if(mode==="lunge"){
            const step=phase*.28;lHip=v(-.17,1);rHip=v(.17,1);lKnee=v(-.18,.52);rKnee=v(.35,.42+step);
            lAnkle=v(-.18,.08);rAnkle=v(.55,.08);lElbow=v(-.46,1.5);rElbow=v(.46,1.5);lHand=v(-.48,1.22);rHand=v(.48,1.22);
          } else if(mode==="jack"){
            const spread=phase;lKnee=v(-.2-spread*.25,.51);rKnee=v(.2+spread*.25,.51);lAnkle=v(-.2-spread*.52,.08);rAnkle=v(.2+spread*.52,.08);
            lElbow=v(-.42-spread*.24,1.7);rElbow=v(.42+spread*.24,1.7);lHand=v(-.55-spread*.35,1.76+spread*.4);rHand=v(.55+spread*.35,1.76+spread*.4);
          } else if(mode==="push"||mode==="superman"){
            shoulder=v(.72,.9);hip=v(-.25,.9);headP=v(1.05,.91);neckP=v(.91,.9);
            lHip=v(-.25,.9);rHip=v(-.25,.96);lKnee=v(-.67,.55);rKnee=v(-.67,.61);lAnkle=v(-1.08,.5);rAnkle=v(-1.08,.56);
            lElbow=v(.52,.59);rElbow=v(.52,.64);lHand=v(.82,.35);rHand=v(.82,.41);
            if(mode==="superman"){lElbow=v(.3,1.15);rElbow=v(.3,1.2);lHand=v(.78,1.25);rHand=v(.78,1.3);}
          } else if(mode==="crunch"||mode==="bridge"){
            shoulder=v(.55,.48);hip=v(-.18,.48);headP=v(.84,.54);neckP=v(.72,.5);
            lHip=v(-.18,.48);rHip=v(-.18,.53);lKnee=v(-.52,.65);rKnee=v(-.52,.7);lAnkle=v(-.85,.12);rAnkle=v(-.85,.17);
            lElbow=v(.45,.35);rElbow=v(.45,.4);lHand=v(.85,.38);rHand=v(.85,.43);
            if(mode==="bridge"){hip.y=.72;lHip.y=rHip.y=.72;shoulder.y=.48;}
          } else if(mode==="stretch"){
            lElbow=v(-.52,1.83);rElbow=v(.52,1.83);lHand=v(-.7,2.18+phase*.12);rHand=v(.7,2.18+phase*.12);
            bodyRotation=Math.sin(time)*.035;
          }
          const mid=shoulder.clone().add(hip).multiplyScalar(.5);
          torso.position.copy(mid);torso.quaternion.setFromUnitVectors(v(0,1),new THREE.Vector3().subVectors(shoulder,hip).normalize());
          torso.scale.set(1,new THREE.Vector3().subVectors(shoulder,hip).length()/(bodyStyle==="female" ? .82 : .86),1);
          torso.rotation.z=bodyRotation;
          chest.position.copy(shoulder).add(v(0,-.19));chest.scale.set(bodyStyle==="female" ? .29 : .32,.27,.19);
          pelvis.position.copy(hip);pelvis.scale.set(bodyStyle==="female" ? .29 : .25,.19,.18);
          head.position.copy(headP);neck.position.copy(neckP);
          hair.position.copy(headP).add(v(0,.105,-.005));fringe.position.copy(headP).add(v(0,.12,.14));fringe.scale.set(bodyStyle==="female" ? .17 : .12,.08,.08);
          eyes[0].position.copy(headP).add(v(-.075,.015,.18));eyes[1].position.copy(headP).add(v(.075,.015,.18));
          nose.position.copy(headP).add(v(0,-.035,.195));ears[0].position.copy(headP).add(v(-.195,-.005,0));ears[1].position.copy(headP).add(v(.195,-.005,0));
          setSegment(limbs.upperArmL,shoulder.clone().add(v(-.22,-.02)),lElbow);setSegment(limbs.forearmL,lElbow,lHand);
          setSegment(limbs.upperArmR,shoulder.clone().add(v(.22,-.02)),rElbow);setSegment(limbs.forearmR,rElbow,rHand);
          setSegment(limbs.thighL,lHip,lKnee);setSegment(limbs.shinL,lKnee,lAnkle);
          setSegment(limbs.thighR,rHip,rKnee);setSegment(limbs.shinR,rKnee,rAnkle);
          feet[0].position.copy(lAnkle).add(v(0,-.015,.12));feet[1].position.copy(rAnkle).add(v(0,-.015,.12));
          soles[0].position.copy(lAnkle).add(v(0,-.07,.12));soles[1].position.copy(rAnkle).add(v(0,-.07,.12));
        };
        const resize=()=>{if(!root.clientWidth)return;const w=root.clientWidth,h=root.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
        observer=new ResizeObserver(resize);observer.observe(root);resize();
        const clock=new THREE.Clock();
        const animate=()=>{if(disposed)return;frame=requestAnimationFrame(animate);renderPose(clock.getElapsedTime());renderer.render(scene,camera);};
        animate();
        cleanup=()=>{cancelAnimationFrame(frame);observer?.disconnect();renderer.dispose();root.replaceChildren();scene.traverse((obj:any)=>{obj.geometry?.dispose?.();if(Array.isArray(obj.material))obj.material.forEach((m:any)=>m.dispose());else obj.material?.dispose?.();});};
      } catch {
        if(!disposed)setFailed(true);
      }
    })();
    return ()=>{disposed=true;cleanup?.();cancelAnimationFrame(frame);observer?.disconnect();};
  }, [exercise,bodyStyle,skinIndex,outfitIndex]);

  return <div className={"exercise-3d "+(compact?"exercise-3d-compact":"")}>
    <div className="exercise-3d-canvas" ref={host} />
    <div className="exercise-3d-label"><b>{exercise}</b><span>HOMEFIT 3D MOVEMENT PREVIEW</span></div>
    {!compact && <div className="exercise-3d-custom">
      <label>Character<select value={bodyStyle} onChange={e=>setBodyStyle(e.target.value as BodyStyle)}><option value="male">Male</option><option value="female">Female</option></select></label>
      <label>Skin tone<select value={skinIndex} onChange={e=>setSkinIndex(Number(e.target.value))}>{skinChoices.map((c,i)=><option key={c.label} value={i}>{c.label}</option>)}</select></label>
      <label>Outfit<select value={outfitIndex} onChange={e=>setOutfitIndex(Number(e.target.value))}>{outfitChoices.map((c,i)=><option key={c.label} value={i}>{c.label}</option>)}</select></label>
    </div>}
    {failed && <div className="exercise-3d-fallback">3D preview isn't supported on this browser. Use the written form guide below.</div>}
  </div>;
}
