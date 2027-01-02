import { Scene } from './components/Scene';
import { useGameStore } from './store/gameStore';
import type { QualityLevel } from './config/quality';

const qualityOptions: QualityLevel[] = ['low', 'medium', 'high'];

function App() {
  const quality = useGameStore((state) => state.quality);
  const setQuality = useGameStore((state) => state.setQuality);
  const reducedMotion = useGameStore((state) => state.reducedMotion);
  const setReducedMotion = useGameStore((state) => state.setReducedMotion);
  const physicsReady = useGameStore((state) => state.physicsReady);

  return (
    <main className={`app-shell ${reducedMotion ? 'reduce-motion' : ''}`}>
      <div className="scene-layer" aria-hidden="true">
        <Scene quality={quality} />
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Neon Drive home">
          <span className="brand-mark">N</span>
          <span>NEON<span className="brand-accent"> DRIVE</span></span>
        </a>
        <div className="topbar-right">
          <span className="status-pill" role="status" aria-live="polite"><i className={physicsReady ? 'status-dot ready' : 'status-dot'} /> PHYSICS {physicsReady ? 'READY' : 'INITIALIZING'}</span>
          <span className="edition-label">CAREER EDITION / PHASE 00</span>
        </div>
      </header>

      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> THE CITY NEVER SLEEPS</p>
          <h1 id="hero-title">OWN THE<br /><span>NIGHT.</span></h1>
          <p className="hero-description">A new racing career is coming online. Tune the machine, learn every corner, and earn your place at the front.</p>
          <div className="hero-actions">
            <button className="primary-button" type="button" disabled aria-describedby="phase-note">
              <span className="button-icon">▶</span> RACE LOCKED <span className="button-arrow">↗</span>
            </button>
            <span className="phase-note" id="phase-note">CAREER SYSTEMS UNDER CONSTRUCTION</span>
          </div>
          <div className="hero-meta">
            <div><span className="meta-number">01</span><span className="meta-label">PLAYER</span></div>
            <div><span className="meta-number">02</span><span className="meta-label">AI RIVALS</span></div>
            <div><span className="meta-number">∞</span><span className="meta-label">CAREER AHEAD</span></div>
          </div>
        </div>

        <div className="right-rail" aria-label="Scene status">
          <span className="rail-vertical">PINK CITY / NIGHT CIRCUIT</span>
          <span className="rail-crosshair">+</span>
          <span className="rail-coordinate">JAIPUR<br />AFTER DARK</span>
        </div>
      </section>

      <footer className="bottom-panel">
        <div className="panel-left">
          <span className="panel-kicker">FOUNDATION BUILD</span>
          <strong>THE PINK CITY IS WAKING UP</strong>
          <span className="panel-subtitle">Night Shift palette port · Rapier world smoke test · Procedural showcase</span>
        </div>
        <div className="panel-controls">
          <label className="setting-label" htmlFor="quality-select">QUALITY</label>
          <select id="quality-select" value={quality} onChange={(event) => setQuality(event.target.value as QualityLevel)}>
            {qualityOptions.map((option) => <option value={option} key={option}>{option.toUpperCase()}</option>)}
          </select>
          <label className="motion-toggle"><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /> REDUCED MOTION</label>
        </div>
        <span className="build-stamp">ND / 0001</span>
      </footer>
    </main>
  );
}

export default App;
