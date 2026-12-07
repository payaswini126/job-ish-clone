import { Link, useNavigate } from 'react-router-dom';
import Hero from '../components/Hero';
import Marquee from '../components/Marquee';
import Mascot from '../components/Mascot';
import TiltCard from '../components/TiltCard';
import { CountUp, useReveal, withTransition } from '../motion';

const STEPS = [
  { n: '01', title: 'Save it the second you see it', body: 'Drop a role into your Wishlist with the link, salary range and who referred you. It takes ten seconds, not a new spreadsheet tab.', color: 'lemon' },
  { n: '02', title: 'Drag it as things move', body: 'Applied, interviewing, offer, or not this time: one drag moves the card and stamps the date on its timeline automatically.', color: 'lilac' },
  { n: '03', title: 'Get nudged when it goes quiet', body: 'After 7 silent days a card shows up in Follow-ups. After 14 it is flagged as ghosted, so you can chase it or let it go.', color: 'mint' },
];

export default function Landing() {
  useReveal();
  const navigate = useNavigate();
  const openApp = (e: React.MouseEvent) => {
    e.preventDefault();
    withTransition(() => navigate('/app'));
  };

  return (
    <>
      <Hero />

      <Marquee
        items={['Wait, did I hear back from them?', 'Which résumé did I send?', 'When was that interview again?', 'Is this the same recruiter?', 'Did I ever follow up?']}
      />

      <section id="how" className="section story">
        <div className="story__sticky">
          <p className="eyebrow mono" data-reveal>THE PROBLEM · 01</p>
          <h2 className="display" data-reveal>
            Spreadsheets weren't built for <em className="serif">heartbreak</em>.
          </h2>
          <p className="lede" data-reveal>
            Landing a first job can take 100+ applications. A generic sheet or note app can't tell you who went quiet, what
            stage you're in, or whether your hit rate is getting better. Hire-ish is built for exactly that.
          </p>
        </div>
        <ol className="story__steps">
          {STEPS.map((s) => (
            <li key={s.n} className={`step step--${s.color} wipe`} data-reveal>
              <span className="step__n mono">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="features" className="section">
        <p className="eyebrow mono center" data-reveal>WHAT'S INSIDE · 02</p>
        <h2 className="display center" data-reveal>
          Everything your job hunt needs, <em className="serif">nothing</em> it doesn't.
        </h2>
        <div className="bento">
          <TiltCard className="bento__tile bento__tile--board">
            <div data-reveal className="bento__inner">
              <span className="chip">Kanban pipeline</span>
              <h3>Your whole search on one board</h3>
              <div className="miniboard" aria-hidden="true">
                {[
                  ['Wishlist', ['Tidepool', 'Brightloop'], 'lemon'],
                  ['Applied', ['Pebble', 'Harbor', 'Meadow'], 'sky'],
                  ['Interview', ['Kiteframe', 'Fernhill'], 'lilac'],
                  ['Offer', ['Lumen'], 'mint'],
                ].map(([title, cards, c]) => (
                  <div className="miniboard__col" key={title as string}>
                    <b className="mono">{(title as string).toUpperCase()}</b>
                    {(cards as string[]).map((k, i) => (
                      <span key={k} className={`miniboard__card bg-${c}`} style={{ animationDelay: `${i * 0.4}s` }}>
                        {k}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </TiltCard>
          <TiltCard className="bento__tile bento__tile--nudge">
            <div data-reveal className="bento__inner">
              <span className="chip chip--ink">Follow-up nudges</span>
              <h3>"Did I hear back?" answered</h3>
              <div className="ghostbar"><span style={{ width: '82%' }} /></div>
              <p className="mono small">HARBOR HEALTH · 27 DAYS SILENT · GHOSTED</p>
            </div>
          </TiltCard>
          <TiltCard className="bento__tile bento__tile--gauge">
            <div data-reveal className="bento__inner">
              <span className="chip">Insights</span>
              <h3>Know your hit rate</h3>
              <div className="ring" style={{ ['--p' as string]: 54 }}>
                <span><CountUp to={54} suffix="%" /></span>
              </div>
              <p className="small">response rate on the demo board</p>
            </div>
          </TiltCard>
          <TiltCard className="bento__tile bento__tile--timeline">
            <div data-reveal className="bento__inner">
              <span className="chip">Timeline &amp; notes</span>
              <h3>Every stage, auto-dated</h3>
              <ul className="tl">
                <li><i className="bg-sky" /> Applied <span className="mono">18D AGO</span></li>
                <li><i className="bg-lilac" /> Portfolio review <span className="mono">6D AGO</span></li>
                <li><i className="bg-mint" /> Panel prep notes <span className="mono">2D AGO</span></li>
              </ul>
            </div>
          </TiltCard>
          <TiltCard className="bento__tile bento__tile--private">
            <div data-reveal className="bento__inner">
              <span className="chip chip--ink">No sign-up</span>
              <h3>Your own private demo board</h3>
              <p>Each browser gets its own workspace, pre-filled with 16 sample applications to play with.</p>
            </div>
          </TiltCard>
        </div>
      </section>

      <section className="section showcase">
        <div className="showcase__copy">
          <p className="eyebrow mono" data-reveal>THE BOARD · 03</p>
          <h2 className="display" data-reveal>
            Drag, drop, <em className="serif">done</em>.
          </h2>
          <p className="lede" data-reveal>
            Cards glide between columns, timelines update themselves, and the Follow-ups tab keeps a polite list of who to
            chase today. It works just as well on your phone between interviews.
          </p>
          <div className="stats">
            <div data-reveal><b><CountUp to={5} /></b><span>pipeline stages</span></div>
            <div data-reveal><b><CountUp to={7} /></b><span>days before a nudge</span></div>
            <div data-reveal><b><CountUp to={14} /></b><span>days = ghosted</span></div>
          </div>
        </div>
        <div className="showcase__devices" data-reveal>
          <TiltCard className="browser" max={4}>
            <div className="browser__bar"><i /><i /><i /><span className="mono">hire-ish / board</span></div>
            <div className="browser__body">
              {['lemon', 'sky', 'lilac', 'mint'].map((c, i) => (
                <div className="browser__col" key={c}>
                  {Array.from({ length: 3 - (i % 2) }, (_, k) => (
                    <span key={k} className={`browser__card bg-${c}`} />
                  ))}
                </div>
              ))}
            </div>
          </TiltCard>
          <div className="phone float-slow">
            <div className="phone__notch" />
            <p className="mono small">FOLLOW-UPS · 4</p>
            {['Harbor Health', 'Saltwater', 'Pebble Health'].map((c, i) => (
              <span key={c} className={`phone__row bg-${['pink', 'lemon', 'sky'][i]}`}>{c}</span>
            ))}
          </div>
        </div>
      </section>

      <Marquee tone="lemon" items={['Wishlist', 'Applied', 'Interviewing', 'Offer', 'Not this time', 'Follow up', 'Celebrate']} />

      <section className="section cta">
        <div className="cta__card" data-reveal>
          <Mascot mood="party" size={110} />
          <h2 className="display">
            Ready to make it <em className="serif">-ish</em>?
          </h2>
          <p className="lede">Open a board full of sample applications and drag a few around. Nothing to sign up for.</p>
          <Link to="/app" onClick={openApp} className="btn btn--grape btn--lg magnetic">
            Open the demo board <span aria-hidden>→</span>
          </Link>
        </div>
      </section>

      <footer className="footer">
        <p>
          <b>Hire-ish</b> is an educational clone inspired by{' '}
          <a href="https://job-ish.com" target="_blank" rel="noreferrer">job-ish</a>{' '}
          (found on <a href="https://betalist.com/startups/job-ish" target="_blank" rel="noreferrer">BetaList</a>). Not affiliated. Original code, copy and artwork.
        </p>
        <p className="mono small">BUILT BY PAYASWINI N · 2026</p>
      </footer>
    </>
  );
}
