import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, STAGES, type Application, type FollowUp, type Stage, type Stats } from '../api';
import Board from '../components/Board';
import Drawer from '../components/Drawer';
import AddModal from '../components/AddModal';
import FollowUps from '../components/FollowUps';
import Insights from '../components/Insights';
import { withTransition } from '../motion';

type Tab = 'board' | 'followups' | 'insights';
const TABS: { id: Tab; label: string }[] = [
  { id: 'board', label: 'Board' },
  { id: 'followups', label: 'Follow-ups' },
  { id: 'insights', label: 'Insights' },
];

export default function Workspace() {
  const [apps, setApps] = useState<Application[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<Tab>('board');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [adding, setAdding] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [a, f, s] = await Promise.all([api.list(), api.followUps(), api.stats()]);
      setApps(a);
      setFollowUps(f);
      setStats(s);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) => `${a.company} ${a.role} ${a.location}`.toLowerCase().includes(q));
  }, [apps, query]);

  const move = async (id: number, stage: Stage) => {
    const current = apps.find((a) => a.id === id);
    if (!current || current.stage === stage) return;
    withTransition(() => setApps((list) => list.map((a) => (a.id === id ? { ...a, stage } : a))));
    try {
      await api.move(id, stage);
      const label = STAGES.find((s) => s.id === stage)!;
      setToast(`${current.company} → ${label.label} ${label.emoji}`);
      refresh();
    } catch (e) {
      setError((e as Error).message);
      refresh();
    }
  };

  const switchTab = (t: Tab) => withTransition(() => setTab(t));
  const idx = TABS.findIndex((t) => t.id === tab);
  const open = apps.find((a) => a.id === openId) ?? null;

  return (
    <div className="ws">
      <div className="ws__head">
        <div>
          <p className="eyebrow mono">YOUR DEMO WORKSPACE · {apps.length} APPLICATIONS</p>
          <h1 className="ws__title">
            Job search <em className="serif">HQ</em>
          </h1>
        </div>
        <div className="ws__actions">
          <label className="search">
            <span className="sr-only">Search applications</span>
            <span aria-hidden>⌕</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company or role" />
          </label>
          <button className="btn btn--grape magnetic" onClick={() => setAdding('wishlist')}>
            + Add application
          </button>
          <button
            className="btn btn--ghost btn--sm"
            onClick={async () => {
              await api.reset();
              setToast('Demo data restored ✨');
              refresh();
            }}
          >
            Reset demo
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Workspace views" style={{ ['--i' as string]: idx }}>
        <span className="tabs__pill" aria-hidden />
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => switchTab(t.id)}
          >
            {t.label}
            {t.id === 'followups' && followUps.length > 0 && <span className="badge">{followUps.length}</span>}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert" role="alert">
          {error} <button className="btn btn--ghost btn--sm" onClick={refresh}>Retry</button>
        </div>
      )}

      <div className="ws__view" key={tab}>
        {loading ? (
          <div className="skeleton-row">
            {STAGES.map((s) => (
              <div key={s.id} className="skeleton" />
            ))}
          </div>
        ) : tab === 'board' ? (
          <Board apps={filtered} onMove={move} onOpen={setOpenId} onAdd={setAdding} />
        ) : tab === 'followups' ? (
          <FollowUps
            items={followUps}
            onOpen={setOpenId}
            onNudge={async (id) => {
              await api.followUp(id);
              setToast('Nice. We will remind you again in a week.');
              refresh();
            }}
            onMove={move}
          />
        ) : (
          stats && <Insights stats={stats} />
        )}
      </div>

      {open && <Drawer app={open} onClose={() => setOpenId(null)} onMove={move} onChanged={refresh} onToast={setToast} />}
      {adding && (
        <AddModal
          stage={adding}
          onClose={() => setAdding(null)}
          onCreated={(a) => {
            setAdding(null);
            setToast(`${a.company} added 🎉`);
            refresh();
          }}
        />
      )}
      <div className="toast" role="status" aria-live="polite" data-show={!!toast}>
        {toast}
      </div>
    </div>
  );
}
