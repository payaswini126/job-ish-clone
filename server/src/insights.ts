import type { Stage } from './seed.js';

export interface AppRow {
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

export interface EventRow {
  application_id: number;
  kind: string;
  stage: string | null;
  at: string;
}

const DAY = 86_400_000;
export const FOLLOW_UP_AFTER_DAYS = 7;
export const GHOSTED_AFTER_DAYS = 14;

export const daysSince = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - Date.parse(iso)) / DAY));

/** Applications still waiting on a reply that deserve a nudge, oldest silence first. */
export function followUps(apps: AppRow[], now = Date.now()) {
  return apps
    .filter((a) => a.stage === 'applied' && daysSince(a.last_activity_at, now) >= FOLLOW_UP_AFTER_DAYS)
    .filter((a) => !a.followed_up_at || daysSince(a.followed_up_at, now) >= FOLLOW_UP_AFTER_DAYS)
    .map((a) => ({ ...a, silentDays: daysSince(a.last_activity_at, now), ghosted: daysSince(a.last_activity_at, now) >= GHOSTED_AFTER_DAYS }))
    .sort((a, b) => b.silentDays - a.silentDays);
}

export function stats(apps: AppRow[], events: EventRow[], now = Date.now()) {
  const byStage: Record<Stage, number> = { wishlist: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
  for (const a of apps) byStage[a.stage] += 1;

  const applied = apps.filter((a) => a.applied_at);
  const reached = (id: number, stages: string[]) => events.some((e) => e.application_id === id && e.kind === 'moved' && e.stage && stages.includes(e.stage));
  const responded = applied.filter((a) => reached(a.id, ['interview', 'offer', 'rejected']));
  const interviewed = applied.filter((a) => reached(a.id, ['interview', 'offer']));

  const responseDays: number[] = [];
  for (const a of responded) {
    const first = events
      .filter((e) => e.application_id === a.id && e.kind === 'moved' && e.stage && ['interview', 'offer', 'rejected'].includes(e.stage))
      .map((e) => Date.parse(e.at))
      .sort((x, y) => x - y)[0];
    if (first && a.applied_at) responseDays.push(Math.max(0, (first - Date.parse(a.applied_at)) / DAY));
  }

  // Applications sent per week for the last 8 weeks (oldest first).
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = now - (7 - i) * 7 * DAY;
    const start = end - 7 * DAY;
    return {
      label: new Date(end).toISOString().slice(5, 10),
      count: applied.filter((a) => {
        const t = Date.parse(a.applied_at as string);
        return t > start && t <= end;
      }).length,
    };
  });

  const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));
  return {
    total: apps.length,
    byStage,
    applied: applied.length,
    responseRate: pct(responded.length, applied.length),
    interviewRate: pct(interviewed.length, applied.length),
    offerRate: pct(byStage.offer, applied.length),
    avgDaysToResponse: responseDays.length ? Math.round((responseDays.reduce((s, d) => s + d, 0) / responseDays.length) * 10) / 10 : null,
    ghosted: applied.filter((a) => a.stage === 'applied' && daysSince(a.last_activity_at, now) >= GHOSTED_AFTER_DAYS).length,
    weeks,
  };
}
