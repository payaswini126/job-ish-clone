import { STAGES, type Stats } from '../api';
import { CountUp, useReveal } from '../motion';

export default function Insights({ stats }: { stats: Stats }) {
  useReveal([stats]);
  const maxStage = Math.max(1, ...Object.values(stats.byStage));
  const maxWeek = Math.max(1, ...stats.weeks.map((w) => w.count));
  const kpis = [
    { label: 'Applications tracked', value: stats.total, suffix: '', color: 'lemon', icon: '🗂️' },
    { label: 'Response rate', value: stats.responseRate, suffix: '%', color: 'lilac', icon: '📬' },
    { label: 'Interview rate', value: stats.interviewRate, suffix: '%', color: 'mint', icon: '🎤' },
    { label: 'Ghosted', value: stats.ghosted, suffix: '', color: 'pink', icon: '👻' },
  ];
  return (
    <div className="insights">
      <div className="kpis">
        {kpis.map((k, i) => (
          <div key={k.label} className={`kpi bg-${k.color}`} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="kpi__icon" aria-hidden>{k.icon}</span>
            <b><CountUp to={k.value} suffix={k.suffix} /></b>
            <span>{k.label}</span>
          </div>
        ))}
      </div>

      <div className="insights__grid">
        <section className="panel" data-reveal>
          <h2>Pipeline</h2>
          <p className="mono small">APPLICATIONS PER STAGE</p>
          <ul className="funnel">
            {STAGES.map((s) => (
              <li key={s.id}>
                <span className="funnel__label">{s.emoji} {s.label}</span>
                <span className="funnel__track">
                  <span className={`funnel__bar funnel__bar--${s.id}`} style={{ ['--w' as string]: `${(stats.byStage[s.id] / maxStage) * 100}%` }} />
                </span>
                <b>{stats.byStage[s.id]}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel panel--dark" data-reveal>
          <h2>Hit rate</h2>
          <p className="mono small">OF {stats.applied} SENT APPLICATIONS</p>
          <div className="rings">
            <div className="ring ring--lime" style={{ ['--p' as string]: stats.responseRate }}>
              <span><CountUp to={stats.responseRate} suffix="%" /></span>
              <small>replied</small>
            </div>
            <div className="ring ring--orange" style={{ ['--p' as string]: stats.offerRate }}>
              <span><CountUp to={stats.offerRate} suffix="%" /></span>
              <small>offers</small>
            </div>
          </div>
          <p className="small">
            {stats.avgDaysToResponse !== null
              ? `Companies took ${stats.avgDaysToResponse} days on average to reply.`
              : 'No replies yet. Hang in there.'}
          </p>
        </section>

        <section className="panel panel--wide" data-reveal>
          <h2>Momentum</h2>
          <p className="mono small">APPLICATIONS SENT · LAST 8 WEEKS</p>
          <div className="weeks">
            {stats.weeks.map((w, i) => (
              <div key={w.label} className="weeks__col">
                <span className="weeks__n">{w.count}</span>
                <span className="weeks__bar" style={{ ['--h' as string]: `${Math.max(6, (w.count / maxWeek) * 100)}%`, transitionDelay: `${i * 70}ms` }} />
                <span className="mono small">{w.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
