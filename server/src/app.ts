import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ensureWorkspace, getDb, newId, resetWorkspace } from './db.js';
import { createSync, type SyncDb } from './wsync.js';
import { followUps, stats, type AppRow, type EventRow } from './insights.js';
import { STAGES } from './seed.js';

const WS_RE = /^[a-z0-9-]{4,64}$/;

declare module 'express-serve-static-core' {
  interface Request {
    ws: string;
  }
}

const appInput = z.object({
  company: z.string().trim().min(1).max(80),
  role: z.string().trim().min(1).max(80),
  location: z.string().trim().max(80).default(''),
  salary: z.string().trim().max(40).default(''),
  url: z.union([z.string().trim().url().max(300), z.literal('')]).default(''),
  contact: z.string().trim().max(80).default(''),
  notes: z.string().max(2000).default(''),
  stage: z.enum(STAGES).default('wishlist'),
  priority: z.number().int().min(1).max(3).default(2),
});

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  // Keeps each visitor's workspace consistent across serverless instances (see wsync.ts).
  app.use(createSync({
    db: () => getDb() as unknown as SyncDb,
    wsOf: (req) => String(req.header('x-workspace') ?? 'demo').toLowerCase(),
    tables: [
      { name: 'workspaces', where: 'id = ?' },
      { name: 'applications', where: 'workspace = ?' },
      { name: 'events', where: 'workspace = ?' },
    ],
  }).middleware);
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => {
    getDb();
    res.json({ status: 'ok', service: 'hire-ish api', stages: STAGES });
  });

  // Every visitor gets their own demo workspace (id kept in localStorage), seeded on first use.
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const raw = String(req.header('x-workspace') ?? 'demo').toLowerCase();
    if (!WS_RE.test(raw)) return res.status(400).json({ error: 'Invalid workspace id' });
    req.ws = raw;
    ensureWorkspace(raw);
    next();
  });

  const all = (ws: string) =>
    getDb().prepare('SELECT * FROM applications WHERE workspace = ? ORDER BY position, id').all(ws) as AppRow[];
  const one = (ws: string, id: number) =>
    getDb().prepare('SELECT * FROM applications WHERE workspace = ? AND id = ?').get(ws, id) as AppRow | undefined;
  const log = (ws: string, id: number, kind: string, stage: string | null, body: string) =>
    getDb().prepare('INSERT INTO events (id, workspace, application_id, kind, stage, body, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(newId(), ws, id, kind, stage, body, new Date().toISOString());
  const idParam = (req: Request) => Number.parseInt(req.params.id, 10);

  app.get('/api/applications', (req, res) => res.json(all(req.ws)));

  app.post('/api/applications', (req, res) => {
    const parsed = appInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid application', issues: parsed.error.issues });
    const a = parsed.data;
    const now = new Date().toISOString();
    const pos = (getDb().prepare('SELECT COALESCE(MIN(position), 0) - 1 AS p FROM applications WHERE workspace = ? AND stage = ?').get(req.ws, a.stage) as { p: number }).p;
    const info = getDb()
      .prepare(`INSERT INTO applications (id, workspace, company, role, location, salary, url, contact, stage, priority, position, applied_at, last_activity_at, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(newId(), req.ws, a.company, a.role, a.location, a.salary, a.url, a.contact, a.stage, a.priority, pos, a.stage === 'wishlist' ? null : now, now, a.notes, now);
    const id = Number(info.lastInsertRowid);
    log(req.ws, id, 'created', a.stage, `Added to ${a.stage}`);
    res.status(201).json(one(req.ws, id));
  });

  app.patch('/api/applications/:id', (req, res) => {
    const id = idParam(req);
    const current = one(req.ws, id);
    if (!current) return res.status(404).json({ error: 'Application not found' });
    const parsed = appInput.partial().omit({ stage: true }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update', issues: parsed.error.issues });
    const next = { ...current, ...Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) };
    getDb()
      .prepare('UPDATE applications SET company=?, role=?, location=?, salary=?, url=?, contact=?, priority=?, notes=? WHERE id=? AND workspace=?')
      .run(next.company, next.role, next.location, next.salary, next.url, next.contact, next.priority, next.notes, id, req.ws);
    res.json(one(req.ws, id));
  });

  app.post('/api/applications/:id/move', (req, res) => {
    const id = idParam(req);
    const current = one(req.ws, id);
    if (!current) return res.status(404).json({ error: 'Application not found' });
    const parsed = z.object({ stage: z.enum(STAGES), position: z.number().optional() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid stage' });
    const { stage, position } = parsed.data;
    const now = new Date().toISOString();
    const appliedAt = current.applied_at ?? (stage !== 'wishlist' ? now : null);
    getDb()
      .prepare('UPDATE applications SET stage=?, position=?, applied_at=?, last_activity_at=? WHERE id=? AND workspace=?')
      .run(stage, position ?? current.position, appliedAt, stage === current.stage ? current.last_activity_at : now, id, req.ws);
    if (stage !== current.stage) log(req.ws, id, 'moved', stage, `Moved to ${stage}`);
    res.json(one(req.ws, id));
  });

  app.post('/api/applications/:id/followup', (req, res) => {
    const id = idParam(req);
    if (!one(req.ws, id)) return res.status(404).json({ error: 'Application not found' });
    getDb().prepare('UPDATE applications SET followed_up_at=? WHERE id=? AND workspace=?').run(new Date().toISOString(), id, req.ws);
    log(req.ws, id, 'followup', null, 'Sent a follow-up');
    res.json(one(req.ws, id));
  });

  app.get('/api/applications/:id/events', (req, res) => {
    const id = idParam(req);
    if (!one(req.ws, id)) return res.status(404).json({ error: 'Application not found' });
    res.json(getDb().prepare('SELECT * FROM events WHERE workspace = ? AND application_id = ? ORDER BY at DESC, id DESC').all(req.ws, id));
  });

  app.post('/api/applications/:id/notes', (req, res) => {
    const id = idParam(req);
    if (!one(req.ws, id)) return res.status(404).json({ error: 'Application not found' });
    const parsed = z.object({ body: z.string().trim().min(1).max(1000) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Note cannot be empty' });
    log(req.ws, id, 'note', null, parsed.data.body);
    getDb().prepare('UPDATE applications SET last_activity_at=? WHERE id=? AND workspace=?').run(new Date().toISOString(), id, req.ws);
    res.status(201).json({ ok: true });
  });

  app.delete('/api/applications/:id', (req, res) => {
    const id = idParam(req);
    const info = getDb().prepare('DELETE FROM applications WHERE id = ? AND workspace = ?').run(id, req.ws);
    getDb().prepare('DELETE FROM events WHERE application_id = ? AND workspace = ?').run(id, req.ws);
    if (info.changes === 0) return res.status(404).json({ error: 'Application not found' });
    res.status(204).end();
  });

  app.get('/api/followups', (req, res) => res.json(followUps(all(req.ws))));

  app.get('/api/stats', (req, res) => {
    const events = getDb().prepare('SELECT application_id, kind, stage, at FROM events WHERE workspace = ?').all(req.ws) as EventRow[];
    res.json(stats(all(req.ws), events));
  });

  app.post('/api/reset', (req, res) => {
    resetWorkspace(req.ws);
    res.json({ ok: true });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}

// The Express app is default-exported; api/index.ts (the Vercel Function) imports it.
const app = createApp();
export default app;
