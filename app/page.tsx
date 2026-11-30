"use client";

import { useEffect, useMemo, useState } from "react";

type Workout = { day: string; title: string; focus: string; exercises: string[]; minutes: number; rest?: boolean };
const plan: Workout[] = [
  { day: "MON", title: "Upper body & core", focus: "Strength", minutes: 25, exercises: ["Push-ups · 3 × 8–12", "Plank · 3 × 20–30 sec", "Chair dips · 2 × 8–10"] },
  { day: "TUE", title: "Legs & cardio", focus: "Lower body", minutes: 25, exercises: ["Squats · 3 × 12", "Lunges · 3 × 10 each leg", "Jumping jacks · 3 × 30 sec"] },
  { day: "WED", title: "Core & cardio", focus: "Endurance", minutes: 20, exercises: ["Mountain climbers · 3 × 20", "Leg raises · 3 × 10", "Plank · 2 × 30 sec", "Jumping jacks · 2 × 30 sec"] },
  { day: "THU", title: "Lower body & strength", focus: "Strength", minutes: 20, exercises: ["Squats · 3 × 15", "Lunges · 3 × 10 each leg", "Leg raises · 2 × 10"] },
  { day: "FRI", title: "Full body", focus: "Full body", minutes: 25, exercises: ["Push-ups · 2 × 10", "Chair dips · 2 × 8", "Mountain climbers · 2 × 20", "Burpees · 2 × 5–8", "Jumping jacks · 2 × 30 sec", "Plank · 2 × 30 sec"] },
  { day: "SAT", title: "Recovery day", focus: "Rest", minutes: 0, exercises: ["Gentle walk or stretching (optional)"], rest: true },
  { day: "SUN", title: "Recovery day", focus: "Rest", minutes: 0, exercises: ["Rest, hydrate and recharge"], rest: true },
];

export default function Home() {
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1;
  const [selected, setSelected] = useState(todayIndex);
  const [done, setDone] = useState<string[]>([]);
  const [voiceOn, setVoiceOn] = useState(true);
  const [seconds, setSeconds] = useState(30);
  const [timerOn, setTimerOn] = useState(false);
  const workout = plan[selected];
  const completed = useMemo(() => plan.slice(0,5).filter((w) => done.includes(w.day)).length, [done]);
  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => setSeconds((s) => { if (s <= 1) { setTimerOn(false); if (voiceOn && "speechSynthesis" in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance("Rest finished. Get ready for your next exercise.")); return 30; } return s - 1; }), 1000);
    return () => window.clearInterval(id);
  }, [timerOn, voiceOn]);
  function speak(text: string) { if (!voiceOn || !("speechSynthesis" in window)) return; window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
  function toggleDone() { const next = done.includes(workout.day) ? done.filter((d) => d !== workout.day) : [...done, workout.day]; setDone(next); if (!done.includes(workout.day)) speak(`${workout.title} marked complete. Great work!`); }
  return <main className="shell">
    <header className="topbar"><a className="brand" href="#home"><span className="brand-mark">H</span> homefit</a><span className="beta">YOUR DAILY COACH</span><button className="avatar" aria-label="Profile">P</button></header>
    <section className="hero" id="home"><div className="hero-copy"><p className="eyebrow">YOUR FITNESS, YOUR PACE</p><h1>Stronger starts<br/><em>one day at a time.</em></h1><p className="sub">A simple plan. A little consistency. A stronger you.</p><div className="hero-actions"><a className="primary" href="#today">View today’s workout <span>↗</span></a><button className="voice-toggle" onClick={() => {setVoiceOn(!voiceOn); if (!voiceOn) speak("Voice coach is on.");}}>◖ {voiceOn ? "Voice coach on" : "Voice coach off"}</button></div></div><div className="hero-art" aria-hidden="true"><div className="sun"></div><div className="figure">✦</div><div className="art-caption">MOVE WITH PURPOSE <span>✳</span></div></div></section>
    <section className="stats"><div><span className="stat-label">WEEKLY SESSIONS</span><strong>{completed}<small> / 5</small></strong><span className="stat-note">Keep showing up</span></div><div><span className="stat-label">YOUR PLAN</span><strong>5 <small>days / week</small></strong><span className="stat-note">Two recovery days</span></div><div><span className="stat-label">TODAY’S FOCUS</span><strong className="focus-stat">{workout.focus}</strong><span className="stat-note">{workout.minutes ? `${workout.minutes} min estimated` : "Recovery matters"}</span></div></section>
    <section className="section" id="today"><div className="section-heading"><div><p className="eyebrow">YOUR WEEK AT A GLANCE</p><h2>Make today count.</h2></div><span className="muted">Select a day to see the plan</span></div><div className="week">{plan.map((w,i)=><button key={w.day} className={`day ${selected===i?"active":""} ${done.includes(w.day)?"is-done":""}`} onClick={()=>setSelected(i)}><span>{w.day}</span><b>{done.includes(w.day)?"✓":String(i+1).padStart(2,"0")}</b></button>)}</div>
    <div className="workout-card"><div className="workout-info"><div className="tag">{workout.rest?"RECOVERY":"TODAY’S SESSION"} · {workout.focus.toUpperCase()}</div><h3>{workout.title}</h3><p>{workout.rest?"Give your body time to recover and come back refreshed.":`${workout.exercises.length} movements · about ${workout.minutes} minutes`}</p><div className="exercise-list">{workout.exercises.map((e,i)=><div className="exercise" key={e}><span className="exercise-number">{String(i+1).padStart(2,"0")}</span><span>{e}</span><span className="arrow">↗</span></div>)}</div><button className={`complete ${done.includes(workout.day)?"completed":""}`} onClick={toggleDone}>{done.includes(workout.day)?"✓ Session completed":"Mark session complete"}</button></div><aside className="timer-panel"><p className="eyebrow">QUICK REST TIMER</p><div className="timer">{`00:${String(seconds).padStart(2,"0")}`}</div><p className="timer-help">Take a breather between sets.</p><div className="timer-buttons"><button onClick={()=>{setSeconds(30);setTimerOn(false);}}>Reset</button><button className="timer-start" onClick={()=>setTimerOn(!timerOn)}>{timerOn?"Pause":"Start"}</button></div><div className="voice-note"><span>◖</span><div><b>Voice coach</b><small>{voiceOn?"Ready to guide your session":"Currently muted"}</small></div></div></aside></div></section>
    <footer><span>homefit <b>·</b> BUILD HEALTHY HABITS</span><span>Progress, not perfection.</span></footer>
  </main>;
}
