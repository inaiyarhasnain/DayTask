import type { Task } from '../types/task';
import { formatDuration, formatFriendlyDate, getTodayIso, isOverdue } from '../utils/date';
import { ClockIcon, SpaceIcon } from './Icons';

interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMoveToToday: (task: Task) => void;
}

export function TaskItem({
  task,
  onToggle,
  onEdit,
  onDelete,
  onMoveToToday,
}: TaskItemProps) {
  const overdue = isOverdue(task.dueDate, task.completed, task.waitingList);
  const isToday = !task.waitingList && task.dueDate === getTodayIso();

  return (
    <li className={`task-item ${task.completed ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}`}>
      <label className="task-check-label">
        <input
          type="checkbox"
          className="task-checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
        />
        <span className="sr-only">Toggle completion</span>
      </label>

      <div className="task-content">
        <div className="task-top-row">
          <span className="task-title">{task.title}</span>
          <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>
        </div>

        {task.description && <p className="task-desc">{task.description}</p>}

        <div className="task-meta">
          <span className={`meta-chip ${overdue ? 'meta-overdue' : ''}`}>
            {task.waitingList
              ? 'Waiting List'
              : `${overdue ? 'Overdue · ' : ''}${formatFriendlyDate(task.dueDate)}`}
          </span>
          {task.startTime && (
            <span className="meta-chip meta-inline">
              <ClockIcon /> {task.startTime}
            </span>
          )}
          <span className="meta-chip meta-inline">
            <ClockIcon /> {formatDuration(task.estimatedMinutes)}
          </span>
          <span className="meta-chip meta-inline meta-category">
            <SpaceIcon name={task.category} /> {task.category}
          </span>
        </div>
      </div>

      <div className="task-actions">
        {!task.completed && (!isToday || task.waitingList) && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onMoveToToday(task)}
            title="Schedule for today"
          >
            {task.waitingList ? 'Schedule Today' : 'Today'}
          </button>
        )}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => onEdit(task)}
          aria-label={`Edit "${task.title}"`}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn-ghost btn-ghost-danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
