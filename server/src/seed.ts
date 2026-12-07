import type Database from 'better-sqlite3';
import { newId } from './ids.js';

export const STAGES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'] as const;
export type Stage = (typeof STAGES)[number];

const DAY = 86_400_000;
const ago = (days: number, now: number) => new Date(now - days * DAY).toISOString();

interface SeedApp {
  company: string;
  role: string;
  location: string;
  salary: string;
  stage: Stage;
  priority: number;
  appliedDaysAgo: number | null;
  lastDaysAgo: number;
  contact?: string;
  notes?: string;
  history: Array<[Stage, number]>; // stage reached, days ago
}

// Fictional companies so the demo never implies a real hiring process.
const APPS: SeedApp[] = [
  { company: 'Kiteframe', role: 'Product Designer', location: 'Remote (US)', salary: '$120k–$140k', stage: 'interview', priority: 3, appliedDaysAgo: 18, lastDaysAgo: 2, contact: 'Maya R. (Design Lead)', notes: 'Portfolio review went well. Panel round on Thursday: prep the onboarding case study.', history: [['applied', 18], ['interview', 6]] },
  { company: 'Pebble Health', role: 'Business Analyst', location: 'Austin, TX', salary: '$95k–$110k', stage: 'applied', priority: 2, appliedDaysAgo: 16, lastDaysAgo: 16, notes: 'Referred by a bootcamp friend. No reply yet.', history: [['applied', 16]] },
  { company: 'Lumen Robotics', role: 'Data Analyst', location: 'Boston, MA', salary: '$100k', stage: 'offer', priority: 3, appliedDaysAgo: 34, lastDaysAgo: 1, contact: 'Jordan K. (Recruiter)', notes: 'Verbal offer! Written offer due Friday. Ask about the learning budget.', history: [['applied', 34], ['interview', 22], ['offer', 1]] },
  { company: 'Northwind Labs', role: 'Junior PM', location: 'New York, NY', salary: '$105k–$125k', stage: 'rejected', priority: 2, appliedDaysAgo: 29, lastDaysAgo: 9, notes: 'Rejected after the take-home. Feedback: tighten the prioritisation story.', history: [['applied', 29], ['interview', 19], ['rejected', 9]] },
  { company: 'Saltwater Studio', role: 'UX Researcher', location: 'Remote', salary: '$90k–$105k', stage: 'applied', priority: 1, appliedDaysAgo: 21, lastDaysAgo: 21, history: [['applied', 21]] },
  { company: 'Orbital Grocers', role: 'Operations Analyst', location: 'Chicago, IL', salary: '$85k', stage: 'applied', priority: 2, appliedDaysAgo: 5, lastDaysAgo: 5, history: [['applied', 5]] },
  { company: 'Fernhill Bank', role: 'Data Engineer', location: 'Charlotte, NC', salary: '$115k–$130k', stage: 'interview', priority: 2, appliedDaysAgo: 12, lastDaysAgo: 4, contact: 'Priya S. (Hiring Manager)', notes: 'SQL screen passed. System design round next.', history: [['applied', 12], ['interview', 4]] },
  { company: 'Tidepool AI', role: 'Product Analyst', location: 'San Francisco, CA', salary: '$130k', stage: 'wishlist', priority: 3, appliedDaysAgo: null, lastDaysAgo: 2, notes: 'Dream role. Tailor resume to their experimentation stack.', history: [] },
  { company: 'Brightloop', role: 'Full Stack Developer', location: 'Remote (US)', salary: '$110k–$135k', stage: 'wishlist', priority: 2, appliedDaysAgo: null, lastDaysAgo: 1, history: [] },
  { company: 'Cobalt Freight', role: 'Project Coordinator', location: 'Denver, CO', salary: '$75k', stage: 'rejected', priority: 1, appliedDaysAgo: 40, lastDaysAgo: 31, history: [['applied', 40], ['rejected', 31]] },
  { company: 'Meadow Insurance', role: 'BI Developer', location: 'Columbus, OH', salary: '$98k', stage: 'applied', priority: 2, appliedDaysAgo: 13, lastDaysAgo: 13, history: [['applied', 13]] },
  { company: 'Quillbox', role: 'Content Designer', location: 'Seattle, WA', salary: '$100k–$115k', stage: 'applied', priority: 1, appliedDaysAgo: 3, lastDaysAgo: 3, history: [['applied', 3]] },
  { company: 'Verdant Energy', role: 'Research Analyst', location: 'Remote', salary: '$92k', stage: 'interview', priority: 3, appliedDaysAgo: 24, lastDaysAgo: 8, contact: 'Alex T. (Recruiter)', history: [['applied', 24], ['interview', 8]] },
  { company: 'Maple & Main', role: 'Growth Analyst', location: 'Portland, OR', salary: '$88k', stage: 'wishlist', priority: 1, appliedDaysAgo: null, lastDaysAgo: 4, history: [] },
  { company: 'Harbor Health', role: 'Data Analyst II', location: 'Miami, FL', salary: '$97k', stage: 'applied', priority: 3, appliedDaysAgo: 27, lastDaysAgo: 27, notes: 'Applied through their careers page. Follow up with the talent team.', history: [['applied', 27]] },
  { company: 'Pixel Orchard', role: 'Associate PM', location: 'Remote (US)', salary: '$100k', stage: 'rejected', priority: 2, appliedDaysAgo: 15, lastDaysAgo: 11, history: [['applied', 15], ['rejected', 11]] },
];

export function seedWorkspace(db: Database.Database, workspace: string, now = Date.now()): void {
  const insApp = db.prepare(`INSERT INTO applications
    (id, workspace, company, role, location, salary, url, contact, stage, priority, position, applied_at, last_activity_at, notes, created_at)
    VALUES (@id, @workspace, @company, @role, @location, @salary, '', @contact, @stage, @priority, @position, @applied_at, @last_activity_at, @notes, @created_at)`);
  const insEvtRaw = db.prepare('INSERT INTO events (id, workspace, application_id, kind, stage, body, at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insEvt = { run: (...a: unknown[]) => insEvtRaw.run(newId(), ...a) };
  APPS.forEach((a, i) => {
    const created = ago(Math.max(a.appliedDaysAgo ?? a.lastDaysAgo, a.lastDaysAgo) + 1, now);
    const info = insApp.run({
      id: newId(),
      workspace,
      company: a.company,
      role: a.role,
      location: a.location,
      salary: a.salary,
      contact: a.contact ?? '',
      stage: a.stage,
      priority: a.priority,
      position: i,
      applied_at: a.appliedDaysAgo === null ? null : ago(a.appliedDaysAgo, now),
      last_activity_at: ago(a.lastDaysAgo, now),
      notes: a.notes ?? '',
      created_at: created,
    });
    const id = Number(info.lastInsertRowid);
    insEvt.run(workspace, id, 'created', 'wishlist', 'Saved to wishlist', created);
    for (const [stage, d] of a.history) insEvt.run(workspace, id, 'moved', stage, `Moved to ${stage}`, ago(d, now));
    if (a.notes) insEvt.run(workspace, id, 'note', null, a.notes, ago(a.lastDaysAgo, now));
  });
}
