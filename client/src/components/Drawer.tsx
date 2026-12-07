import { useEffect, useRef, useState } from 'react';
import { ago, api, STAGES, type Application, type Stage, type TimelineEvent } from '../api';

interface Props {
  app: Application;
  onClose: () => void;
  onMove: (id: number, stage: Stage) => Promise<void> | void;
  onChanged: () => void;
  onToast: (msg: string) => void;
}

const KIND_ICON: Record<TimelineEvent['kind'], string> = { created: '✨', moved: '➜', note: '📝', followup: '📨' };

export default function Drawer({ app, onClose, onMove, onChanged, onToast }: Props) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ salary: app.salary, contact: app.contact, url: app.url, notes: app.notes, priority: app.priority });
  const [saving, setSaving] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const loadEvents = () => api.events(app.id).then(setEvents).catch(() => setEvents([]));

  useEffect(() => {
    loadEvents();
    setForm({ salary: app.salary, contact: app.contact, url: app.url, notes: app.notes, priority: app.priority });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.id, app.stage]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async () => {
    setSaving(true);
    try {
      await api.update(app.id, form);
      onToast('Saved ✓');
      onChanged();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <button className="drawer__backdrop" aria-label="Close details" onClick={onClose} tabIndex={-1} />
      <aside className={`drawer__panel drawer__panel--${app.stage}`}>
        <header className="drawer__head">
          <span className="card__logo card__logo--lg" aria-hidden>{app.company.slice(0, 1)}</span>
          <div>
            <h2 id="drawer-title">{app.company}</h2>
            <p>{app.role}{app.location ? ` · ${app.location}` : ''}</p>
          </div>
          <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <p className="mono small">STAGE</p>
        <div className="stage-pills" role="radiogroup" aria-label="Stage">
          {STAGES.map((s) => (
            <button
              key={s.id}
              role="radio"
              aria-checked={app.stage === s.id}
              className={`stage-pill stage-pill--${s.id} ${app.stage === s.id ? 'on' : ''}`}
              onClick={() => onMove(app.id, s.id)}
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>

        <div className="drawer__grid">
          <label>
            <span>Salary range</span>
            <input value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="$90k–$110k" />
          </label>
          <label>
            <span>Contact</span>
            <input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="Recruiter name" />
          </label>
          <label className="span2">
            <span>Job post link</span>
            <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" type="url" />
          </label>
          <label className="span2">
            <span>Notes</span>
            <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
          <div className="span2 prio-pick">
            <span>Priority</span>
            {[1, 2, 3].map((n) => (
              <button key={n} className={form.priority === n ? 'on' : ''} onClick={() => setForm({ ...form, priority: n })} aria-pressed={form.priority === n}>
                {['Maybe', 'Keen', 'Dream'][n - 1]}
              </button>
            ))}
          </div>
        </div>
        <div className="drawer__actions">
          <button className="btn btn--ink btn--sm" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          {app.stage === 'applied' && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={async () => {
                await api.followUp(app.id);
                onToast('Follow-up logged 📨');
                loadEvents();
                onChanged();
              }}
            >
              📨 I followed up
            </button>
          )}
          <button
            className="btn btn--danger btn--sm"
            onClick={async () => {
              if (!window.confirm(`Delete ${app.company}?`)) return;
              await api.remove(app.id);
              onToast('Deleted');
              onClose();
              onChanged();
            }}
          >
            Delete
          </button>
        </div>

        <h3 className="drawer__sub">Timeline</h3>
        <form
          className="note-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!note.trim()) return;
            await api.note(app.id, note.trim());
            setNote('');
            loadEvents();
            onChanged();
          }}
        >
          <label className="sr-only" htmlFor="note">Add a note</label>
          <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note, e.g. ‘recruiter call went well’" />
          <button className="btn btn--grape btn--sm" type="submit">Add</button>
        </form>
        <ol className="timeline">
          {events.map((ev) => (
            <li key={ev.id} className={`timeline__item timeline__item--${ev.stage ?? ev.kind}`}>
              <span className="timeline__icon" aria-hidden>{KIND_ICON[ev.kind]}</span>
              <div>
                <p>{ev.body}</p>
                <span className="mono small">{ago(ev.at).toUpperCase()} · {new Date(ev.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
