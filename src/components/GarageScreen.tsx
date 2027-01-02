import type { CSSProperties } from 'react';
import {
  CAREER_EVENTS,
  getUpgradeCost,
  getUpgradeLevels,
  isCareerEventUnlocked,
  MAX_UPGRADE_LEVEL,
  UPGRADE_CATALOG,
  VEHICLE_CATALOG,
  type CareerActionResult,
  type CareerEventId,
  type CareerSave,
  type UpgradeType,
  type VehicleId,
} from '../career/careerProgression';

interface GarageScreenProps {
  save: CareerSave;
  notice: string;
  onBack: () => void;
  onStartRace: () => void;
  onSelectVehicle: (id: VehicleId) => void;
  onBuyVehicle: (id: VehicleId) => CareerActionResult;
  onBuyUpgrade: (vehicleId: VehicleId, type: UpgradeType) => CareerActionResult;
  onSelectEvent: (id: CareerEventId) => void;
  canStartRace: boolean;
}

export function GarageScreen({
  save,
  notice,
  onBack,
  onStartRace,
  onSelectVehicle,
  onBuyVehicle,
  onBuyUpgrade,
  onSelectEvent,
  canStartRace,
}: GarageScreenProps) {
  const selected = VEHICLE_CATALOG.find((vehicle) => vehicle.id === save.selectedVehicleId) ?? VEHICLE_CATALOG[0]!;
  const levels = getUpgradeLevels(save, selected.id);

  return (
    <section className="garage-screen" aria-labelledby="garage-title">
      <div className="garage-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> CAREER WORKSHOP</p>
          <h2 id="garage-title">YOUR <span>GARAGE.</span></h2>
          <p className="garage-intro">Build a setup, tune the handling, and earn access to tougher night events.</p>
        </div>
        <div className="career-stat-strip" aria-label="Career statistics">
          <div><strong>{save.credits.toLocaleString('en-IN')}</strong><span>CREDITS</span></div>
          <div><strong>{save.wins}</strong><span>WINS</span></div>
          <div><strong>{save.podiums}</strong><span>PODIUMS</span></div>
          <div><strong>{save.completedRaces}</strong><span>RACES</span></div>
        </div>
      </div>

      <div className="garage-grid">
        <section className="garage-panel" aria-labelledby="vehicle-catalog-title">
          <div className="garage-panel-heading">
            <span className="hud-label">VEHICLE CATALOG</span>
            <strong id="vehicle-catalog-title">{save.ownedVehicleIds.length} / {VEHICLE_CATALOG.length} BUILDS</strong>
          </div>
          <div className="vehicle-catalog">
            {VEHICLE_CATALOG.map((vehicle) => {
              const owned = save.ownedVehicleIds.includes(vehicle.id);
              const active = selected.id === vehicle.id;
              return (
                <article key={vehicle.id} className={active ? 'vehicle-tile vehicle-active' : 'vehicle-tile'}>
                  <div className="vehicle-swatch" style={{ background: vehicle.color }} aria-hidden="true">
                    <span>ND</span>
                  </div>
                  <div className="vehicle-tile-copy">
                    <strong>{vehicle.name}</strong>
                    <span>{vehicle.className}</span>
                    <p>{vehicle.description}</p>
                  </div>
                  <div className="vehicle-tile-action">
                    {owned ? (
                      <button type="button" className="garage-action" onClick={() => onSelectVehicle(vehicle.id)} aria-pressed={active}>
                        {active ? 'SELECTED' : 'SELECT'}
                      </button>
                    ) : (
                      <button type="button" className="garage-action" onClick={() => {
                        const result = onBuyVehicle(vehicle.id);
                        if (!result.ok) return;
                      }}>
                        UNLOCK · {vehicle.unlockCost.toLocaleString('en-IN')} CR
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="garage-panel tuning-panel" aria-labelledby="tuning-title">
          <div className="garage-panel-heading">
            <span className="hud-label">ACTIVE BUILD</span>
            <strong id="tuning-title">{selected.name} / {selected.className}</strong>
          </div>
          <div className="selected-build" style={{ '--vehicle-accent': selected.color } as CSSProperties}>
            <div className="selected-build-mark" aria-hidden="true">ND / {selected.id.toUpperCase()}</div>
            <div className="selected-build-specs">
              <span>ENGINE <strong>{Math.round(selected.performance.engineScale * (1 + levels.engine * 0.085) * 100)}%</strong></span>
              <span>TOP SPEED <strong>{Math.round(selected.performance.maximumSpeedScale * (1 + levels.engine * 0.025) * 100)}%</strong></span>
              <span>GRIP <strong>{Math.round(selected.performance.gripScale * (1 + levels.tyres * 0.1) * 100)}%</strong></span>
              <span>STEERING <strong>{Math.round(selected.performance.steeringScale * (1 + levels.handling * 0.075) * 100)}%</strong></span>
            </div>
          </div>
          <div className="upgrade-list">
            {UPGRADE_CATALOG.map((upgrade) => {
              const level = levels[upgrade.id];
              const maxed = level >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(upgrade.id, level);
              return (
                <article className="upgrade-row" key={upgrade.id}>
                  <div className="upgrade-copy">
                    <strong>{upgrade.name}</strong>
                    <span>{upgrade.description}</span>
                    <div className="upgrade-level" aria-label={`Level ${level} of ${MAX_UPGRADE_LEVEL}`}>
                      {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, index) => (
                        <i key={index} className={level > index ? 'level-segment level-filled' : 'level-segment'} />
                      ))}
                    </div>
                  </div>
                  <button
                    className="garage-action"
                    type="button"
                    disabled={maxed || save.credits < cost}
                    onClick={() => onBuyUpgrade(selected.id, upgrade.id)}
                  >
                    {maxed ? 'MAX' : `UPGRADE · ${cost} CR`}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <section className="garage-panel event-panel" aria-labelledby="event-title">
        <div className="garage-panel-heading">
          <span className="hud-label">CAREER SERIES</span>
          <strong id="event-title">EVENT ACCESS</strong>
        </div>
        <div className="event-grid">
          {CAREER_EVENTS.map((event) => {
            const unlocked = isCareerEventUnlocked(event.id, save);
            const active = save.selectedEventId === event.id;
            return (
              <button
                type="button"
                key={event.id}
                className={active ? 'event-tile event-active' : 'event-tile'}
                disabled={!unlocked}
                aria-pressed={active}
                onClick={() => onSelectEvent(event.id)}
              >
                <span className="event-index">0{CAREER_EVENTS.indexOf(event) + 1}</span>
                <strong>{event.name}</strong>
                <span>{unlocked ? event.subtitle : `LOCKED · ${event.requiredWins} CAREER WINS REQUIRED`}</span>
                <small>COMPLETION REWARD · {event.completionReward} CR</small>
              </button>
            );
          })}
        </div>
      </section>

      <div className="garage-footer">
        <div className="garage-notice" role="status" aria-live="polite">{notice || 'Career progress is saved on this device.'}</div>
        <div className="garage-footer-actions">
          <button type="button" className="secondary-button" onClick={onBack}>BACK</button>
          <button type="button" className="primary-button" onClick={onStartRace} disabled={!canStartRace}>START SELECTED EVENT <span className="button-arrow">↗</span></button>
        </div>
      </div>
    </section>
  );
}
