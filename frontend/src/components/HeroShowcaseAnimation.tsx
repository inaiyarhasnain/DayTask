import { useEffect, useState } from 'react';
import { ClockIcon, SpaceIcon } from './Icons';

interface Scene {
  phase: string;
  headline: string;
  tasks: { title: string; space: string; time: string; done: boolean; priority?: boolean }[];
  progress: number;
  note: string;
}

const SCENES: Scene[] = [
  {
    phase: '01 · Capture',
    headline: 'Organize every part of your day into 12 Life Spaces',
    tasks: [
      { title: 'Product roadmap & team sync', space: 'Job', time: '45m', done: false, priority: true },
      { title: 'System design deep study', space: 'Study', time: '1h 30m', done: false, priority: true },
      { title: 'Book weekend hill-station tour', space: 'Travel', time: '30m', done: false },
    ],
    progress: 15,
    note: 'Captured 3 priorities across Job, Study & Travel.',
  },
  {
    phase: '02 · Time-Block',
    headline: 'Schedule realistic durations & balance your week',
    tasks: [
      { title: 'Product roadmap & team sync', space: 'Job', time: '09:30 · 45m', done: false, priority: true },
      { title: 'System design deep study', space: 'Study', time: '11:00 · 1h 30m', done: false, priority: true },
      { title: 'Artisanal lunch & coffee spot', space: 'Foods', time: '13:00 · 45m', done: false },
    ],
    progress: 40,
    note: '3h 00m time-blocked · Zero schedule overlap.',
  },
  {
    phase: '03 · Execute',
    headline: 'Check off Top Priorities as your momentum builds',
    tasks: [
      { title: 'Product roadmap & team sync', space: 'Job', time: '09:30 · Done', done: true, priority: true },
      { title: 'System design deep study', space: 'Study', time: '11:00 · Done', done: true, priority: true },
      { title: 'Artisanal lunch & coffee spot', space: 'Foods', time: '13:00 · 45m', done: false },
    ],
    progress: 75,
    note: '2 of 3 Top Priorities completed on schedule.',
  },
  {
    phase: '04 · Reflect',
    headline: 'Close the day with calm reflection & tomorrow ready',
    tasks: [
      { title: 'Product roadmap & team sync', space: 'Job', time: 'Done', done: true, priority: true },
      { title: 'System design deep study', space: 'Study', time: 'Done', done: true, priority: true },
      { title: 'Book weekend hill-station tour', space: 'Travel', time: 'Done', done: true },
    ],
    progress: 100,
    note: 'Daily Reflection: Shipped roadmap, finished study block, trip booked.',
  },
];

export function HeroShowcaseAnimation() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || paused) return;
    const id = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % SCENES.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [paused]);

  const scene = SCENES[sceneIdx];

  return (
    <div className="hero-cinema" aria-label="Animated overview of how DayTask works">
      <div className="hero-cinema-bar">
        <div className="cinema-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="cinema-phases" role="tablist" aria-label="Story phases">
          {SCENES.map((s, idx) => (
            <button
              key={s.phase}
              type="button"
              role="tab"
              aria-selected={idx === sceneIdx}
              className={`cinema-phase-btn ${idx === sceneIdx ? 'is-active' : ''}`}
              onClick={() => {
                setSceneIdx(idx);
                setPaused(true);
              }}
            >
              {s.phase}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn-ghost btn-xs"
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>

      <div key={scene.phase} className="hero-cinema-body">
        <div className="cinema-caption-row">
          <span className="sage-pill">{scene.phase}</span>
          <strong className="cinema-headline">{scene.headline}</strong>
        </div>

        <div className="cinema-task-stack">
          {scene.tasks.map((t, i) => (
            <div
              key={`${scene.phase}-${t.title}`}
              className={`cinema-task-item ${t.done ? 'is-done' : ''}`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <span className={`cinema-check ${t.done ? 'is-checked' : ''}`} aria-hidden="true" />
              <span className="cinema-task-title">{t.title}</span>
              {t.priority && <span className="burgundy-pill">Priority</span>}
              <span className="meta-chip meta-inline">
                <SpaceIcon name={t.space} /> {t.space}
              </span>
              <span className="meta-chip meta-inline">
                <ClockIcon /> {t.time}
              </span>
            </div>
          ))}
        </div>

        <div className="cinema-footer-row">
          <div className="cinema-progress-block">
            <div className="stage-progress-labels">
              <span className="mono-meta">Day Completion</span>
              <span className="mono-meta">{scene.progress}%</span>
            </div>
            <div className="stage-progress-track">
              <div className="stage-progress-fill" style={{ width: `${scene.progress}%` }} />
            </div>
          </div>
          <div className="cinema-note-pill">{scene.note}</div>
        </div>
      </div>
    </div>
  );
}
