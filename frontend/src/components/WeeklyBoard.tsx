import type { Task } from '../types/task';
import { formatDuration, type WeekDay } from '../utils/date';
import { ClockIcon, SpaceIcon } from './Icons';

interface WeeklyBoardProps {
  weekDays: WeekDay[];
  tasks: Task[];
  onToggle: (id: number) => void;
  onEdit: (task: Task) => void;
  onQuickAddForDay: (isoDate: string) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onThisWeek: () => void;
}

export function WeeklyBoard({
  weekDays,
  tasks,
  onToggle,
  onEdit,
  onQuickAddForDay,
  onPrevWeek,
  onNextWeek,
  onThisWeek,
}: WeeklyBoardProps) {
  const first = weekDays[0];
  const last = weekDays[6];

  return (
    <section className="weekly-board-wrap" aria-label="Weekly planner board">
      <div className="weekly-toolbar">
        <div className="weekly-range">
          <span className="mono-meta">
            {first.monthShort} {first.dayNum} – {last.monthShort} {last.dayNum}
          </span>
        </div>
        <div className="weekly-nav-btns">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onPrevWeek}>
            Prev Week
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onThisWeek}>
            This Week
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onNextWeek}>
            Next Week
          </button>
        </div>
      </div>

      <div className="weekly-grid">
        {weekDays.map((day) => {
          const dayTasks = tasks
            .filter((t) => !t.waitingList && t.dueDate === day.iso)
            .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'));
          const totalMinutes = dayTasks
            .filter((t) => !t.completed)
            .reduce((sum, t) => sum + (t.estimatedMinutes ?? 30), 0);

          return (
            <div key={day.iso} className={`day-column ${day.isToday ? 'is-today' : ''}`}>
              <div className="day-col-header">
                <div>
                  <span className="day-weekday">{day.weekday}</span>
                  <strong className="day-num">{day.dayNum}</strong>
                </div>
                <span className="day-workload" title="Remaining planned workload">
                  {totalMinutes > 0 ? (
                    <span className="meta-inline">
                      <ClockIcon /> {formatDuration(totalMinutes)}
                    </span>
                  ) : (
                    'Free'
                  )}
                </span>
              </div>

              <div className="day-col-body">
                {dayTasks.length === 0 ? (
                  <p className="day-empty">No tasks</p>
                ) : (
                  dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`board-card ${task.completed ? 'is-completed' : ''} priority-border-${task.priority.toLowerCase()}`}
                    >
                      <div className="board-card-top">
                        <input
                          type="checkbox"
                          className="task-checkbox"
                          checked={task.completed}
                          onChange={() => onToggle(task.id)}
                          aria-label={`Toggle "${task.title}"`}
                        />
                        <button
                          type="button"
                          className="board-card-title"
                          onClick={() => onEdit(task)}
                        >
                          {task.title}
                        </button>
                      </div>
                      <div className="board-card-meta">
                        <span className="meta-inline">
                          <SpaceIcon name={task.category} /> {task.category}
                        </span>
                        <span>
                          {task.startTime ? `${task.startTime} · ` : ''}
                          {formatDuration(task.estimatedMinutes)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                className="day-add-btn"
                onClick={() => onQuickAddForDay(day.iso)}
              >
                + Add task
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
