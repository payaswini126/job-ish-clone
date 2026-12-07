import { useEffect, useRef, useState } from 'react';
import { ago, daysAgo, STAGES, type Application, type Stage } from '../api';

interface DragState {
  id: number;
  x: number;
  y: number;
  offX: number;
  offY: number;
  w: number;
  over: Stage | null;
}

interface Props {
  apps: Application[];
  onMove: (id: number, stage: Stage) => void;
  onOpen: (id: number) => void;
  onAdd: (stage: Stage) => void;
}

export default function Board({ apps, onMove, onOpen, onAdd }: Props) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const pending = useRef<{ id: number; sx: number; sy: number; el: HTMLElement } | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const update = (d: DragState | null) => {
    dragRef.current = d;
    setDrag(d);
  };

  useEffect(() => {
    const stageAt = (x: number, y: number) =>
      ((document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-stage]') as HTMLElement | null)?.dataset.stage as Stage | undefined;

    const onMoveEvt = (e: PointerEvent) => {
      const p = pending.current;
      if (!p) return;
      const d = dragRef.current;
      if (!d && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return;
      e.preventDefault();
      const over = stageAt(e.clientX, e.clientY) ?? null;
      if (d) update({ ...d, x: e.clientX, y: e.clientY, over });
      else {
        const r = p.el.getBoundingClientRect();
        update({ id: p.id, x: e.clientX, y: e.clientY, offX: p.sx - r.left, offY: p.sy - r.top, w: r.width, over });
      }
    };
    const onUp = () => {
      const p = pending.current;
      const d = dragRef.current;
      pending.current = null;
      if (!p) return;
      if (d && d.over) onMove(d.id, d.over);
      else if (!d && p) onOpen(p.id);
      update(null);
    };
    window.addEventListener('pointermove', onMoveEvt);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMoveEvt);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [onMove, onOpen]);

  const dragged = drag ? apps.find((a) => a.id === drag.id) : null;

  return (
    <div className={`board ${drag ? 'board--dragging' : ''}`}>
      {STAGES.map((s) => {
        const cards = apps.filter((a) => a.stage === s.id);
        return (
          <section key={s.id} className={`col col--${s.id} ${drag?.over === s.id ? 'col--over' : ''}`} data-stage={s.id} aria-label={s.label}>
            <header className="col__head">
              <span className="col__emoji" aria-hidden>{s.emoji}</span>
              <div>
                <h2>{s.label}</h2>
                <p className="mono">{s.hint.toUpperCase()}</p>
              </div>
              <span className="col__count">{cards.length}</span>
            </header>
            <div className="col__cards">
              {cards.map((a, i) => (
                <article
                  key={a.id}
                  className={`card card--${s.id} ${drag?.id === a.id ? 'card--ghost' : ''}`}
                  style={{ viewTransitionName: `app-${a.id}`, animationDelay: `${i * 50}ms` }}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpen(a.id);
                    }
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    const handle = (e.target as HTMLElement).closest('.card__handle');
                    if (e.pointerType !== 'mouse' && !handle) {
                      pending.current = null;
                      return;
                    }
                    pending.current = { id: a.id, sx: e.clientX, sy: e.clientY, el: e.currentTarget };
                  }}
                  onClick={(e) => {
                    if ((e.nativeEvent as PointerEvent).pointerType && (e.nativeEvent as PointerEvent).pointerType !== 'mouse') onOpen(a.id);
                  }}
                >
                  <CardBody a={a} />
                </article>
              ))}
              {cards.length === 0 && <p className="col__empty">Drop a card here</p>}
            </div>
            <button className="col__add" onClick={() => onAdd(s.id)}>+ Add</button>
          </section>
        );
      })}
      {drag && dragged && (
        <div
          className={`card card--${dragged.stage} card--floating`}
          style={{ width: drag.w, transform: `translate(${drag.x - drag.offX}px, ${drag.y - drag.offY}px) rotate(-3deg)` }}
          aria-hidden
        >
          <CardBody a={dragged} />
        </div>
      )}
    </div>
  );
}

function CardBody({ a }: { a: Application }) {
  const silent = a.stage === 'applied' ? daysAgo(a.last_activity_at) : 0;
  return (
    <>
      <div className="card__top">
        <span className="card__logo" aria-hidden>{a.company.slice(0, 1)}</span>
        <div className="card__titles">
          <h3>{a.company}</h3>
          <p>{a.role}</p>
        </div>
        <span className="card__handle" aria-label="Drag handle" title="Drag to move">⠿</span>
      </div>
      <div className="card__meta">
        {a.location && <span>📍 {a.location}</span>}
        {a.salary && <span>💸 {a.salary}</span>}
      </div>
      <div className="card__foot">
        <span className="prio" aria-label={`Priority ${a.priority} of 3`}>
          {[1, 2, 3].map((n) => (
            <i key={n} className={n <= a.priority ? 'on' : ''} />
          ))}
        </span>
        {silent >= 14 ? (
          <span className="tag tag--ghost">👻 {silent}d silent</span>
        ) : silent >= 7 ? (
          <span className="tag tag--nudge">⏰ nudge</span>
        ) : (
          <span className="mono small">{ago(a.last_activity_at).toUpperCase()}</span>
        )}
      </div>
    </>
  );
}
