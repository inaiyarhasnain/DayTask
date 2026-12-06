import { useEffect, useId, useRef } from 'react';

import type { PlanTier } from '../api/billing';

interface PricingDialogProps {
  open: boolean;
  onClose: () => void;
  onSelectPlan?: (plan: PlanTier) => void;
}

export function PricingDialog({ open, onClose, onSelectPlan }: PricingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      closeBtnRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog pricing-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <div>
          <h1 id={titleId} className="dialog-title">
            DayTask Plans &amp; Product Suite
          </h1>
          <p className="section-tagline">
            Built for solo makers, students, and fast-moving teams.
          </p>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          className="icon-btn"
          aria-label="Close pricing dialog"
          onClick={() => dialogRef.current?.close()}
        >
          ✕
        </button>
      </div>

      <div className="pricing-grid">
        <div className="pricing-card">
          <span className="mono-meta">Starter</span>
          <h2 className="pricing-price">$0</h2>
          <p className="pricing-desc">Everything you need for daily personal planning.</p>
          <ul className="pricing-features">
            <li>Daily &amp; Weekly Calendar Board</li>
            <li>12 Life Spaces &amp; Social Handles</li>
            <li>Waiting List Backlog</li>
          </ul>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Current Plan
          </button>
        </div>

        <div className="pricing-card pricing-card-featured">
          <span className="mono-meta">Pro · Most Popular</span>
          <h2 className="pricing-price">
            $8<span>/mo</span>
          </h2>
          <p className="pricing-desc">Cloud sync, recurring routines, and time-blocking analytics.</p>
          <ul className="pricing-features">
            <li>Google &amp; Outlook Calendar Sync</li>
            <li>Recurring Daily &amp; Weekly Habits</li>
            <li>Unlimited Time-Block Templates</li>
          </ul>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              dialogRef.current?.close();
              onSelectPlan?.('PRO');
            }}
          >
            Upgrade to Pro ($8/mo)
          </button>
        </div>

        <div className="pricing-card">
          <span className="mono-meta">Team</span>
          <h2 className="pricing-price">
            $18<span>/seat</span>
          </h2>
          <p className="pricing-desc">Shared weekly boards, workload balance, and project spaces.</p>
          <ul className="pricing-features">
            <li>Shared Team Weekly Boards</li>
            <li>Workload &amp; Capacity Tracking</li>
            <li>Priority Support &amp; SSO</li>
          </ul>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              dialogRef.current?.close();
              onSelectPlan?.('TEAM');
            }}
          >
            Upgrade to Team ($18/seat)
          </button>
        </div>
      </div>
    </dialog>
  );
}
