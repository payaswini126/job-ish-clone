import { useEffect, useRef, useState } from 'react';
import { api, STAGES, type Application, type NewApplication, type Stage } from '../api';

export default function AddModal({ stage, onClose, onCreated }: { stage: Stage; onClose: () => void; onCreated: (a: Application) => void }) {
  const [form, setForm] = useState<NewApplication>({ company: '', role: '', location: '', salary: '', url: '', contact: '', notes: '', stage, priority: 2 });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k: keyof NewApplication) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: k === 'priority' ? Number(e.target.value) : e.target.value });

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
      <button className="drawer__backdrop" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <form
        className="modal__card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            onCreated(await api.create(form));
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="modal__head">
          <h2 id="add-title">New application <span aria-hidden>✍️</span></h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="drawer__grid">
          <label>
            <span>Company *</span>
            <input ref={first} required value={form.company} onChange={set('company')} placeholder="e.g. Kiteframe" maxLength={80} />
          </label>
          <label>
            <span>Role *</span>
            <input required value={form.role} onChange={set('role')} placeholder="e.g. Product Designer" maxLength={80} />
          </label>
          <label>
            <span>Location</span>
            <input value={form.location} onChange={set('location')} placeholder="Remote (US)" />
          </label>
          <label>
            <span>Salary range</span>
            <input value={form.salary} onChange={set('salary')} placeholder="$90k–$110k" />
          </label>
          <label>
            <span>Stage</span>
            <select value={form.stage} onChange={set('stage')}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>{s.emoji} {s.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Priority</span>
            <select value={form.priority} onChange={set('priority')}>
              <option value={1}>Maybe</option>
              <option value={2}>Keen</option>
              <option value={3}>Dream job</option>
            </select>
          </label>
          <label className="span2">
            <span>Job post link</span>
            <input type="url" value={form.url} onChange={set('url')} placeholder="https://…" />
          </label>
          <label className="span2">
            <span>Notes</span>
            <textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="Who referred you, what to prep…" />
          </label>
        </div>
        {error && <p className="alert" role="alert">{error}</p>}
        <div className="drawer__actions">
          <button className="btn btn--grape" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add to board'}</button>
          <button className="btn btn--ghost" type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
