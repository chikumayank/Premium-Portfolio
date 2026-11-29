import { useCallback, useEffect, useRef, useState } from 'react';
import { event, photos } from './event.config.js';

const base = import.meta.env.BASE_URL;
const src = (name) => `${base}photos/${name}.jpg`;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function waLink(number, message) {
  const digits = String(number || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/* ───────── Envelope ───────── */
function Envelope({ onOpen, onSkip, opening }) {
  return (
    <section className={`env-screen${opening ? ' is-opening' : ''}`} aria-label="Invitation envelope">
      <div className="envelope">
        <div className="env-back" />
        <div className="env-card" aria-hidden="true">
          <div className="scallop scallop-sm">
            <img src={src('portrait')} alt="" style={{ objectPosition: photos.portrait.position }} />
          </div>
        </div>
        <div className="env-pocket">
          <p className="env-from">A little invitation<br />from <span>{event.child}</span></p>
        </div>
        <div className="env-flap"><div className="env-flap-inner" /></div>
        <div className="stamp" aria-hidden="true">
          <div className="stamp-face"><span>1</span></div>
          <svg className="postmark" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" />
            <circle cx="60" cy="60" r="40" />
            <text x="60" y="66" textAnchor="middle">25 NOV</text>
            <path d="M-6 98 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" />
            <path d="M-6 108 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" />
          </svg>
        </div>
        <button className="seal" type="button" onClick={onOpen} disabled={opening} aria-label="Tap to open the invitation">
          <span className="seal-disc"><span className="seal-mono">V</span></span>
          <span className="seal-hint">Tap to open</span>
        </button>
      </div>
      <button type="button" className="skip" onClick={onSkip}>View party details</button>
    </section>
  );
}

/* ───────── Ribbon + reveal ───────── */
function PartyReveal({ revealed, setRevealed, showSignOff }) {
  const [progress, setProgress] = useState(revealed ? 1 : 0);
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef(null);
  const drag = useRef(null);
  const DIST = 200;

  useEffect(() => { if (revealed) setProgress(1); }, [revealed]);

  const finish = useCallback((open) => {
    setDragging(false);
    if (open) { setProgress(1); setRevealed(true); } else setProgress(0);
  }, [setRevealed]);

  const onPointerDown = (e) => {
    if (revealed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, moved: 0 };
    setDragging(true);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    drag.current.moved = Math.max(drag.current.moved, Math.abs(e.clientY - drag.current.y));
    setProgress(Math.min(1, dy / DIST));
  };
  const onPointerUp = (e) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    const wasTap = drag.current.moved < 8;
    drag.current = null;
    finish(wasTap || dy / DIST > 0.35);
  };

  const mapsOk = Boolean(event.mapsUrl && event.mapsUrl.trim());
  const rsvp = waLink(event.rsvpWhatsAppNumber, event.rsvpMessage);
  const h = panelRef.current ? panelRef.current.scrollHeight : 900;

  return (
    <>
      {!revealed && (
        <div className="ribbon-wrap" style={{ transform: `translateY(${progress * DIST * 0.5}px)` }}>
          <button
            type="button"
            className="ribbon"
            aria-label="Pull for the party details"
            aria-expanded={revealed}
            aria-controls="party-panel"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => finish(false)}
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); finish(true); } }}
          >
            <span className="ribbon-tail" aria-hidden="true" />
          </button>
          <p className="ribbon-label">Pull for the party details</p>
        </div>
      )}
      <div
        className={`panel-clip${dragging ? ' is-dragging' : ''}`}
        style={{ height: revealed ? 'auto' : `${progress * h}px` }}
      >
        <article
          id="party-panel"
          ref={panelRef}
          className="panel paper"
          aria-hidden={!revealed && progress === 0}
          style={{ transform: revealed ? 'none' : `translateY(${(progress - 1) * 100}%)` }}
        >
          <div className="panel-top">
            <span className="big-one" aria-hidden="true">1</span>
            {photos.earlier && (
              <span className="oval"><img src={src('earlier')} alt={photos.earlier.alt} style={{ objectPosition: photos.earlier.position }} /></span>
            )}
          </div>
          <h2 className="panel-title">{event.child}’s First Birthday</h2>
          <dl className="facts">
            <div><dt>Date</dt><dd>{event.dateLabel}</dd></div>
            <div><dt>Time</dt><dd>{event.timeLabel}</dd></div>
            <div className="venue">
              <dt>Venue</dt>
              <dd>
                <span className="venue-name">{event.venue}</span>
                <span className="venue-addr">{event.address}</span>
              </dd>
            </div>
          </dl>
          {showSignOff && <p className="signoff">With love, {event.hosts}</p>}
          {(mapsOk || rsvp) && (
            <div className="actions">
              {mapsOk && <a className="btn" href={event.mapsUrl.trim()} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
              {rsvp && <a className="btn btn-red" href={rsvp} target="_blank" rel="noopener noreferrer">RSVP on WhatsApp</a>}
            </div>
          )}
        </article>
      </div>
    </>
  );
}

/* ───────── Album ───────── */
function Album() {
  const items = photos.album.map((p, i) => ({ ...p, file: `album-${i + 1}` }));
  if (photos.family) items.push({ ...photos.family, file: 'family', family: true });
  if (items.length < 2) return null;
  return (
    <section className="album" aria-label="Family photos">
      <div className="album-track" tabIndex={0} aria-label="Swipe through the photos">
        {items.map((p) => (
          <figure key={p.file} className={`print paper${p.family ? ' print-family' : ''}`}>
            <img src={src(p.file)} alt={p.alt} loading="lazy" style={{ objectPosition: p.position }} />
            {p.family && <figcaption>With love, {event.hosts}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ───────── App ───────── */
export default function App() {
  const reduced = prefersReducedMotion();
  const [stage, setStage] = useState('closed'); // closed | opening | open
  const [revealed, setRevealed] = useState(false);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef(null);
  const detailsRef = useRef(null);
  const hasMusic = Boolean(event.musicFile);

  const startMusic = () => {
    if (!hasMusic || !audioRef.current) return;
    audioRef.current.volume = 0.35;
    audioRef.current.play().catch(() => {});
  };

  const open = () => {
    startMusic();
    if (reduced) { setStage('open'); return; }
    setStage('opening');
    setTimeout(() => setStage('open'), 1550);
  };
  const skip = () => {
    setStage('open');
    setRevealed(true);
    setTimeout(() => detailsRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 60);
  };

  useEffect(() => { if (audioRef.current) audioRef.current.muted = muted; }, [muted]);

  return (
    <main className={`stationery${reduced ? ' reduced' : ''}`}>
      {stage !== 'open' ? (
        <Envelope onOpen={open} onSkip={skip} opening={stage === 'opening'} />
      ) : (
        <div className="letter-flow">
          <section className="letter paper" aria-labelledby="name">
            <div className="scallop">
              <img src={src('portrait')} alt={photos.portrait.alt} style={{ objectPosition: photos.portrait.position }} />
            </div>
            <p className="kicker">Look who’s turning one!</p>
            <h1 id="name" className="name">{event.child}</h1>
            <p className="note">Mumma and Papa are having a party for me.<br />Come join us for my first birthday!</p>
          </section>
          <div ref={detailsRef}>
            <PartyReveal revealed={revealed} setRevealed={setRevealed} showSignOff={!photos.family} />
          </div>
          {revealed && <Album />}
        </div>
      )}
      {hasMusic && (
        <>
          <audio ref={audioRef} src={`${base}${event.musicFile}`} loop preload="none" />
          <button type="button" className="mute" onClick={() => setMuted((m) => !m)} aria-pressed={muted}>
            {muted ? 'Sound off' : 'Sound on'}
          </button>
        </>
      )}
    </main>
  );
}
