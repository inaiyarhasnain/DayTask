import { useEffect, useState } from 'react';
import { ClockIcon, SpaceIcon } from './Icons';

interface StepItem {
  num: string;
  title: string;
  desc: string;
  previewTag: string;
  previewTitle: string;
  previewSpace: string;
  previewTime: string;
  previewProgress: number;
  previewNote: string;
}

const STEPS: StepItem[] = [
  {
    num: '01',
    title: 'Capture & Categorize',
    desc: 'Add tasks in seconds and organize them into 12 dedicated Life Spaces—from Job and Study to Travel, Tour, and Foods.',
    previewTag: 'Captured to Life Space',
    previewTitle: 'Finalize Q4 product launch brief',
    previewSpace: 'Job',
    previewTime: '45 min',
    previewProgress: 25,
    previewNote: 'Added to Top 3 Priorities for today.',
  },
  {
    num: '02',
    title: 'Time-Block Your Day',
    desc: 'Assign start times and realistic duration estimates on your Daily List or Weekly Board so your day stays balanced.',
    previewTag: 'Scheduled Time Block',
    previewTitle: 'Finalize Q4 product launch brief',
    previewSpace: 'Planning',
    previewTime: '09:30 · 45 min',
    previewProgress: 50,
    previewNote: 'Placed in Morning Focus block · 3h 15m remaining.',
  },
  {
    num: '03',
    title: 'Execute in Flow',
    desc: 'Focus on your Top 3 Priorities while live workload counters and progress bars track every completed milestone.',
    previewTag: 'Completed in Flow',
    previewTitle: 'Finalize Q4 product launch brief',
    previewSpace: 'Job',
    previewTime: 'Done · 45 min',
    previewProgress: 85,
    previewNote: '1 of 3 Top Priorities completed ahead of schedule.',
  },
  {
    num: '04',
    title: 'Reflect & Reset',
    desc: 'Log key wins in Daily Notes & Reflection and reschedule any remaining items to tomorrow with a single click.',
    previewTag: 'Daily Reflection Saved',
    previewTitle: 'Evening wrap-up & tomorrow prep',
    previewSpace: 'Personal',
    previewTime: '20:30 · 15 min',
    previewProgress: 100,
    previewNote: 'Win: Shipped launch brief before noon. Tomorrow: Travel prep.',
  },
];

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
    }, 3800);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const current = STEPS[activeIndex];

  return (
    <section id="how-it-works" className="landing-section landing-section-alt">
      <div className="landing-container">
        <div className="how-header-row">
          <div className="section-intro">
            <span className="burgundy-pill">Workflow</span>
            <h2 className="landing-heading">How DayTask works</h2>
            <p className="landing-lead">
              A four-step daily rhythm that turns scattered intentions into finished work.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsPaused((p) => !p)}
          >
            {isPaused ? 'Play Walkthrough' : 'Pause Walkthrough'}
          </button>
        </div>

        <div className="how-interactive-grid">
          <div className="how-steps-list" role="tablist" aria-label="Workflow steps">
            {STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`how-step-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPaused(true);
                  }}
                >
                  <div className="how-step-badge">Step {step.num}</div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="how-stage-card" aria-live="polite">
            <div className="how-stage-top">
              <span className="sage-pill">{current.previewTag}</span>
              <span className="mono-meta">Step {current.num} / 04</span>
            </div>

            <div key={current.num} className="how-stage-preview">
              <div className="stage-task-box">
                <div className="stage-task-row">
                  <span
                    className={`stage-check ${current.previewProgress >= 85 ? 'is-done' : ''}`}
                    aria-hidden="true"
                  />
                  <strong className={current.previewProgress >= 85 ? 'stage-strike' : ''}>
                    {current.previewTitle}
                  </strong>
                </div>
                <div className="stage-meta-row">
                  <span className="meta-chip meta-inline">
                    <SpaceIcon name={current.previewSpace} /> {current.previewSpace}
                  </span>
                  <span className="meta-chip meta-inline">
                    <ClockIcon /> {current.previewTime}
                  </span>
                </div>
              </div>

              <div className="stage-progress-wrap">
                <div className="stage-progress-labels">
                  <span className="mono-meta">Daily Completion</span>
                  <span className="mono-meta">{current.previewProgress}%</span>
                </div>
                <div className="stage-progress-track">
                  <div
                    className="stage-progress-fill"
                    style={{ width: `${current.previewProgress}%` }}
                  />
                </div>
              </div>

              <p className="stage-note">{current.previewNote}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
