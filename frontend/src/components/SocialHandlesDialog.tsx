import { useEffect, useId, useRef, useState } from 'react';
import type { SocialHandle } from '../types/task';

interface SocialHandlesDialogProps {
  open: boolean;
  handles: SocialHandle[];
  onClose: () => void;
  onSave: (handles: SocialHandle[]) => void;
}

export function SocialHandlesDialog({
  open,
  handles,
  onClose,
  onSave,
}: SocialHandlesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [draft, setDraft] = useState<SocialHandle[]>(handles);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setDraft(handles.map((h) => ({ ...h })));
      if (!dialog.open) {
        dialog.showModal();
      }
      firstInputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, handles]);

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

  const updateField = (index: number, key: keyof SocialHandle, value: string) => {
    setDraft((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  };

  const addHandle = () => {
    setDraft((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        platform: 'Website',
        handle: '@handle',
        url: 'https://',
        icon: 'web',
      },
    ]);
  };

  const removeHandle = (index: number) => {
    setDraft((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = draft
      .filter((h) => h.platform.trim() && h.url.trim())
      .map((h) => ({
        ...h,
        platform: h.platform.trim(),
        handle: h.handle.trim() || h.platform.trim(),
        url: h.url.trim().startsWith('http') ? h.url.trim() : `https://${h.url.trim()}`,
      }));
    onSave(cleaned);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog social-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id={titleId} className="dialog-title">
          Manage Social Handles
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
        >
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="social-edit-list">
          {draft.map((item, idx) => (
            <div key={item.id} className="social-edit-row">
              <div className="form-field">
                <label htmlFor={`social-platform-${idx}`}>Platform</label>
                <input
                  ref={idx === 0 ? firstInputRef : undefined}
                  id={`social-platform-${idx}`}
                  type="text"
                  required
                  value={item.platform}
                  onChange={(e) => updateField(idx, 'platform', e.target.value)}
                  placeholder="GitHub"
                />
              </div>
              <div className="form-field">
                <label htmlFor={`social-handle-${idx}`}>Handle</label>
                <input
                  id={`social-handle-${idx}`}
                  type="text"
                  value={item.handle}
                  onChange={(e) => updateField(idx, 'handle', e.target.value)}
                  placeholder="@username"
                />
              </div>
              <div className="form-field social-url-field">
                <label htmlFor={`social-url-${idx}`}>Profile URL</label>
                <input
                  id={`social-url-${idx}`}
                  type="url"
                  required
                  value={item.url}
                  onChange={(e) => updateField(idx, 'url', e.target.value)}
                  placeholder="https://github.com/username"
                />
              </div>
              <button
                type="button"
                className="btn-ghost btn-ghost-danger social-remove-btn"
                onClick={() => removeHandle(idx)}
                aria-label={`Remove ${item.platform}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <div className="dialog-actions dialog-actions-between">
          <button type="button" className="btn btn-secondary" onClick={addHandle}>
            + Add Handle
          </button>
          <div className="dialog-actions-right">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Handles
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
