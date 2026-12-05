import type React from 'react';

export function handleCardPointerMove(e: React.PointerEvent<HTMLElement>): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const px = (x / rect.width) * 100;
  const py = (y / rect.height) * 100;
  const ry = ((x / rect.width) - 0.5) * 10;
  const rx = -((y / rect.height) - 0.5) * 10;

  el.style.setProperty('--mx', `${px.toFixed(1)}%`);
  el.style.setProperty('--my', `${py.toFixed(1)}%`);
  el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
  el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
}

export function handleCardPointerLeave(e: React.PointerEvent<HTMLElement>): void {
  const el = e.currentTarget;
  el.style.removeProperty('--rx');
  el.style.removeProperty('--ry');
}
