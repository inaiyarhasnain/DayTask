export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';

export type TaskView = 'today' | 'tomorrow' | 'upcoming' | 'overdue' | 'waiting' | 'all';

export type StatusFilter = 'all' | 'active' | 'completed';

export interface Task {
  id: number;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  priority: Priority;
  category: string;
  startTime?: string | null;
  estimatedMinutes?: number;
  waitingList?: boolean;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRequest {
  title: string;
  description?: string;
  dueDate: string;
  priority: Priority;
  category: string;
  startTime?: string | null;
  estimatedMinutes?: number;
  waitingList?: boolean;
  completed?: boolean;
}

export interface TaskSummary {
  total: number;
  completed: number;
  active: number;
  dueToday: number;
  completedToday: number;
  overdue: number;
}

export interface CategoryMeta {
  name: string;
  icon: string;
  tagline: string;
}

export const CATEGORY_META: readonly CategoryMeta[] = [
  { name: 'Job', icon: 'job', tagline: 'Work, meetings & career' },
  { name: 'Study', icon: 'study', tagline: 'Courses, reading & skills' },
  { name: 'Planning', icon: 'planning', tagline: 'Goals, schedules & sprints' },
  { name: 'Travel', icon: 'travel', tagline: 'Flights, stays & packing' },
  { name: 'Tour', icon: 'tour', tagline: 'Sightseeing & itineraries' },
  { name: 'Foods', icon: 'foods', tagline: 'Meals, cafes & recipes' },
  { name: 'Favourite Things', icon: 'favourite', tagline: 'Wishlist, picks & gems' },
  { name: 'Social', icon: 'social', tagline: 'Posts, events & networking' },
  { name: 'Health', icon: 'health', tagline: 'Fitness, sleep & habits' },
  { name: 'Personal', icon: 'personal', tagline: 'Home, family & life' },
  { name: 'Errands', icon: 'errands', tagline: 'Shopping & quick chores' },
  { name: 'General', icon: 'general', tagline: 'Everything else' },
] as const;

export const CATEGORIES = CATEGORY_META.map((c) => c.name);

export function getCategoryIcon(category: string): string {
  const found = CATEGORY_META.find(
    (c) => c.name.toLowerCase() === category.trim().toLowerCase()
  );
  return found?.icon ?? '📌';
}

export interface SocialHandle {
  id: string;
  platform: string;
  handle: string;
  url: string;
  icon: string;
}

export const DEFAULT_SOCIAL_HANDLES: SocialHandle[] = [
  { id: 'portfolio', platform: 'Portfolio', handle: 'inaiyarhasnain.me', url: 'https://inaiyarhasnain.me', icon: 'web' },
  { id: 'github', platform: 'GitHub', handle: '@inaiyarhasnain', url: 'https://github.com/inaiyarhasnain', icon: 'github' },
  { id: 'linkedin', platform: 'LinkedIn', handle: 'in/inaiyarhasnain', url: 'https://linkedin.com/in/inaiyarhasnain', icon: 'linkedin' },
  { id: 'x', platform: 'X / Twitter', handle: '@inaiyarhasnain', url: 'https://x.com/inaiyarhasnain', icon: 'x' },
  { id: 'instagram', platform: 'Instagram', handle: '@inaiyarhasnain', url: 'https://instagram.com', icon: 'instagram' },
];
