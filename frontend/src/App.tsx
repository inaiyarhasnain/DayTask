import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { fetchCurrentUser, getAuthToken, setAuthToken } from './api/auth';
import { fetchSubscription, type PlanTier, type SubscriptionInfo } from './api/billing';
import {
  createTask,
  deleteTask,
  fetchSummary,
  fetchTasks,
  toggleTask,
  updateTask,
} from './api/tasks';
import { AuthDialog, type UserSession } from './components/AuthDialog';
import { CheckoutDialog } from './components/CheckoutDialog';
import { ConfirmDeleteDialog } from './components/ConfirmDeleteDialog';
import { HeroShowcaseAnimation } from './components/HeroShowcaseAnimation';
import { HowItWorksSection } from './components/HowItWorksSection';
import { BrandLogo, MoonIcon, SocialIcon, SpaceIcon, SunIcon } from './components/Icons';
import { PricingDialog } from './components/PricingDialog';
import { TaskFormDialog } from './components/TaskFormDialog';
import { TaskItem } from './components/TaskItem';
import { WeeklyBoard } from './components/WeeklyBoard';
import {
  CATEGORIES,
  CATEGORY_META,
  DEFAULT_SOCIAL_HANDLES,
  type Priority,
  type SocialHandle,
  type StatusFilter,
  type Task,
  type TaskRequest,
  type TaskSummary,
  type TaskView,
} from './types/task';
import {
  formatDuration,
  getTodayIso,
  getWeekDays,
  shiftDays,
} from './utils/date';
import {
  applyMetaScheme,
  getStoredScheme,
  getSystemScheme,
  toggleColorScheme,
  type ColorScheme,
} from './utils/theme';
import { handleCardPointerLeave, handleCardPointerMove } from './utils/tilt';

const VIEWS: { id: TaskView; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'waiting', label: 'Waiting List' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'all', label: 'All Tasks' },
];

const SOCIAL_STORAGE_KEY = 'daytask-social-handles';
const NOTES_STORAGE_PREFIX = 'daytask-daily-note-';
const USER_STORAGE_KEY = 'daytask-user-session';

function loadUserSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    return parsed?.identifier ? parsed : null;
  } catch {
    return null;
  }
}

function loadSocialHandles(): SocialHandle[] {
  try {
    const raw = localStorage.getItem(SOCIAL_STORAGE_KEY);
    if (!raw) return DEFAULT_SOCIAL_HANDLES;
    const parsed = JSON.parse(raw) as SocialHandle[];
    return Array.isArray(parsed) ? parsed : DEFAULT_SOCIAL_HANDLES;
  } catch {
    return DEFAULT_SOCIAL_HANDLES;
  }
}

function loadDailyNote(isoDate: string): string {
  try {
    return localStorage.getItem(`${NOTES_STORAGE_PREFIX}${isoDate}`) ?? '';
  } catch {
    return '';
  }
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDayRhythm(): { label: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { label: 'Morning Focus' };
  if (hour < 17) return { label: 'Afternoon Flow' };
  if (hour < 21) return { label: 'Evening Wind-down' };
  return { label: 'Night Reflection' };
}

export function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<TaskSummary>({
    total: 0,
    completed: 0,
    active: 0,
    dueToday: 0,
    completedToday: 0,
    overdue: 0,
  });

  const [layoutMode, setLayoutMode] = useState<'list' | 'weekly'>('list');
  const [weekAnchor, setWeekAnchor] = useState<string>(getTodayIso());
  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);

  const [view, setView] = useState<TaskView>('today');
  const [customDate, setCustomDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Quick-add form state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDate, setQuickDate] = useState(getTodayIso());
  const [quickPriority, setQuickPriority] = useState<Priority>('MEDIUM');
  const [quickCategory, setQuickCategory] = useState<string>('Job');
  const [quickDuration, setQuickDuration] = useState<number>(30);
  const [quickInvalid, setQuickInvalid] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const quickInputRef = useRef<HTMLInputElement>(null);
  const quickErrorId = useId();

  // Evernote-style Daily Notes & Reflections
  const activeNoteDate = customDate || getTodayIso();
  const [dailyNote, setDailyNote] = useState<string>(() => loadDailyNote(getTodayIso()));
  const [noteSavedHint, setNoteSavedHint] = useState(false);

  useEffect(() => {
    setDailyNote(loadDailyNote(activeNoteDate));
  }, [activeNoteDate]);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  // Auth & Modals
  const [user, setUser] = useState<UserSession | null>(() => loadUserSession());
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [formOpen, setFormOpen] = useState(false);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanTier>('PRO');
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);

  const [socialHandles] = useState<SocialHandle[]>(() => loadSocialHandles());

  // Theme state
  const [storedScheme, setStoredScheme] = useState<ColorScheme | null>(() => getStoredScheme());
  const [systemScheme, setSystemScheme] = useState<ColorScheme>(() => getSystemScheme());

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => setSystemScheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onMediaChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next = getStoredScheme();
        setStoredScheme(next);
        applyMetaScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!user || !getAuthToken()) {
      setTasks([]);
      setSummary({
        total: 0,
        completed: 0,
        active: 0,
        dueToday: 0,
        completedToday: 0,
        overdue: 0,
      });
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [taskList, summaryData] = await Promise.all([
        fetchTasks(
          layoutMode === 'weekly'
            ? {
                startDate: weekDays[0].iso,
                endDate: weekDays[6].iso,
                status: statusFilter,
                priority: priorityFilter,
                category: categoryFilter,
                q: searchQuery,
              }
            : {
                date: customDate || undefined,
                view: customDate ? undefined : view,
                status: statusFilter,
                priority: priorityFilter,
                category: categoryFilter,
                q: searchQuery,
              }
        ),
        fetchSummary(),
      ]);
      setTasks(taskList);
      setSummary(summaryData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the task service.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    user,
    layoutMode,
    weekDays,
    view,
    customDate,
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
  ]);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      fetchCurrentUser()
        .then((u) => {
          setUser(u);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
          return fetchSubscription();
        })
        .then((sub) => setSubscription(sub))
        .catch(() => {
          setUser(null);
          setSubscription(null);
          localStorage.removeItem(USER_STORAGE_KEY);
        });
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectSpace = (category: string) => {
    setCategoryFilter(category);
    if (category !== 'all') {
      setQuickCategory(category);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      setAuthMode('signin');
      setAuthOpen(true);
      return;
    }
    const trimmed = quickTitle.trim();
    if (!trimmed) {
      setQuickInvalid(true);
      quickInputRef.current?.focus();
      return;
    }

    setIsAdding(true);
    setError(null);
    try {
      await createTask({
        title: trimmed,
        dueDate: quickDate || getTodayIso(),
        priority: quickPriority,
        category: quickCategory,
        estimatedMinutes: quickDuration,
        waitingList: layoutMode === 'list' && view === 'waiting',
      });
      setQuickTitle('');
      setQuickInvalid(false);
      setAnnouncement(`Added task "${trimmed}".`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleSaveModal = async (payload: TaskRequest, existingId?: number) => {
    if (existingId != null) {
      await updateTask(existingId, payload);
      setAnnouncement(`Updated task "${payload.title}".`);
    } else {
      await createTask(payload);
      setAnnouncement(`Created task "${payload.title}".`);
    }
    await loadData();
  };

  const handleToggle = async (id: number) => {
    try {
      const updated = await toggleTask(id);
      setAnnouncement(
        `Marked "${updated.title}" as ${updated.completed ? 'completed' : 'active'}.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  };

  const handleMoveToToday = async (task: Task) => {
    try {
      await updateTask(task.id, {
        title: task.title,
        description: task.description,
        dueDate: getTodayIso(),
        startTime: task.startTime,
        estimatedMinutes: task.estimatedMinutes,
        waitingList: false,
        priority: task.priority,
        category: task.category,
        completed: task.completed,
      });
      setAnnouncement(`Scheduled "${task.title}" for today.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reschedule task.');
    }
  };

  const handleConfirmDelete = async (id: number) => {
    await deleteTask(id);
    setAnnouncement('Task deleted.');
    await loadData();
  };

  const handleAuthSuccess = (session: UserSession) => {
    setUser(session);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
    fetchSubscription()
      .then((sub) => setSubscription(sub))
      .catch(() => setSubscription(null));
    setAnnouncement(`Signed in as ${session.name}.`);
  };

  const openCheckout = (plan: PlanTier) => {
    if (!user) {
      setAuthMode('signin');
      setAuthOpen(true);
      return;
    }
    setCheckoutPlan(plan);
    setCheckoutOpen(true);
  };

  const handleSignOut = () => {
    setUser(null);
    setAuthToken(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAnnouncement('Signed out.');
  };

  const handleNoteChange = (val: string) => {
    setDailyNote(val);
    try {
      localStorage.setItem(`${NOTES_STORAGE_PREFIX}${activeNoteDate}`, val);
      setNoteSavedHint(true);
      setTimeout(() => setNoteSavedHint(false), 1200);
    } catch {
      // ignore
    }
  };

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setContactSent(true);
    setAnnouncement('Thank you! Your inquiry has been noted.');
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  const renderedScheme = storedScheme ?? systemScheme;
  const todayProgressPct =
    summary.dueToday > 0 ? Math.round((summary.completedToday / summary.dueToday) * 100) : 0;

  const activeMinutesPlanned = tasks
    .filter((t) => !t.completed && !t.waitingList)
    .reduce((sum, t) => sum + (t.estimatedMinutes ?? 30), 0);

  const topPriorities = tasks
    .filter((t) => !t.completed && !t.waitingList && t.priority === 'HIGH')
    .slice(0, 3);

  const formattedTodayHeader = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const activeCategoryMeta = CATEGORY_META.find((c) => c.name === categoryFilter);
  const dayRhythm = getDayRhythm();

  return (
    <div className="site-root">
      <div className="scroll-progress-bar" aria-hidden="true" />
      <div className="paper-grain" aria-hidden="true" />
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      {/* Top Product Navigation Header */}
      <header className="site-header">
        <div className="site-header-inner">
          <a href="#top" className="brand-link">
            <BrandLogo size={36} />
            <div>
              <span className="brand-name">DayTask</span>
              <span className="brand-tag">Daily Planner</span>
            </div>
          </a>

          <nav className="site-nav" aria-label="Primary navigation">
            <a href="#about" className="nav-link">
              About
            </a>
            <a href="#features" className="nav-link">
              Features
            </a>
            <a href="#how-it-works" className="nav-link">
              How It Works
            </a>
            <a href="#planner" className="nav-link">
              Planner
            </a>
            <a href="#pricing" className="nav-link">
              Pricing
            </a>
            <a href="#contact" className="nav-link">
              Contact
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm theme-toggle"
              onClick={() => setStoredScheme(toggleColorScheme())}
              aria-label={`Switch to ${renderedScheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {renderedScheme === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span className="hide-xs">{renderedScheme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {user ? (
              <div className="user-session-bar">
                <span className="sage-pill">
                  {user.name}
                  {subscription && subscription.plan !== 'STARTER' ? ` · ${subscription.plan}` : ''}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSignOut}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthOpen(true);
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthOpen(true);
                  }}
                >
                  Start with Free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="hero-section">
        <div className="hero-inner">
          <div className="hero-eyebrow">
            <span className="sage-pill">Structured Daily Journal</span>
            <span className="burgundy-pill">Time-Blocked Planner</span>
          </div>
          <h1 className="hero-title">
            Plan your day with calm clarity, time-blocking, and purpose.
          </h1>
          <p className="hero-subtitle">
            Inspired by classic daily planner templates—combining Top 3 Priorities,
            time-blocked schedules, a Weekly Board, Waiting List backlog, and 12 Life
            Spaces in one serene workspace.
          </p>
          <div className="hero-ctas">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (user) {
                  document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth' });
                } else {
                  setAuthMode('signup');
                  setAuthOpen(true);
                }
              }}
            >
              Start with Free
            </button>
            <a href="#how-it-works" className="btn btn-secondary">
              See How It Works
            </a>
          </div>

          <div className="hero-metrics">
            <div
              className="hero-metric-item tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <strong>Top 3 Priorities</strong>
              <span>Focus on what moves the needle</span>
            </div>
            <div
              className="hero-metric-item tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <strong>Time-Blocked Schedule</strong>
              <span>Estimate durations and balance workload</span>
            </div>
            <div
              className="hero-metric-item tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <strong>12 Life Spaces</strong>
              <span>Job, Study, Travel, Tour, Foods &amp; more</span>
            </div>
          </div>

          <HeroShowcaseAnimation />
        </div>
      </section>

      {/* Interactive Daily Planner Workspace */}
      <section id="planner" className="planner-section" aria-label="Interactive Daily Planner">
        <div className="workspace-shell">
          <aside className="sidebar" aria-label="Life spaces">
            <nav className="spaces-nav" aria-label="Life spaces">
              <div className="sidebar-section-header">
                <span>Life Spaces</span>
              </div>
              <ul className="spaces-list">
                <li>
                  <button
                    type="button"
                    className={`space-btn ${categoryFilter === 'all' ? 'is-active' : ''}`}
                    onClick={() => handleSelectSpace('all')}
                  >
                    <span className="space-icon">
                      <SpaceIcon name="all" />
                    </span>
                    <span className="space-label">All Spaces</span>
                  </button>
                </li>
                {CATEGORY_META.map((cat) => (
                  <li key={cat.name}>
                    <button
                      type="button"
                      className={`space-btn ${categoryFilter === cat.name ? 'is-active' : ''}`}
                      onClick={() => handleSelectSpace(cat.name)}
                    >
                      <span className="space-icon">
                        <SpaceIcon name={cat.name} />
                      </span>
                      <span className="space-label">{cat.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <div className="main-column">
            <div className="top-header">
              <div>
                <div className="rhythm-pill">
                  <span className="rhythm-dot" aria-hidden="true" />
                  <span className="mono-meta">
                    {dayRhythm.label} · {getGreeting()} · {formattedTodayHeader}
                  </span>
                </div>
                <h2 className="section-heading">
                  {activeCategoryMeta
                    ? activeCategoryMeta.name
                    : layoutMode === 'weekly'
                      ? 'Weekly Time-Block Board'
                      : 'Daily Focus & Planner'}
                </h2>
                {activeCategoryMeta && (
                  <p className="section-tagline">{activeCategoryMeta.tagline}</p>
                )}
              </div>

              <div className="header-controls">
                <div className="mode-switch" role="group" aria-label="Planner layout mode">
                  <button
                    type="button"
                    className={`mode-btn ${layoutMode === 'list' ? 'is-active' : ''}`}
                    onClick={() => setLayoutMode('list')}
                  >
                    Daily List
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${layoutMode === 'weekly' ? 'is-active' : ''}`}
                    onClick={() => setLayoutMode('weekly')}
                  >
                    Weekly Board
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!user) {
                      setAuthMode('signin');
                      setAuthOpen(true);
                      return;
                    }
                    setEditingTask(null);
                    setModalDefaultDate(customDate || getTodayIso());
                    setFormOpen(true);
                  }}
                >
                  + New Task
                </button>
              </div>
            </div>

            {/* Mobile horizontal spaces scroller */}
            <div className="mobile-spaces" aria-label="Quick life spaces filter">
              <button
                type="button"
                className={`space-chip ${categoryFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => handleSelectSpace('all')}
              >
                All Spaces
              </button>
              {CATEGORY_META.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  className={`space-chip ${categoryFilter === cat.name ? 'is-active' : ''}`}
                  onClick={() => handleSelectSpace(cat.name)}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Evernote-inspired Top 3 Priorities Strip */}
            {topPriorities.length > 0 && (
              <section className="top-priorities-card" aria-label="Top priorities">
                <div className="sidebar-section-header">
                  <span>Top Priorities Today</span>
                  <span className="burgundy-pill">High Focus</span>
                </div>
                <div className="top-priorities-grid">
                  {topPriorities.map((p, idx) => (
                    <div key={p.id} className="priority-spotlight">
                      <span className="mono-meta">0{idx + 1}</span>
                      <span className="priority-spotlight-title">{p.title}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="summary-grid" aria-label="Daily overview">
              <div className="stat-card stat-card-sage">
                <span className="stat-label">Today&apos;s Progress</span>
                <div className="stat-value-row">
                  <strong className="stat-value">
                    {summary.completedToday} / {summary.dueToday}
                  </strong>
                  <span className="stat-pct">{todayProgressPct}%</span>
                </div>
                <progress
                  className="daily-progress"
                  max={Math.max(summary.dueToday, 1)}
                  value={summary.completedToday}
                  aria-label={`Today's task completion: ${todayProgressPct}%`}
                >
                  {todayProgressPct}%
                </progress>
              </div>

              <div className="stat-card">
                <span className="stat-label">Planned Workload</span>
                <strong className="stat-value">
                  {activeMinutesPlanned > 0 ? formatDuration(activeMinutesPlanned) : '0m'}
                </strong>
                <span className="stat-hint">{summary.active} active tasks overall</span>
              </div>

              <div className={`stat-card ${summary.overdue > 0 ? 'stat-card-burgundy' : ''}`}>
                <span className="stat-label">Overdue</span>
                <strong className="stat-value">{summary.overdue}</strong>
                <span className="stat-hint">
                  {summary.overdue > 0 ? 'Needs attention' : 'All caught up'}
                </span>
              </div>
            </section>

            <section className="quick-add-card" aria-label="Quick add task">
              <form onSubmit={handleQuickAdd} noValidate className="quick-add-form">
                <div className="quick-title-wrap">
                  <label htmlFor="quick-task-title" className="visually-hidden">
                    New task title
                  </label>
                  <input
                    ref={quickInputRef}
                    id="quick-task-title"
                    name="title"
                    type="text"
                    required
                    maxLength={150}
                    value={quickTitle}
                    aria-invalid={quickInvalid ? 'true' : 'false'}
                    aria-describedby={quickInvalid ? quickErrorId : undefined}
                    className={quickInvalid ? 'user-invalid-fallback' : ''}
                    onChange={(e) => {
                      setQuickTitle(e.target.value);
                      if (quickInvalid && e.target.value.trim().length > 0) {
                        setQuickInvalid(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                        e.preventDefault();
                      }
                    }}
                    placeholder={`Quick add to ${quickCategory} — e.g., Client call, Study Java, Book flights...`}
                  />
                  {quickInvalid && (
                    <div id={quickErrorId} className="error-msg">
                      Error: Please enter a task title before adding.
                    </div>
                  )}
                </div>

                <div className="quick-controls">
                  <label htmlFor="quick-task-date" className="visually-hidden">
                    Due date
                  </label>
                  <input
                    id="quick-task-date"
                    name="dueDate"
                    type="date"
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                  />

                  <label htmlFor="quick-task-duration" className="visually-hidden">
                    Duration
                  </label>
                  <select
                    id="quick-task-duration"
                    name="duration"
                    value={quickDuration}
                    onChange={(e) => setQuickDuration(Number(e.target.value))}
                  >
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                  </select>

                  <label htmlFor="quick-task-priority" className="visually-hidden">
                    Priority
                  </label>
                  <select
                    id="quick-task-priority"
                    name="priority"
                    value={quickPriority}
                    onChange={(e) => setQuickPriority(e.target.value as Priority)}
                  >
                    <option value="HIGH">High Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="LOW">Low Priority</option>
                  </select>

                  <label htmlFor="quick-task-category" className="visually-hidden">
                    Category
                  </label>
                  <select
                    id="quick-task-category"
                    name="category"
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <button type="submit" className="btn btn-primary" disabled={isAdding}>
                    {isAdding ? 'Adding...' : '+ Add Task'}
                  </button>
                </div>
              </form>
            </section>

            {layoutMode === 'list' && (
              <nav className="view-bar" aria-label="Task schedule views">
                <div className="view-tabs" role="tablist">
                  {VIEWS.map((item) => {
                    const active = !customDate && view === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`view-tab ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          setCustomDate('');
                          setView(item.id);
                        }}
                      >
                        {item.label}
                        {item.id === 'overdue' && summary.overdue > 0 && (
                          <span className="tab-badge">{summary.overdue}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="date-jump">
                  <label htmlFor="jump-date">Jump to day:</label>
                  <input
                    id="jump-date"
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                  />
                  {customDate && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setCustomDate('')}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </nav>
            )}

            <search className="filter-bar">
              <form
                onSubmit={(e) => e.preventDefault()}
                className="filter-form"
                aria-label="Filter tasks"
              >
                <div className="filter-group filter-search">
                  <label htmlFor="filter-q" className="visually-hidden">
                    Search tasks
                  </label>
                  <input
                    id="filter-q"
                    name="q"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks, travel plans, foods, study notes..."
                  />
                </div>

                <div className="filter-group">
                  <label htmlFor="filter-status" className="visually-hidden">
                    Status
                  </label>
                  <select
                    id="filter-status"
                    name="status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active only</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="filter-priority" className="visually-hidden">
                    Priority
                  </label>
                  <select
                    id="filter-priority"
                    name="priority"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
                  >
                    <option value="">All priorities</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="filter-category" className="visually-hidden">
                    Category
                  </label>
                  <select
                    id="filter-category"
                    name="category"
                    value={categoryFilter}
                    onChange={(e) => handleSelectSpace(e.target.value)}
                  >
                    <option value="all">All spaces</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </form>
            </search>

            <main className="task-list-section">
              {error && (
                <div className="error-banner" role="alert">
                  <span>{error}</span>
                  <button type="button" className="btn-ghost" onClick={loadData}>
                    Retry
                  </button>
                </div>
              )}

              {!user ? (
                <div className="empty-state">
                  <span className="sage-pill">Protected Workspace</span>
                  <h3>Sign in to access your personal planner</h3>
                  <p>
                    Your tasks, time blocks, and Life Spaces are private to your account.
                  </p>
                  <div className="empty-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setAuthMode('signup');
                        setAuthOpen(true);
                      }}
                    >
                      Start with Free
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setAuthMode('signin');
                        setAuthOpen(true);
                      }}
                    >
                      Sign In
                    </button>
                  </div>
                </div>
              ) : layoutMode === 'weekly' ? (
                <WeeklyBoard
                  weekDays={weekDays}
                  tasks={tasks}
                  onToggle={handleToggle}
                  onEdit={(t) => {
                    setEditingTask(t);
                    setFormOpen(true);
                  }}
                  onQuickAddForDay={(iso) => {
                    setEditingTask(null);
                    setModalDefaultDate(iso);
                    setFormOpen(true);
                  }}
                  onPrevWeek={() => setWeekAnchor((prev) => shiftDays(prev, -7))}
                  onNextWeek={() => setWeekAnchor((prev) => shiftDays(prev, 7))}
                  onThisWeek={() => setWeekAnchor(getTodayIso())}
                />
              ) : isLoading ? (
                <p className="empty-state">Loading your tasks...</p>
              ) : tasks.length === 0 ? (
                <div className="empty-state">
                  <p>No tasks scheduled for this view yet.</p>
                  <div className="empty-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setEditingTask(null);
                        setModalDefaultDate(customDate || getTodayIso());
                        setFormOpen(true);
                      }}
                    >
                      + Create a task
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="task-list">
                  {tasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={handleToggle}
                      onEdit={(t) => {
                        setEditingTask(t);
                        setFormOpen(true);
                      }}
                      onDelete={(t) => setDeletingTask(t)}
                      onMoveToToday={handleMoveToToday}
                    />
                  ))}
                </ul>
              )}
            </main>

            {/* Evernote-style Daily Notes & Reflection */}
            <section className="reflection-card" aria-label="Daily notes and reflection">
              <div className="sidebar-section-header">
                <span>Daily Notes &amp; Reflection ({activeNoteDate})</span>
                <span className="mono-meta">{noteSavedHint ? 'Saved' : 'Auto-saved'}</span>
              </div>
              <label htmlFor="daily-reflection-note" className="visually-hidden">
                Daily notes and reflection
              </label>
              <textarea
                id="daily-reflection-note"
                rows={3}
                value={dailyNote}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Jot down key wins, gratitude, meeting takeaways, or tomorrow's focus..."
              />
            </section>
          </div>
        </div>
      </section>

      {/* About & Purpose Section */}
      <section id="about" className="landing-section landing-section-alt">
        <div className="landing-container about-grid">
          <div className="about-copy">
            <span className="sage-pill">About &amp; Purpose</span>
            <h2 className="landing-heading">Why DayTask exists</h2>
            <p className="landing-lead">
              Most to-do lists pile up tasks without respecting how much time a day
              actually holds. DayTask was built to give individuals, students, and
              teams one calm place to focus on their Top 3 Priorities, time-block
              realistic hours, organize every life space, and close each evening with
              intentional reflection.
            </p>
          </div>

          <div
            className="about-live-card tilt-card"
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <span className="burgundy-pill">Live Production App</span>
            <h3>Access DayTask Anywhere</h3>
            <p className="about-live-desc">
              Always-on cloud workspace synced to your account across desktop and mobile.
            </p>
            <a
              href="https://daytask-808523907959.us-central1.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="live-url-box"
            >
              https://daytask-808523907959.us-central1.run.app
            </a>
            <div className="owner-links">
              <a
                href="https://daytask-808523907959.us-central1.run.app"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                Open Live URL
              </a>
              <a href="#planner" className="btn btn-secondary btn-sm">
                Go to Planner
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="landing-section">
        <div className="landing-container">
          <div className="section-intro">
            <span className="sage-pill">Core Capabilities</span>
            <h2 className="landing-heading">Everything a modern daily planner needs</h2>
            <p className="landing-lead">
              Designed around proven daily-journal templates so your work, study, travel,
              and personal routines stay effortless.
            </p>
          </div>

          <div className="features-grid">
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">01 · Focus</span>
              <h3>Top 3 Priorities</h3>
              <p>
                Automatically surfaces your highest-priority active tasks at the top of
                your day so you never lose sight of what matters most.
              </p>
            </article>
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">02 · Time-Blocking</span>
              <h3>Duration &amp; Workload</h3>
              <p>
                Assign start times and estimated durations to every task and watch your
                remaining planned workload update in real time.
              </p>
            </article>
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">03 · Calendar</span>
              <h3>Weekly Time-Block Board</h3>
              <p>
                Switch from a focused Daily List to a 7-day Monday–Sunday board to balance
                your week at a glance.
              </p>
            </article>
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">04 · Backlog</span>
              <h3>Waiting List</h3>
              <p>
                Park unscheduled ideas without cluttering today, then promote them with a
                single click when you are ready.
              </p>
            </article>
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">05 · Organization</span>
              <h3>12 Life Spaces</h3>
              <p>
                Dedicated spaces for Job, Study, Planning, Travel, Tour, Foods, Favourite
                Things, Social, Health, Personal, Errands, and General.
              </p>
            </article>
            <article
              className="feature-card tilt-card"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              <span className="mono-meta">06 · Journal</span>
              <h3>Daily Notes &amp; Reflection</h3>
              <p>
                Capture meeting notes, wins, and end-of-day reflections right below your
                schedule—automatically saved per date.
              </p>
            </article>
          </div>
        </div>
      </section>

      <HowItWorksSection />

      {/* Pricing Section */}
      <section id="pricing" className="landing-section">
        <div className="landing-container">
          <div className="section-intro">
            <span className="sage-pill">Simple Pricing</span>
            <h2 className="landing-heading">Start free, upgrade as you grow</h2>
            <p className="landing-lead">
              Transparent plans for individuals, students, and product teams.
            </p>
          </div>

          <div className="pricing-grid">
            <div className="pricing-card">
              <span className="mono-meta">Starter</span>
              <h3 className="pricing-price">$0</h3>
              <p className="pricing-desc">Everything you need for daily personal planning.</p>
              <ul className="pricing-features">
                <li>Daily &amp; Weekly Calendar Board</li>
                <li>12 Life Spaces &amp; Social Handles</li>
                <li>Waiting List &amp; Daily Reflection</li>
              </ul>
              <a href="#planner" className="btn btn-secondary">
                Use Free Now
              </a>
            </div>

            <div className="pricing-card pricing-card-featured tilt-card" onPointerMove={handleCardPointerMove} onPointerLeave={handleCardPointerLeave}>
              <span className="burgundy-pill">Pro · Most Popular</span>
              <h3 className="pricing-price">
                $8<span>/mo</span>
              </h3>
              <p className="pricing-desc">Cloud sync, recurring routines, and time analytics.</p>
              <ul className="pricing-features">
                <li>Google &amp; Outlook Calendar Sync</li>
                <li>Recurring Daily &amp; Weekly Habits</li>
                <li>Unlimited Time-Block Templates</li>
              </ul>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openCheckout('PRO')}
              >
                {subscription?.plan === 'PRO' ? 'Active · Manage Payment' : 'Upgrade with Card / UPI'}
              </button>
            </div>

            <div className="pricing-card tilt-card" onPointerMove={handleCardPointerMove} onPointerLeave={handleCardPointerLeave}>
              <span className="mono-meta">Team</span>
              <h3 className="pricing-price">
                $18<span>/seat</span>
              </h3>
              <p className="pricing-desc">Shared weekly boards and team capacity tracking.</p>
              <ul className="pricing-features">
                <li>Shared Team Weekly Boards</li>
                <li>Workload &amp; Capacity Tracking</li>
                <li>Priority Support &amp; SSO</li>
              </ul>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openCheckout('TEAM')}
              >
                {subscription?.plan === 'TEAM' ? 'Active · Manage Payment' : 'Upgrade Team Plan'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Inquiry Section */}
      <section id="contact" className="landing-section landing-section-alt">
        <div className="landing-container contact-grid">
          <div className="owner-card">
            <span className="sage-pill">Support &amp; Enterprise</span>
            <h2 className="landing-heading">Built for teams and solo makers</h2>
            <p className="landing-lead">
              Have questions about DayTask, team licensing, or custom onboarding? Send us
              a note and we&apos;ll get back to you promptly.
            </p>
            <div className="owner-links">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthOpen(true);
                }}
              >
                Start with Free
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPricingOpen(true)}
              >
                Compare Plans
              </button>
            </div>
          </div>

          <form className="contact-form-card" onSubmit={handleContactSubmit}>
            <h3 className="dialog-title">Get in touch</h3>
            <p className="section-tagline">
              Questions about licensing, custom deployments, or team onboarding?
            </p>
            <div className="form-field">
              <label htmlFor="contact-name">Your name</label>
              <input
                id="contact-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div className="form-field">
              <label htmlFor="contact-email">Email address</label>
              <input
                id="contact-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="form-field">
              <label htmlFor="contact-msg">Message</label>
              <textarea
                id="contact-msg"
                rows={3}
                required
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Tell us about your team or use case..."
              />
            </div>
            {contactSent && (
              <div className="sage-banner" role="status">
                Thank you for reaching out. We will reply shortly.
              </div>
            )}
            <button type="submit" className="btn btn-primary">
              Send Message
            </button>
          </form>
        </div>
      </section>

      {/* Structured Footer */}
      <footer className="site-footer">
        <div className="landing-container footer-grid">
          <div className="footer-brand">
            <a href="#top" className="brand-link">
              <BrandLogo size={32} />
              <span className="brand-name">DayTask</span>
            </a>
            <p className="footer-desc">
              A calm, time-blocked daily planner and personal life journal built for
              individuals and high-focus teams.
            </p>
          </div>

          <div className="footer-col">
            <h4>Product</h4>
            <a href="#about">About &amp; Purpose</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#planner">Live Planner</a>
            <a href="#pricing">Pricing</a>
          </div>

          <div className="footer-col">
            <h4>Life Spaces</h4>
            <a href="#planner" onClick={() => handleSelectSpace('Job')}>
              Job &amp; Career
            </a>
            <a href="#planner" onClick={() => handleSelectSpace('Study')}>
              Study &amp; Learning
            </a>
            <a href="#planner" onClick={() => handleSelectSpace('Travel')}>
              Travel &amp; Tour
            </a>
            <a href="#planner" onClick={() => handleSelectSpace('Foods')}>
              Foods &amp; Favorites
            </a>
          </div>

          <div className="footer-col">
            <h4>Owner &amp; Social Handles</h4>
            <a href="https://inaiyarhasnain.me" target="_blank" rel="noopener noreferrer">
              Naiyar Hasnain · inaiyarhasnain.me
            </a>
            <div className="footer-socials">
              {socialHandles.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-pill"
                >
                  <SocialIcon platform={item.platform} />
                  <span className="social-platform">{item.platform}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="landing-container footer-bottom">
          <span className="mono-meta">
            © {new Date().getFullYear()} DayTask · Owned by Naiyar Hasnain (inaiyarhasnain.me)
          </span>
          <span className="mono-meta">Crafted for daily clarity · All rights reserved</span>
        </div>
      </footer>

      <AuthDialog
        open={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <TaskFormDialog
        open={formOpen}
        editingTask={editingTask}
        defaultDate={modalDefaultDate ?? (customDate || getTodayIso())}
        defaultCategory={categoryFilter}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
          setModalDefaultDate(undefined);
        }}
        onSave={handleSaveModal}
      />

      <ConfirmDeleteDialog
        task={deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />

      <PricingDialog
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        onSelectPlan={openCheckout}
      />

      <CheckoutDialog
        open={checkoutOpen}
        initialPlan={checkoutPlan}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(sub) => {
          setSubscription(sub);
          setAnnouncement(`Subscribed to ${sub.plan} via ${sub.paymentLabel}.`);
        }}
      />
    </div>
  );
}

export default App;
