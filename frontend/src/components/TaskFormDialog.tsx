import { useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES, type Priority, type Task, type TaskRequest } from '../types/task';
import { getTodayIso } from '../utils/date';

interface TaskFormDialogProps {
  open: boolean;
  editingTask: Task | null;
  defaultDate?: string;
  defaultCategory?: string;
  onClose: () => void;
  onSave: (payload: TaskRequest, existingId?: number) => Promise<void>;
}

const DURATION_OPTIONS = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
  { value: 240, label: '4 hours' },
];

export function TaskFormDialog({
  open,
  editingTask,
  defaultDate,
  defaultCategory,
  onClose,
  onSave,
}: TaskFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const titleErrorId = useId();
  const dateErrorId = useId();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [startTime, setStartTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [waitingList, setWaitingList] = useState(false);
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [category, setCategory] = useState<string>('Job');
  const [titleInvalid, setTitleInvalid] = useState(false);
  const [dateInvalid, setDateInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setTitle(editingTask?.title ?? '');
      setDescription(editingTask?.description ?? '');
      setDueDate(editingTask?.dueDate ?? defaultDate ?? getTodayIso());
      setStartTime(editingTask?.startTime ?? '');
      setEstimatedMinutes(editingTask?.estimatedMinutes ?? 30);
      setWaitingList(editingTask?.waitingList ?? false);
      setPriority(editingTask?.priority ?? 'MEDIUM');
      setCategory(
        editingTask?.category ?? (defaultCategory && defaultCategory !== 'all' ? defaultCategory : 'Job')
      );
      setTitleInvalid(false);
      setDateInvalid(false);
      setSubmitError(null);
      setIsSubmitting(false);

      if (!dialog.open) {
        dialog.showModal();
      }
      titleInputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editingTask, defaultDate, defaultCategory]);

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const isTitleBad = trimmedTitle.length === 0;
    const isDateBad = !dueDate;

    setTitleInvalid(isTitleBad);
    setDateInvalid(isDateBad);

    if (isTitleBad) {
      titleInputRef.current?.focus();
      return;
    }
    if (isDateBad) {
      const dateEl = e.currentTarget.elements.namedItem('dueDate') as HTMLInputElement | null;
      dateEl?.focus();
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSave(
        {
          title: trimmedTitle,
          description: description.trim(),
          dueDate,
          startTime: startTime || null,
          estimatedMinutes,
          waitingList,
          priority,
          category,
          completed: editingTask?.completed ?? false,
        },
        editingTask?.id
      );
      dialogRef.current?.close();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id={titleId} className="dialog-title">
          {editingTask ? 'Edit task' : 'New task'}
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

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="modal-task-title">
            Task title <span aria-hidden="true">*</span>
          </label>
          <input
            ref={titleInputRef}
            id="modal-task-title"
            name="title"
            type="text"
            required
            maxLength={150}
            value={title}
            autoFocus
            aria-invalid={titleInvalid ? 'true' : 'false'}
            aria-describedby={titleInvalid ? titleErrorId : undefined}
            className={titleInvalid ? 'user-invalid-fallback' : ''}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleInvalid && e.target.value.trim().length > 0) {
                setTitleInvalid(false);
              }
            }}
            onBlur={() => {
              setTitleInvalid(title.trim().length === 0);
            }}
            placeholder="e.g., Prepare weekly sprint notes"
          />
          {titleInvalid && (
            <div id={titleErrorId} className="error-msg">
              Error: Please enter a task title.
            </div>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="modal-task-desc">Notes (optional)</label>
          <textarea
            id="modal-task-desc"
            name="description"
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context, links, or sub-steps..."
          />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="modal-task-date">
              Due date <span aria-hidden="true">*</span>
            </label>
            <input
              id="modal-task-date"
              name="dueDate"
              type="date"
              required
              value={dueDate}
              aria-invalid={dateInvalid ? 'true' : 'false'}
              aria-describedby={dateInvalid ? dateErrorId : undefined}
              className={dateInvalid ? 'user-invalid-fallback' : ''}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (dateInvalid && e.target.value) setDateInvalid(false);
              }}
              onBlur={() => setDateInvalid(!dueDate)}
            />
            {dateInvalid && (
              <div id={dateErrorId} className="error-msg">
                Error: Please choose a due date.
              </div>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="modal-task-category">Life Space</label>
            <select
              id="modal-task-category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="modal-task-time">Time block (optional)</label>
            <input
              id="modal-task-time"
              name="startTime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="modal-task-duration">Estimated duration</label>
            <select
              id="modal-task-duration"
              name="estimatedMinutes"
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            >
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label className="radio-pill">
            <input
              type="checkbox"
              checked={waitingList}
              onChange={(e) => setWaitingList(e.target.checked)}
            />
            <span>Keep in Waiting List (unscheduled backlog)</span>
          </label>
        </div>

        <fieldset className="priority-fieldset">
          <legend>Priority</legend>
          <div className="radio-group">
            {(['LOW', 'MEDIUM', 'HIGH'] as const).map((level) => (
              <label key={level} className="radio-pill">
                <input
                  type="radio"
                  name="priority"
                  value={level}
                  checked={priority === level}
                  onChange={() => setPriority(level)}
                />
                <span>{level.charAt(0) + level.slice(1).toLowerCase()}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {submitError && (
          <div className="error-banner" role="alert">
            {submitError}
          </div>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : editingTask ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
