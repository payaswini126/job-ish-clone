import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { followUps, stats, type AppRow } from '../src/insights.js';

const app = createApp();
const ws = (id: string) => ({ 'x-workspace': id });

describe('api', () => {
  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('seeds a fresh workspace with demo applications', async () => {
    const res = await request(app).get('/api/applications').set(ws('test-seed'));
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(16);
  });

  it('keeps workspaces isolated', async () => {
    await request(app).post('/api/applications').set(ws('iso-a')).send({ company: 'Acme', role: 'Analyst' });
    const a = await request(app).get('/api/applications').set(ws('iso-a'));
    const b = await request(app).get('/api/applications').set(ws('iso-b'));
    expect(a.body.length).toBe(17);
    expect(b.body.length).toBe(16);
  });

  it('creates, moves, notes and deletes an application', async () => {
    const h = ws('crud-test');
    const created = await request(app).post('/api/applications').set(h).send({ company: 'Acme', role: 'Analyst', priority: 3 });
    expect(created.status).toBe(201);
    expect(created.body.applied_at).toBeNull();
    const moved = await request(app).post(`/api/applications/${created.body.id}/move`).set(h).send({ stage: 'applied' });
    expect(moved.body.stage).toBe('applied');
    expect(moved.body.applied_at).not.toBeNull();
    await request(app).post(`/api/applications/${created.body.id}/notes`).set(h).send({ body: 'Called recruiter' }).expect(201);
    const events = await request(app).get(`/api/applications/${created.body.id}/events`).set(h);
    expect(events.body.map((e: { kind: string }) => e.kind)).toEqual(expect.arrayContaining(['created', 'moved', 'note']));
    await request(app).delete(`/api/applications/${created.body.id}`).set(h).expect(204);
  });

  it('rejects bad input', async () => {
    await request(app).post('/api/applications').set(ws('bad-input')).send({ company: '' }).expect(400);
    await request(app).get('/api/applications').set({ 'x-workspace': 'NOT VALID!' }).expect(400);
  });

  it('returns follow-ups and stats for the seed', async () => {
    const f = await request(app).get('/api/followups').set(ws('stats-test'));
    expect(f.body.length).toBeGreaterThan(0);
    expect(f.body[0].silentDays).toBeGreaterThanOrEqual(f.body.at(-1).silentDays);
    const s = await request(app).get('/api/stats').set(ws('stats-test'));
    expect(s.body.total).toBe(16);
    expect(s.body.responseRate).toBeGreaterThan(0);
    expect(s.body.weeks).toHaveLength(8);
  });

  it('hides a follow-up for a week once nudged', async () => {
    const h = ws('nudge-test');
    const before = await request(app).get('/api/followups').set(h);
    await request(app).post(`/api/applications/${before.body[0].id}/followup`).set(h).expect(200);
    const after = await request(app).get('/api/followups').set(h);
    expect(after.body.length).toBe(before.body.length - 1);
  });
});

describe('insights', () => {
  const now = Date.parse('2026-12-07T12:00:00Z');
  const base: AppRow = { id: 1, company: 'A', role: 'R', location: '', salary: '', url: '', contact: '', stage: 'applied', priority: 2, position: 0, applied_at: '2026-11-01T12:00:00Z', last_activity_at: '2026-11-01T12:00:00Z', followed_up_at: null, notes: '', created_at: '2026-11-01T12:00:00Z' };

  it('flags ghosted applications after 14 silent days', () => {
    const [f] = followUps([base], now);
    expect(f.ghosted).toBe(true);
    expect(f.silentDays).toBe(36);
  });

  it('computes response rate from stage events', () => {
    const s = stats([base, { ...base, id: 2, stage: 'interview' }], [{ application_id: 2, kind: 'moved', stage: 'interview', at: '2026-11-06T12:00:00Z' }], now);
    expect(s.responseRate).toBe(50);
    expect(s.avgDaysToResponse).toBe(5);
  });
});
