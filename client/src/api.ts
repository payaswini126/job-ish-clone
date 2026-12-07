import { syncFetch } from './wsync';
export type Stage = 'wishlist' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface Application {
  id: number;
  company: string;
  role: string;
  location: string;
  salary: string;
  url: string;
  contact: string;
  stage: Stage;
  priority: number;
  position: number;
  applied_at: string | null;
  last_activity_at: string;
  followed_up_at: string | null;
  notes: string;
  created_at: string;
}

export interface FollowUp extends Application {
  silentDays: number;
  ghosted: boolean;
}

export interface TimelineEvent {
  id: number;
  kind: 'created' | 'moved' | 'note' | 'followup';
  stage: Stage | null;
  body: string;
  at: string;
}

export interface Stats {
  total: number;
  byStage: Record<Stage, number>;
  applied: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  avgDaysToResponse: number | null;
  ghosted: number;
  weeks: { label: string; count: number }[];
}

export const STAGES: { id: Stage; label: string; emoji: string; hint: string }[] = [
  { id: 'wishlist', label: 'Wishlist', emoji: '✨', hint: 'Roles you love' },
  { id: 'applied', label: 'Applied', emoji: '📮', hint: 'Waiting to hear back' },
  { id: 'interview', label: 'Interviewing', emoji: '🎤', hint: 'In the room' },
  { id: 'offer', label: 'Offer', emoji: '🎉', hint: 'You did it' },
  { id: 'rejected', label: 'Not this time', emoji: '🌧️', hint: 'Lessons learned' },
];

function workspaceId(): string {
  const key = 'hireish.workspace';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = `ws-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'demo';
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await syncFetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-workspace': workspaceId(), ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export type NewApplication = Pick<Application, 'company' | 'role' | 'location' | 'salary' | 'url' | 'contact' | 'notes' | 'stage' | 'priority'>;

export const api = {
  list: () => call<Application[]>('/applications'),
  create: (a: NewApplication) => call<Application>('/applications', { method: 'POST', body: JSON.stringify(a) }),
  update: (id: number, a: Partial<NewApplication>) => call<Application>(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(a) }),
  move: (id: number, stage: Stage, position?: number) => call<Application>(`/applications/${id}/move`, { method: 'POST', body: JSON.stringify({ stage, position }) }),
  followUp: (id: number) => call<Application>(`/applications/${id}/followup`, { method: 'POST' }),
  events: (id: number) => call<TimelineEvent[]>(`/applications/${id}/events`),
  note: (id: number, body: string) => call<{ ok: boolean }>(`/applications/${id}/notes`, { method: 'POST', body: JSON.stringify({ body }) }),
  remove: (id: number) => call<void>(`/applications/${id}`, { method: 'DELETE' }),
  followUps: () => call<FollowUp[]>('/followups'),
  stats: () => call<Stats>('/stats'),
  reset: () => call<{ ok: boolean }>('/reset', { method: 'POST' }),
};

export const daysAgo = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86_400_000));
export const ago = (iso: string) => {
  const d = daysAgo(iso);
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d}d ago`;
};
