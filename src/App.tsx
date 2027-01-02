import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import { Scene } from './components/Scene';
import { useGameStore } from './store/gameStore';
import type { QualityLevel } from './config/quality';
import { createEmptyTelemetry, type VehicleTelemetry } from './physics/vehicleDynamics';
import { createInitialLeaderboard, getPlayerPlace, type LeaderboardRow } from './ai/rivalRace';
import { InputController, type VirtualControl } from './systems/input';
import {
  createInitialRaceState,
  formatRaceTime,
  type RaceTimingState,
} from './track/raceTiming';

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
  const [raceState, setRaceState] = useState<RaceTimingState>(createInitialRaceState);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>(createInitialLeaderboard);
  const [raceSessionId, setRaceSessionId] = useState(0);
  const isDriving = screen === 'race';

  useEffect(() => {
    const controller = new InputController(window);
    setInputController(controller);
    return () => controller.dispose();
  }, []);

  const handleTelemetry = useCallback((next: VehicleTelemetry) => {
    setTelemetry(next);
  }, []);

  const handleRaceUpdate = useCallback((next: RaceTimingState) => {
    setRaceState(next);
  }, []);

  const handleLeaderboardUpdate = useCallback((next: LeaderboardRow[]) => {
    setLeaderboard(next);
  }, []);

  const startDrive = () => {
    setRaceState(createInitialRaceState());
    setLeaderboard(createInitialLeaderboard());
    setRaceSessionId((currentSession) => currentSession + 1);
    setScreen('race');
  };

  return (
    <main className={reducedMotion ? 'app-shell reduce-motion' : 'app-shell'}>
      <div className="scene-layer" aria-hidden="true">
        <Scene
          quality={quality}
          inputController={inputController}
          active={isDriving}
          reducedMotion={reducedMotion}
          onTelemetry={handleTelemetry}
          onRaceUpdate={handleRaceUpdate}
          onLeaderboardUpdate={handleLeaderboardUpdate}
          raceSessionId={raceSessionId}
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
            {physicsReady ? (isDriving ? 'CIRCUIT SYSTEM ONLINE' : 'PHYSICS READY') : 'INITIALIZING PHYSICS'}
          </span>
          <span className="edition-label">PINK CITY / PHASE 04</span>
        </div>
      </header>

      {!isDriving ? (
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> THE CITY NEVER SLEEPS</p>
            <h1 id="hero-title">OWN THE<br /><span>NIGHT.</span></h1>
            <p className="hero-description">Three AI rivals are on the grid. Hold your line, clear every checkpoint in sequence, and finish the three-lap Pink City night run.</p>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={startDrive} disabled={!physicsReady}>
                <span className="button-icon">▶</span> START RACE <span className="button-arrow">↗</span>
              </button>
              <span className="phase-note">{physicsReady ? '3 LAPS · 3 CHECKPOINTS · CLOSED CIRCUIT' : 'LOADING CIRCUIT PHYSICS'}</span>
            </div>
            <div className="hero-meta">
              <div><span className="meta-number">03</span><span className="meta-label">AI RIVALS</span></div>
              <div><span className="meta-number">03</span><span className="meta-label">LAPS TO FINISH</span></div>
              <div><span className="meta-number">04</span><span className="meta-label">GRID CARS</span></div>
            </div>
          </div>

          <div className="right-rail" aria-label="Scene status">
            <span className="rail-vertical">PINK CITY / NIGHT CIRCUIT</span>
            <span className="rail-crosshair">+</span>
            <span className="rail-coordinate">JAIPUR<br />AFTER DARK</span>
          </div>
        </section>
      ) : (
        <section className="race-hud" aria-label="Race and driving telemetry">
          <div className="speed-card" aria-live="off">
            <span className="hud-label">SPEED</span>
            <div className="speed-value">{String(telemetry.speedKmh).padStart(3, '0')}<small> KM/H</small></div>
            <div className="speed-divider" />
            <div className="gear-row"><span>GEAR</span><strong>{telemetry.gear}</strong><span>RPM</span><strong>{telemetry.rpm.toLocaleString('en-IN')}</strong></div>
            <div className="wheel-status">{telemetry.groundedWheels}/4 WHEELS IN CONTACT</div>
          </div>

          <div className="race-progress-card" aria-live="polite">
            <div className="race-progress-heading">
              <span className="hud-label">PINK CITY CIRCUIT</span>
              <strong>{raceState.status === 'finished' ? 'FINISHED' : raceState.status === 'racing' ? `LAP ${raceState.lap} / ${raceState.totalLaps}` : 'READY'}</strong>
            </div>
            <div className="race-clock">{formatRaceTime(raceState.elapsedMs)}</div>
            <div className="checkpoint-row" aria-label={`${raceState.checkpointsPassed} of 3 checkpoints passed`}>
              {[1, 2, 3].map((checkpoint) => (
                <span key={checkpoint} className={raceState.checkpointsPassed >= checkpoint ? 'checkpoint-chip passed' : 'checkpoint-chip'}>
                  CP {checkpoint}
                </span>
              ))}
            </div>
            <div className="race-time-meta">
              <span>LAST {formatRaceTime(raceState.lastLapMs)}</span>
              <span>BEST {formatRaceTime(raceState.bestLapMs)}</span>
            </div>
            <p className="race-message">{raceState.message}</p>
          </div>

          <div className="race-actions">
            <button type="button" onClick={() => inputController?.requestCameraChange()}>CAMERA · C</button>
            <button type="button" onClick={() => inputController?.requestReset()}>RESET · R</button>
            <button type="button" onClick={() => setScreen('home')}>EXIT RACE</button>
          </div>
        </section>
      )}

      {isDriving && (
        <aside className="leaderboard-card" aria-label="Live race leaderboard">
          <div className="leaderboard-heading">
            <span className="hud-label">RACE ORDER</span>
            <strong>{getPlayerPlace(leaderboard) ?? '--'} / 4</strong>
          </div>
          <ol className="leaderboard-list">
            {leaderboard.map((entry) => (
              <li
                key={entry.id}
                className={entry.id === 'player' ? 'leaderboard-row leaderboard-player' : 'leaderboard-row'}
                aria-current={entry.id === 'player' ? 'true' : undefined}
              >
                <span className="leaderboard-place">{String(entry.place).padStart(2, '0')}</span>
                <span className="leaderboard-driver" style={{ color: entry.color }}>{entry.name}</span>
                <span className="leaderboard-lap">
                  {entry.status === 'finished' ? 'FIN' : entry.status === 'racing' ? `L${entry.lap}` : 'GRID'}
                </span>
              </li>
            ))}
          </ol>
        </aside>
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
          <span className="panel-kicker">{isDriving ? 'PHASE 04 / AI GRID' : 'CLOSED-CIRCUIT RACING'}</span>
          <strong>{isDriving ? (raceState.status === 'finished' ? 'RACE COMPLETE' : 'CHECKPOINTS IN SEQUENCE' ) : 'THE PINK CITY IS WAKING UP'}</strong>
          <span className="panel-subtitle">{isDriving ? '3 physics-driven rivals · Ordered checkpoints · Independent lap timers · Live race order' : 'Pink City night circuit · PBR-style wet road · Three AI rivals'}</span>
        </div>
        <div className="panel-controls">
          <label className="setting-label" htmlFor="quality-select">QUALITY</label>
          <select id="quality-select" value={quality} onChange={(event) => setQuality(event.target.value as QualityLevel)}>
            {qualityOptions.map((option) => <option value={option} key={option}>{option.toUpperCase()}</option>)}
          </select>
          <label className="motion-toggle"><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /> REDUCED MOTION</label>
        </div>
        <span className="build-stamp">ND / 0200</span>
      </footer>
    </main>
  );
}

export default App;
