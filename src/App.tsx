import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Scene } from './components/Scene';
import { GarageScreen } from './components/GarageScreen';
import { useGameStore } from './store/gameStore';
import { useCareerStore } from './store/careerStore';
import type { QualityLevel } from './config/quality';
import { createEmptyTelemetry, type VehicleTelemetry } from './physics/vehicleDynamics';
import { createInitialLeaderboard, getPlayerPlace, type LeaderboardRow } from './ai/rivalRace';
import { InputController, type VirtualControl } from './systems/input';
import { ProceduralEngineAudio } from './systems/engineAudio';
import {
  CAREER_EVENTS,
  getCareerEvent,
  getUpgradeLevels,
  getVehiclePerformance,
  VEHICLE_CATALOG,
  type CareerEventId,
  type UpgradeType,
  type VehicleId,
} from './career/careerProgression';
import {
  createInitialRaceState,
  formatRaceTime,
  type RaceTimingState,
} from './track/raceTiming';

const qualityOptions: QualityLevel[] = ['low', 'medium', 'high'];

function createRaceKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `race-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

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

interface RaceActionsProps {
  inputController: InputController | null;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onExit: () => void;
}

const RaceActions = memo(function RaceActions({
  inputController,
  audioEnabled,
  onToggleAudio,
  onExit,
}: RaceActionsProps) {
  return (
    <div className="race-actions">
      <button type="button" onClick={() => inputController?.requestCameraChange()}>CAMERA · C</button>
      <button type="button" onClick={() => inputController?.requestReset()}>RESET · R</button>
      <button type="button" onClick={onToggleAudio}>{audioEnabled ? 'AUDIO · ON' : 'AUDIO · OFF'}</button>
      <button type="button" onClick={onExit}>EXIT RACE</button>
    </div>
  );
});

function App() {
  const quality = useGameStore((state) => state.quality);
  const setQuality = useGameStore((state) => state.setQuality);
  const screen = useGameStore((state) => state.screen);
  const setScreen = useGameStore((state) => state.setScreen);
  const reducedMotion = useGameStore((state) => state.reducedMotion);
  const setReducedMotion = useGameStore((state) => state.setReducedMotion);
  const physicsReady = useGameStore((state) => state.physicsReady);

  const careerSave = useCareerStore((state) => state.save);
  const selectVehicle = useCareerStore((state) => state.selectVehicle);
  const selectEvent = useCareerStore((state) => state.selectEvent);
  const buyVehicle = useCareerStore((state) => state.buyVehicle);
  const buyUpgrade = useCareerStore((state) => state.buyUpgrade);
  const completeRace = useCareerStore((state) => state.completeRace);

  const [inputController, setInputController] = useState<InputController | null>(null);
  const [telemetry, setTelemetry] = useState<VehicleTelemetry>(createEmptyTelemetry);
  const [raceState, setRaceState] = useState<RaceTimingState>(createInitialRaceState);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>(createInitialLeaderboard);
  const telemetrySnapshotRef = useRef(createEmptyTelemetry());
  const leaderboardSnapshotRef = useRef(createInitialLeaderboard());
  const [raceSessionId, setRaceSessionId] = useState(0);
  const [raceKey, setRaceKey] = useState('');
  const [raceResult, setRaceResult] = useState<{ place: number; credits: number; eventName: string } | null>(null);
  const [garageNotice, setGarageNotice] = useState('');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const settledRaceKeyRef = useRef<string | null>(null);
  const previousRaceStatusRef = useRef<RaceTimingState['status']>('ready');
  const engineAudio = useRef<ProceduralEngineAudio | null>(null);

  const isDriving = screen === 'race';
  const isGarage = screen === 'garage';
  const selectedVehicleId = careerSave.selectedVehicleId;
  const selectedVehicle = VEHICLE_CATALOG.find((vehicle) => vehicle.id === selectedVehicleId) ?? VEHICLE_CATALOG[0]!;
  const selectedEvent = getCareerEvent(careerSave.selectedEventId);
  const upgradeLevels = getUpgradeLevels(careerSave, selectedVehicleId);
  const vehiclePerformance = useMemo(
    () => getVehiclePerformance(selectedVehicleId, upgradeLevels),
    [selectedVehicleId, upgradeLevels.engine, upgradeLevels.tyres, upgradeLevels.handling],
  );

  useEffect(() => {
    const controller = new InputController(window);
    engineAudio.current = new ProceduralEngineAudio();
    setInputController(controller);
    return () => {
      controller.dispose();
      engineAudio.current?.dispose();
      engineAudio.current = null;
    };
  }, []);

  const handleTelemetry = useCallback((next: VehicleTelemetry) => {
    const previous = telemetrySnapshotRef.current;
    if (
      previous.speedKmh !== next.speedKmh ||
      previous.gear !== next.gear ||
      previous.rpm !== next.rpm ||
      previous.groundedWheels !== next.groundedWheels
    ) {
      telemetrySnapshotRef.current = next;
      setTelemetry(next);
    }
    if (isDriving && audioEnabled) engineAudio.current?.update(next.rpm, next.speedKmh);
  }, [audioEnabled, isDriving]);

  const handleRaceUpdate = useCallback((next: RaceTimingState) => {
    const previous = previousRaceStatusRef.current;
    if (next.status === 'ready' && previous !== 'ready') {
      const nextRaceKey = createRaceKey();
      setRaceKey(nextRaceKey);
      settledRaceKeyRef.current = null;
      setRaceResult(null);
      const initialLeaderboard = createInitialLeaderboard();
      leaderboardSnapshotRef.current = initialLeaderboard;
      setLeaderboard(initialLeaderboard);
    }
    previousRaceStatusRef.current = next.status;
    setRaceState(next);
  }, []);

  const handleLeaderboardUpdate = useCallback((next: LeaderboardRow[]) => {
    const previous = leaderboardSnapshotRef.current;
    const visibleOrderChanged =
      next.length !== previous.length ||
      next.some((row, index) => {
        const previousRow = previous[index];
        return !previousRow ||
          previousRow.id !== row.id ||
          previousRow.place !== row.place ||
          previousRow.lap !== row.lap ||
          previousRow.status !== row.status;
      });
    if (!visibleOrderChanged) return;
    leaderboardSnapshotRef.current = next;
    setLeaderboard(next);
  }, []);

  const handleResetRaceSession = useCallback(() => {
    const nextRaceKey = createRaceKey();
    setRaceKey(nextRaceKey);
    settledRaceKeyRef.current = null;
    setRaceResult(null);
    previousRaceStatusRef.current = 'ready';
    setRaceState(createInitialRaceState());
    const initialLeaderboard = createInitialLeaderboard();
    leaderboardSnapshotRef.current = initialLeaderboard;
    setLeaderboard(initialLeaderboard);
    setRaceSessionId((currentSession) => currentSession + 1);
  }, []);

  const startDrive = () => {
    const nextRaceKey = createRaceKey();
    settledRaceKeyRef.current = null;
    setRaceKey(nextRaceKey);
    setRaceResult(null);
    setRaceState(createInitialRaceState());
    previousRaceStatusRef.current = 'ready';
    const initialLeaderboard = createInitialLeaderboard();
    leaderboardSnapshotRef.current = initialLeaderboard;
    setLeaderboard(initialLeaderboard);
    setRaceSessionId((currentSession) => currentSession + 1);
    setScreen('race');
    if (audioEnabled) engineAudio.current?.start();
  };

  const toggleAudio = useCallback(() => {
    setAudioEnabled((enabled) => {
      const next = !enabled;
      engineAudio.current?.setEnabled(next);
      return next;
    });
  }, []);

  const leaveRace = useCallback(() => {
    engineAudio.current?.stop();
    setScreen('home');
  }, [setScreen]);

  const openGarage = () => {
    engineAudio.current?.stop();
    setGarageNotice('');
    setScreen('garage');
  };

  const handleBuyVehicle = (vehicleId: VehicleId) => {
    const result = buyVehicle(vehicleId);
    setGarageNotice(result.ok ? 'VEHICLE UNLOCKED AND SELECTED.' : result.reason.replaceAll('-', ' ').toUpperCase());
    return result;
  };

  const handleBuyUpgrade = (vehicleId: VehicleId, type: UpgradeType) => {
    const result = buyUpgrade(vehicleId, type);
    setGarageNotice(result.ok ? 'UPGRADE INSTALLED.' : result.reason.replaceAll('-', ' ').toUpperCase());
    return result;
  };

  const handleSelectVehicle = (vehicleId: VehicleId) => {
    selectVehicle(vehicleId);
    setGarageNotice(`${VEHICLE_CATALOG.find((vehicle) => vehicle.id === vehicleId)?.name ?? 'VEHICLE'} SELECTED.`);
  };

  const handleSelectEvent = (eventId: CareerEventId) => {
    selectEvent(eventId);
    setGarageNotice(`${CAREER_EVENTS.find((event) => event.id === eventId)?.name ?? 'EVENT'} SELECTED.`);
  };

  useEffect(() => {
    if (raceState.status !== 'finished' || !raceKey || settledRaceKeyRef.current === raceKey) return;
    const playerRow = leaderboard.find((entry) => entry.id === 'player');
    if (!playerRow || playerRow.status !== 'finished') return;

    const place = getPlayerPlace(leaderboard) ?? 4;
    const credits = completeRace(raceKey, careerSave.selectedEventId, place);
    settledRaceKeyRef.current = raceKey;
    setRaceResult({ place, credits, eventName: selectedEvent.name });
    engineAudio.current?.stop();
  }, [careerSave.selectedEventId, completeRace, leaderboard, raceKey, raceState.status, selectedEvent.name]);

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
          onResetRaceSession={handleResetRaceSession}
          raceSessionId={raceSessionId}
          vehicleId={selectedVehicleId}
          carColor={selectedVehicle.color}
          performance={vehiclePerformance}
          rivalPaceMultiplier={selectedEvent.rivalPaceMultiplier}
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
          <span className="edition-label">PINK CITY / CAREER MODE</span>
        </div>
      </header>

      {isGarage ? (
        <GarageScreen
          save={careerSave}
          notice={garageNotice}
          onBack={() => setScreen('home')}
          onStartRace={startDrive}
          canStartRace={physicsReady}
          onSelectVehicle={handleSelectVehicle}
          onBuyVehicle={handleBuyVehicle}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectEvent={handleSelectEvent}
        />
      ) : !isDriving ? (
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> PINK CITY / CAREER SERIES</p>
            <h1 id="hero-title">OWN THE<br /><span>NIGHT.</span></h1>
            <p className="hero-description">Choose a build, tune its handling, and climb from the Rookie Night Run to the Pink City Grand Prix. Three AI rivals are waiting on the grid.</p>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={openGarage}>
                <span className="button-icon">▣</span> ENTER GARAGE <span className="button-arrow">↗</span>
              </button>
              <button className="secondary-button" type="button" onClick={startDrive} disabled={!physicsReady}>
                QUICK RACE
              </button>
              <span className="phase-note">{physicsReady ? `${selectedEvent.name} · 3 LAPS · 3 CHECKPOINTS` : 'LOADING CIRCUIT PHYSICS'}</span>
            </div>
            <div className="hero-meta">
              <div><span className="meta-number">{careerSave.credits.toLocaleString('en-IN')}</span><span className="meta-label">CREDITS</span></div>
              <div><span className="meta-number">{careerSave.wins}</span><span className="meta-label">CAREER WINS</span></div>
              <div><span className="meta-number">{careerSave.ownedVehicleIds.length}</span><span className="meta-label">OWNED BUILDS</span></div>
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

          <div className="race-progress-card">
            <div className="race-progress-heading">
              <span className="hud-label">{selectedEvent.name}</span>
              <strong>{raceState.status === 'finished' ? 'FINISHED' : raceState.status === 'racing' ? `LAP ${raceState.lap} / ${raceState.totalLaps}` : 'READY'}</strong>
            </div>
            <div className="race-clock" role="timer" aria-label="Elapsed race time" aria-live="off">{formatRaceTime(raceState.elapsedMs)}</div>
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
            <p className="race-message" role="status" aria-live="polite" aria-atomic="true">{raceState.message}</p>
          </div>

          <RaceActions
            inputController={inputController}
            audioEnabled={audioEnabled}
            onToggleAudio={toggleAudio}
            onExit={leaveRace}
          />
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
                <span className="leaderboard-lap">{entry.status === 'finished' ? 'FIN' : entry.status === 'racing' ? `L${entry.lap}` : 'GRID'}</span>
              </li>
            ))}
          </ol>
        </aside>
      )}

      {isDriving && raceResult && (
        <section className="race-result-panel" aria-labelledby="race-result-title" role="dialog" aria-modal="false">
          <span className="hud-label">EVENT COMPLETE · {raceResult.eventName}</span>
          <h2 id="race-result-title">{raceResult.place === 1 ? 'NIGHT DOMINATED.' : `FINISHED P${raceResult.place}.`}</h2>
          <p>CAREER REWARD <strong>+{raceResult.credits.toLocaleString('en-IN')} CR</strong></p>
          <div className="result-actions">
            <button type="button" className="secondary-button" onClick={openGarage}>GARAGE</button>
            <button type="button" className="primary-button" onClick={startDrive}>RACE AGAIN</button>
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
          <span className="panel-kicker">{isDriving ? 'CAREER / RACE EVENT' : isGarage ? 'GARAGE / TUNING' : 'CLOSED-CIRCUIT CAREER RACING'}</span>
          <strong>{isDriving ? (raceState.status === 'finished' ? 'RACE COMPLETE' : 'CHECKPOINTS IN SEQUENCE') : isGarage ? 'BUILD YOUR NEXT ADVANTAGE' : 'THE PINK CITY IS WAKING UP'}</strong>
          <span className="panel-subtitle">{isDriving ? '3 physics-driven rivals · Event pace · Ordered checkpoints · Career reward' : isGarage ? 'Vehicle selection · Performance upgrades · Event unlocks · Local career save' : 'Three AI rivals · Vehicle setups · Three career events'}</span>
        </div>
        <div className="panel-controls">
          <label className="setting-label" htmlFor="quality-select">QUALITY</label>
          <select id="quality-select" value={quality} onChange={(event) => setQuality(event.target.value as QualityLevel)}>
            {qualityOptions.map((option) => <option value={option} key={option}>{option.toUpperCase()}</option>)}
          </select>
          <label className="motion-toggle"><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /> REDUCED MOTION</label>
        </div>
        <span className="build-stamp">ND / 0500</span>
      </footer>
    </main>
  );
}

export default App;
