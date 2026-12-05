import type { Priority, StatusFilter, Task, TaskRequest, TaskSummary, TaskView } from '../types/task';
import { getAuthHeaders, setAuthToken } from './auth';

const API_BASE = '/api/tasks';

export interface TaskQueryParams {
  date?: string;
  startDate?: string;
  endDate?: string;
  view?: TaskView;
  status?: StatusFilter;
  priority?: Priority | '';
  category?: string;
  q?: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    setAuthToken(null);
    throw new Error('Please sign in to access your tasks.');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string; fields?: Record<string, string> };
      if (body.fields) {
        message = Object.values(body.fields).join(' ');
      } else if (body.message) {
        message = body.message;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function fetchTasks(params: TaskQueryParams): Promise<Task[]> {
  const search = new URLSearchParams();
  if (params.date) search.set('date', params.date);
  else if (params.startDate && params.endDate) {
    search.set('startDate', params.startDate);
    search.set('endDate', params.endDate);
  } else if (params.view) search.set('view', params.view);

  if (params.status && params.status !== 'all') search.set('status', params.status);
  if (params.priority) search.set('priority', params.priority);
  if (params.category && params.category !== 'all') search.set('category', params.category);
  if (params.q && params.q.trim()) search.set('q', params.q.trim());

  const qs = search.toString();
  const res = await fetch(qs ? `${API_BASE}?${qs}` : API_BASE, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Task[]>(res);
}

export async function fetchSummary(): Promise<TaskSummary> {
  const res = await fetch(`${API_BASE}/summary`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<TaskSummary>(res);
}

export async function createTask(payload: TaskRequest): Promise<Task> {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  return handleResponse<Task>(res);
}

export async function updateTask(id: number, payload: TaskRequest): Promise<Task> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  return handleResponse<Task>(res);
}

export async function toggleTask(id: number): Promise<Task> {
  const res = await fetch(`${API_BASE}/${id}/toggle`, {
    method: 'PATCH',
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Task>(res);
}

export async function deleteTask(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<void>(res);
}
