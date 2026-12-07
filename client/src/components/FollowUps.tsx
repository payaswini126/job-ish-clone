import { type FollowUp, type Stage } from '../api';
import Mascot from './Mascot';

interface Props {
  items: FollowUp[];
  onOpen: (id: number) => void;
  onNudge: (id: number) => void;
  onMove: (id: number, stage: Stage) => void;
}

export default function FollowUps({ items, onOpen, onNudge, onMove }: Props) {
  if (items.length === 0) {
    return (
      <div className="empty">
        <Mascot mood="party" size={120} />
        <h2>Inbox zero, job-hunt edition</h2>
        <p>Nobody has gone quiet on you for more than a week. We'll bring cards back here when it's time to nudge.</p>
      </div>
    );
  }
  return (
    <div className="fu">
      <div className="fu__intro">
        <Mascot mood="worried" size={84} />
        <div>
          <h2>Wait, did you hear back?</h2>
          <p>
            {items.length} applications have been silent for 7+ days. A short, friendly follow-up often gets a reply. Log it here
            and we'll stay quiet for a week.
          </p>
        </div>
      </div>
      <ul className="fu__list">
        {items.map((a) => (
          <li key={a.id} className={`fu__item ${a.ghosted ? 'fu__item--ghost' : ''}`}>
            <button className="fu__main" onClick={() => onOpen(a.id)}>
              <span className="card__logo" aria-hidden>{a.company.slice(0, 1)}</span>
              <span>
                <b>{a.company}</b>
                <small>{a.role}</small>
              </span>
            </button>
            <div className="fu__meter" aria-label={`${a.silentDays} days without a reply`}>
              <span style={{ width: `${Math.min(100, (a.silentDays / 30) * 100)}%` }} />
              <em className="mono">{a.ghosted ? '👻 GHOSTED · ' : ''}{a.silentDays} DAYS SILENT</em>
            </div>
            <div className="fu__actions">
              <button className="btn btn--ink btn--sm" onClick={() => onNudge(a.id)}>📨 I followed up</button>
              <button className="btn btn--ghost btn--sm" onClick={() => onMove(a.id, 'interview')}>🎤 Heard back</button>
              <button className="btn btn--ghost btn--sm" onClick={() => onMove(a.id, 'rejected')}>🌧️ Let it go</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
