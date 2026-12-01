"use client";

import { useEffect, useRef, useState } from "react";

type Props = { exercise: string; compact?: boolean };

export default function Exercise3D({ exercise, compact = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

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
        camera.position.set(0, 1.55, 6.8);
        camera.lookAt(0, 1.15, 0);
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        root.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x819477, 2.0));
        const key = new THREE.DirectionalLight(0xffffff, 2.5);
        key.position.set(3, 6, 5); key.castShadow = true; scene.add(key);
        const fill = new THREE.DirectionalLight(0xd7e8ff, 0.8);
        fill.position.set(-4, 2, -3); scene.add(fill);

        const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0xcbdac2, roughness: 1 }));
        floor.rotation.x = -Math.PI / 2; floor.position.y = -0.04; floor.receiveShadow = true; scene.add(floor);

        const skin = new THREE.MeshStandardMaterial({ color: 0xb97852, roughness: 0.78 });
        const shirt = new THREE.MeshStandardMaterial({ color: 0x355b45, roughness: 0.72 });
        const shorts = new THREE.MeshStandardMaterial({ color: 0x263b31, roughness: 0.82 });
        const shoe = new THREE.MeshStandardMaterial({ color: 0xe6e9dc, roughness: 0.8 });
        const jointGeo = new THREE.SphereGeometry(0.105, 16, 12);
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.55, 6, 14), shirt);
        torso.castShadow = true; scene.add(torso);
        const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.25, 0.27), shorts);
        pelvis.castShadow = true; scene.add(pelvis);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 20), skin);
        head.castShadow = true; scene.add(head);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), skin); scene.add(neck);
        // Simple facial features and hair give the procedural character a clearer human silhouette.
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x30251f, roughness: 0.9 });
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x241b18, roughness: 0.55 });
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.205, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
        const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), eyeMat);
        const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), eyeMat);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), skin);
        const leftEar = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skin);
        const rightEar = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skin);
        scene.add(hair, leftEye, rightEye, nose, leftEar, rightEar);
        const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0x526356, roughness: 0.9 });
        const leftSole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.33), shoeSoleMat);
        const rightSole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.33), shoeSoleMat);
        scene.add(leftSole, rightSole);

        const makeLimb = (radius: number, material: any) => {
          const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius, 1, 12), material);
          mesh.castShadow = true; scene.add(mesh);
          const a = new THREE.Mesh(jointGeo, material); const b = new THREE.Mesh(jointGeo, material);
          a.scale.setScalar(radius / 0.105); b.scale.setScalar(radius / 0.105);
          scene.add(a,b);
          return { mesh, a, b };
        };
        const limbs = {
          leftArm: makeLimb(0.075, skin), rightArm: makeLimb(0.075, skin),
          leftFore: makeLimb(0.065, skin), rightFore: makeLimb(0.065, skin),
          leftThigh: makeLimb(0.105, shorts), rightThigh: makeLimb(0.105, shorts),
          leftShin: makeLimb(0.075, skin), rightShin: makeLimb(0.075, skin),
          leftFoot: new THREE.Mesh(new THREE.BoxGeometry(0.17,0.09,0.32), shoe),
          rightFoot: new THREE.Mesh(new THREE.BoxGeometry(0.17,0.09,0.32), shoe)
        };
        scene.add(limbs.leftFoot, limbs.rightFoot);
        const v = (x:number,y:number,z:number) => new THREE.Vector3(x,y,z);
        const setSegment = (part:any, a:any, b:any) => {
          part.a.position.copy(a); part.b.position.copy(b);
          part.mesh.position.copy(a).add(b).multiplyScalar(0.5);
          const d = new THREE.Vector3().subVectors(b,a);
          part.mesh.scale.set(1,d.length(),1);
          part.mesh.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());
        };
        const setLimb = (name:string,a:any,b:any,c:any) => {
          setSegment((limbs as any)[name],a,b);
          const fore = name==="leftArm"?"leftFore":name==="rightArm"?"rightFore":name==="leftThigh"?"leftShin":"rightShin";
          setSegment((limbs as any)[fore],b,c);
        };
        const label = exercise.toLowerCase();
        const mode = label.includes("jack") ? "jack" : label.includes("squat") || label.includes("lunge") ? "squat" : label.includes("push") || label.includes("plank") || label.includes("mountain") ? "floor" : label.includes("crunch") || label.includes("bridge") || label.includes("superman") ? "core" : label.includes("stretch") || label.includes("circle") ? "stretch" : "stand";

        const renderPose = (t:number) => {
          const wave = (Math.sin(t * (mode==="jack"?4:2.5)) + 1) / 2;
          let hip=v(0,1.0,0), shoulder=v(0,1.83,0), neckP=v(0,2.12,0), headP=v(0,2.37,0);
          let lHip=v(-0.17,0.98,0), rHip=v(0.17,0.98,0);
          let lKnee=v(-0.2,0.5,0), rKnee=v(0.2,0.5,0), lAnkle=v(-0.2,0.08,0), rAnkle=v(0.2,0.08,0);
          let lElbow=v(-0.43,1.52,0), rElbow=v(0.43,1.52,0), lHand=v(-0.55,1.22,0), rHand=v(0.55,1.22,0);
          let rotation=0;
          if(mode==="squat"){
            const bend=wave*0.42; hip.y=1-bend; shoulder.y=1.83-bend; neckP.y=2.12-bend; headP.y=2.37-bend;
            lHip.y=rHip.y=hip.y; lKnee=v(-0.34,0.48+bend*0.4,0); rKnee=v(0.34,0.48+bend*0.4,0);
            lAnkle=v(-0.25,0.08,0);rAnkle=v(0.25,0.08,0);
            lElbow=v(-0.52,1.42,0);rElbow=v(0.52,1.42,0);lHand=v(-0.56,1.7,0);rHand=v(0.56,1.7,0);
          } else if(mode==="jack"){
            const spread=wave;
            lKnee=v(-0.2-spread*.36,0.5,0);rKnee=v(0.2+spread*.36,0.5,0);
            lAnkle=v(-0.2-spread*.55,0.08,0);rAnkle=v(0.2+spread*.55,0.08,0);
            lElbow=v(-0.42-spread*.28,1.63,0);rElbow=v(0.42+spread*.28,1.63,0);
            lHand=v(-0.55-spread*.35,1.75+spread*.42,0);rHand=v(0.55+spread*.35,1.75+spread*.42,0);
          } else if(mode==="floor"){
            hip=v(0,0.72,0); shoulder=v(0,0.83,0); neckP=v(0,0.9,0);headP=v(0,0.96,0);
            lHip=v(-0.17,0.72,0);rHip=v(0.17,0.72,0);lKnee=v(-0.18,0.38,0);rKnee=v(0.18,0.38,0);
            lAnkle=v(-0.18,0.08,0);rAnkle=v(0.18,0.08,0);
            lElbow=v(-0.36,0.52,0);rElbow=v(0.36,0.52,0);lHand=v(-0.43,0.12,0);rHand=v(0.43,0.12,0);
            rotation=-Math.PI/2;
          } else if(mode==="core"){
            hip.y=0.55+wave*.12; shoulder.y=0.9+wave*.2; neckP.y=1.05+wave*.2;headP.y=1.2+wave*.2;
            lHip=v(-.17,.55,0);rHip=v(.17,.55,0);lKnee=v(-.24,.25,0);rKnee=v(.24,.25,0);
            lAnkle=v(-.25,.08,0);rAnkle=v(.25,.08,0);
            lElbow=v(-.42,1.0,0);rElbow=v(.42,1.0,0);lHand=v(-.5,1.12,0);rHand=v(.5,1.12,0);
            rotation=-Math.PI/2;
          } else if(mode==="stretch"){
            lElbow=v(-.55,1.8,0);rElbow=v(.55,1.8,0);lHand=v(-.72,2.12+wave*.15,0);rHand=v(.72,2.12+wave*.15,0);
            rotation=Math.sin(t*1.4)*.08;
          }
          torso.position.copy(hip).add(shoulder).multiplyScalar(.5);torso.quaternion.setFromUnitVectors(v(0,1,0),new THREE.Vector3().subVectors(shoulder,hip).normalize());torso.scale.set(1,new THREE.Vector3().subVectors(shoulder,hip).length()/0.83,1);
          torso.rotation.z = rotation;
          pelvis.position.copy(hip);head.position.copy(headP);neck.position.copy(neckP);
          hair.position.copy(headP).add(v(0,0.105,-0.005));
          leftEye.position.copy(headP).add(v(-0.075,0.015,0.178));
          rightEye.position.copy(headP).add(v(0.075,0.015,0.178));
          nose.position.copy(headP).add(v(0,-0.035,0.195));
          leftEar.position.copy(headP).add(v(-0.195,-0.005,0));
          rightEar.position.copy(headP).add(v(0.195,-0.005,0));
          setLimb("leftArm",shoulder.clone().add(v(-.22,-.02,0)),lElbow,lHand);
          setLimb("rightArm",shoulder.clone().add(v(.22,-.02,0)),rElbow,rHand);
          setLimb("leftThigh",lHip,lKnee,lAnkle);setLimb("rightThigh",rHip,rKnee,rAnkle);
          limbs.leftFoot.position.copy(lAnkle).add(v(0,-.015,.12));limbs.rightFoot.position.copy(rAnkle).add(v(0,-.015,.12));
          leftSole.position.copy(lAnkle).add(v(0,-0.065,0.12));
          rightSole.position.copy(rAnkle).add(v(0,-0.065,0.12));
          limbs.leftFoot.rotation.x=limbs.rightFoot.rotation.x=0;
          leftSole.rotation.x=rightSole.rotation.x=0;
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
  }, [exercise]);

  return <div className={"exercise-3d "+(compact?"exercise-3d-compact":"")}>
    <div className="exercise-3d-canvas" ref={host} />
    <div className="exercise-3d-label"><b>{exercise}</b><span>HOMEFIT 3D MOVEMENT PREVIEW</span></div>
    {failed && <div className="exercise-3d-fallback">3D preview isn't supported on this browser. Use the written form guide below.</div>}
  </div>;
}
