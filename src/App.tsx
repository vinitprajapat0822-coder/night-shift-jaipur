import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import { Scene } from './components/Scene';
import { useGameStore } from './store/gameStore';
import type { QualityLevel } from './config/quality';
import { createEmptyTelemetry, type VehicleTelemetry } from './physics/vehicleDynamics';
import { InputController, type VirtualControl } from './systems/input';

const qualityOptions: QualityLevel[] = ['low', 'medium', 'high'];

interface HoldControlProps {
  label: string;
  control: VirtualControl;
  inputController: InputController | null;
  className: string;
}

function HoldControl({ label, control, inputController, className }: HoldControlProps) {
  const setActive = (event: PointerEvent<HTMLButtonElement>, active: boolean) => {
    event.preventDefault();
    inputController?.setVirtualControl(control, active);
  };

  return (
    <button
      className={className}
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setActive(event, true);
      }}
      onPointerUp={(event) => setActive(event, false)}
      onPointerCancel={(event) => setActive(event, false)}
      onLostPointerCapture={() => inputController?.setVirtualControl(control, false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {label}
    </button>
  );
}

function App() {
  const quality = useGameStore((state) => state.quality);
  const setQuality = useGameStore((state) => state.setQuality);
  const screen = useGameStore((state) => state.screen);
  const setScreen = useGameStore((state) => state.setScreen);
  const reducedMotion = useGameStore((state) => state.reducedMotion);
  const setReducedMotion = useGameStore((state) => state.setReducedMotion);
  const physicsReady = useGameStore((state) => state.physicsReady);
  const [inputController, setInputController] = useState<InputController | null>(null);
  const [telemetry, setTelemetry] = useState<VehicleTelemetry>(createEmptyTelemetry);
  const isDriving = screen === 'race';

  useEffect(() => {
    const controller = new InputController(window);
    setInputController(controller);
    return () => controller.dispose();
  }, []);

  const handleTelemetry = useCallback((next: VehicleTelemetry) => {
    setTelemetry(next);
  }, []);

  return (
    <main className={reducedMotion ? 'app-shell reduce-motion' : 'app-shell'}>
      <div className="scene-layer" aria-hidden="true">
        <Scene
          quality={quality}
          inputController={inputController}
          active={isDriving}
          reducedMotion={reducedMotion}
          onTelemetry={handleTelemetry}
        />
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Neon Drive home">
          <span className="brand-mark">N</span>
          <span>NEON<span className="brand-accent"> DRIVE</span></span>
        </a>
        <div className="topbar-right">
          <span className="status-pill" role="status" aria-live="polite">
            <i className={physicsReady ? 'status-dot ready' : 'status-dot'} />
            {physicsReady ? (isDriving ? 'DRIVE SYSTEM ONLINE' : 'PHYSICS READY') : 'INITIALIZING PHYSICS'}
          </span>
          <span className="edition-label">PINK CITY / PHASE 01</span>
        </div>
      </header>

      {!isDriving ? (
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> THE CITY NEVER SLEEPS</p>
            <h1 id="hero-title">OWN THE<br /><span>NIGHT.</span></h1>
            <p className="hero-description">The driving foundation is online. Take control of the player car, test the suspension, and learn the Pink City circuit.</p>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={() => setScreen('race')} disabled={!physicsReady}>
                <span className="button-icon">▶</span> START DRIVE <span className="button-arrow">↗</span>
              </button>
              <span className="phase-note">{physicsReady ? 'WASD / ARROWS / TOUCH CONTROLS' : 'LOADING VEHICLE PHYSICS'}</span>
            </div>
            <div className="hero-meta">
              <div><span className="meta-number">01</span><span className="meta-label">PLAYER CAR</span></div>
              <div><span className="meta-number">04</span><span className="meta-label">RAYCAST WHEELS</span></div>
              <div><span className="meta-number">01</span><span className="meta-label">FOLLOW CAMERA</span></div>
            </div>
          </div>

          <div className="right-rail" aria-label="Scene status">
            <span className="rail-vertical">PINK CITY / NIGHT CIRCUIT</span>
            <span className="rail-crosshair">+</span>
            <span className="rail-coordinate">JAIPUR<br />AFTER DARK</span>
          </div>
        </section>
      ) : (
        <section className="race-hud" aria-label="Driving telemetry">
          <div className="speed-card" aria-live="off">
            <span className="hud-label">SPEED</span>
            <div className="speed-value">{String(telemetry.speedKmh).padStart(3, '0')}<small> KM/H</small></div>
            <div className="speed-divider" />
            <div className="gear-row"><span>GEAR</span><strong>{telemetry.gear}</strong><span>RPM</span><strong>{telemetry.rpm.toLocaleString('en-IN')}</strong></div>
            <div className="wheel-status">{telemetry.groundedWheels}/4 WHEELS IN CONTACT</div>
          </div>
          <div className="race-actions">
            <button type="button" onClick={() => inputController?.requestCameraChange()}>CAMERA · C</button>
            <button type="button" onClick={() => inputController?.requestReset()}>RESET · R</button>
            <button type="button" onClick={() => setScreen('home')}>EXIT DRIVE</button>
          </div>
        </section>
      )}

      {isDriving && (
        <>
          <div className="keyboard-hint" aria-label="Keyboard controls">
            W / ↑ ACCELERATE <span>·</span> S / ↓ BRAKE & REVERSE <span>·</span> A D / ← → STEER <span>·</span> SPACE HANDBRAKE
          </div>
          <div className="touch-controls" aria-label="Touch driving controls">
            <div className="touch-steering">
              <HoldControl label="Steer left" control="left" inputController={inputController} className="touch-control steer-control" />
              <HoldControl label="Steer right" control="right" inputController={inputController} className="touch-control steer-control" />
            </div>
            <div className="touch-pedals">
              <HoldControl label="Brake and reverse" control="brake" inputController={inputController} className="touch-control brake-control" />
              <HoldControl label="Accelerate" control="throttle" inputController={inputController} className="touch-control throttle-control" />
            </div>
          </div>
        </>
      )}

      <footer className="bottom-panel">
        <div className="panel-left">
          <span className="panel-kicker">{isDriving ? 'PHASE 01 / LIVE DRIVE' : 'DRIVING FOUNDATION'}</span>
          <strong>{isDriving ? 'PLAYER VEHICLE ONLINE' : 'THE PINK CITY IS WAKING UP'}</strong>
          <span className="panel-subtitle">{isDriving ? 'R rear-wheel drive · Four raycast suspension wheels · Smooth chase camera' : 'Night Shift palette port · Wet-road PBR response · Procedural city blocks'}</span>
        </div>
        <div className="panel-controls">
          <label className="setting-label" htmlFor="quality-select">QUALITY</label>
          <select id="quality-select" value={quality} onChange={(event) => setQuality(event.target.value as QualityLevel)}>
            {qualityOptions.map((option) => <option value={option} key={option}>{option.toUpperCase()}</option>)}
          </select>
          <label className="motion-toggle"><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /> REDUCED MOTION</label>
        </div>
        <span className="build-stamp">ND / 0100</span>
      </footer>
    </main>
  );
}

export default App;
