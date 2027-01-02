import type { VehicleDynamicsModifiers } from '../physics/vehicleDynamics';

export type VehicleId = 'neon-s1' | 'volt-gt' | 'apex-rs';
export type CareerEventId = 'rookie-night-run' | 'midnight-sprint' | 'pink-city-grand-prix';
export type UpgradeType = 'engine' | 'tyres' | 'handling';

export interface VehicleDefinition {
  id: VehicleId;
  name: string;
  className: string;
  description: string;
  color: string;
  unlockCost: number;
  performance: VehicleDynamicsModifiers;
}

export interface CareerEventDefinition {
  id: CareerEventId;
  name: string;
  subtitle: string;
  requiredWins: number;
  rivalPaceMultiplier: number;
  completionReward: number;
}

export interface VehicleUpgradeLevels {
  engine: number;
  tyres: number;
  handling: number;
}

export interface CareerSave {
  credits: number;
  ownedVehicleIds: VehicleId[];
  selectedVehicleId: VehicleId;
  selectedEventId: CareerEventId;
  upgrades: Partial<Record<VehicleId, VehicleUpgradeLevels>>;
  completedRaces: number;
  wins: number;
  podiums: number;
  bestPlace: number | null;
  eventWins: Partial<Record<CareerEventId, number>>;
  settledRaceIds: string[];
}

export interface RaceSettlement {
  save: CareerSave;
  creditsAwarded: number;
  alreadySettled: boolean;
  blockedByLock: boolean;
}

export type CareerActionResult =
  | { ok: true; save: CareerSave; creditsSpent: number }
  | { ok: false; save: CareerSave; reason: 'already-owned' | 'locked' | 'insufficient-credits' | 'max-level' | 'invalid-item' };

export const MAX_UPGRADE_LEVEL = 3;

export const VEHICLE_CATALOG: readonly VehicleDefinition[] = [
  {
    id: 'neon-s1',
    name: 'NEON S1',
    className: 'STARTER / BALANCED',
    description: 'Balanced rear-wheel-drive setup for learning the Pink City circuit.',
    color: '#13b9db',
    unlockCost: 0,
    performance: { engineScale: 1, maximumSpeedScale: 1, gripScale: 1, steeringScale: 1, massScale: 1 },
  },
  {
    id: 'volt-gt',
    name: 'VOLT GT',
    className: 'SPORT / GRIP',
    description: 'More composed cornering with a slightly heavier chassis.',
    color: '#a98cff',
    unlockCost: 850,
    performance: { engineScale: 1.04, maximumSpeedScale: 1.02, gripScale: 1.1, steeringScale: 1.08, massScale: 1.04 },
  },
  {
    id: 'apex-rs',
    name: 'APEX RS',
    className: 'PERFORMANCE / POWER',
    description: 'Higher acceleration and top speed, with a more demanding steering setup.',
    color: '#ff875f',
    unlockCost: 1750,
    performance: { engineScale: 1.16, maximumSpeedScale: 1.1, gripScale: 1.02, steeringScale: 0.94, massScale: 0.98 },
  },
] as const;

export const CAREER_EVENTS: readonly CareerEventDefinition[] = [
  {
    id: 'rookie-night-run',
    name: 'ROOKIE NIGHT RUN',
    subtitle: 'Learn the line · Calm rival pace',
    requiredWins: 0,
    rivalPaceMultiplier: 0.86,
    completionReward: 180,
  },
  {
    id: 'midnight-sprint',
    name: 'MIDNIGHT SPRINT',
    subtitle: 'One career win required · Competitive pace',
    requiredWins: 1,
    rivalPaceMultiplier: 1,
    completionReward: 280,
  },
  {
    id: 'pink-city-grand-prix',
    name: 'PINK CITY GRAND PRIX',
    subtitle: 'Three career wins required · Elite rival pace',
    requiredWins: 3,
    rivalPaceMultiplier: 1.1,
    completionReward: 420,
  },
] as const;

export const UPGRADE_CATALOG: ReadonlyArray<{
  id: UpgradeType;
  name: string;
  description: string;
  baseCost: number;
}> = [
  { id: 'engine', name: 'POWERTRAIN', description: 'Raises engine force and the speed limiter.', baseCost: 260 },
  { id: 'tyres', name: 'TYRE COMPOUND', description: 'Improves the raycast wheel grip response.', baseCost: 230 },
  { id: 'handling', name: 'STEERING KIT', description: 'Increases front steering authority.', baseCost: 210 },
];

export const DEFAULT_CAREER_SAVE: CareerSave = {
  credits: 350,
  ownedVehicleIds: ['neon-s1'],
  selectedVehicleId: 'neon-s1',
  selectedEventId: 'rookie-night-run',
  upgrades: {
    'neon-s1': { engine: 0, tyres: 0, handling: 0 },
  },
  completedRaces: 0,
  wins: 0,
  podiums: 0,
  bestPlace: null,
  eventWins: {},
  settledRaceIds: [],
};

function asSafeInteger(value: unknown, fallback = 0, maximum = 10_000_000): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(maximum, Math.max(0, Math.floor(value)));
}

function sanitizeUpgradeLevels(value: unknown): VehicleUpgradeLevels {
  const levels = (value && typeof value === 'object' ? value : {}) as Partial<VehicleUpgradeLevels>;
  return {
    engine: Math.min(MAX_UPGRADE_LEVEL, asSafeInteger(levels.engine)),
    tyres: Math.min(MAX_UPGRADE_LEVEL, asSafeInteger(levels.tyres)),
    handling: Math.min(MAX_UPGRADE_LEVEL, asSafeInteger(levels.handling)),
  };
}

export function sanitizeCareerSave(value: unknown): CareerSave {
  const source = value && typeof value === 'object' ? value as Partial<CareerSave> : {};
  const knownVehicles = VEHICLE_CATALOG.map((vehicle) => vehicle.id);
  const owned = Array.isArray(source.ownedVehicleIds)
    ? source.ownedVehicleIds.filter((id): id is VehicleId => knownVehicles.includes(id as VehicleId))
    : ['neon-s1' as VehicleId];
  const ownedVehicleIds = Array.from(new Set(['neon-s1' as VehicleId, ...owned]));
  const selectedVehicleId = ownedVehicleIds.includes(source.selectedVehicleId as VehicleId)
    ? source.selectedVehicleId as VehicleId
    : 'neon-s1';
  const knownEvents = CAREER_EVENTS.map((event) => event.id);
  const wins = asSafeInteger(source.wins);
  const selectedCandidate = knownEvents.includes(source.selectedEventId as CareerEventId)
    ? CAREER_EVENTS.find((event) => event.id === source.selectedEventId)
    : undefined;
  const selectedEventId = selectedCandidate && wins >= selectedCandidate.requiredWins
    ? selectedCandidate.id
    : [...CAREER_EVENTS].reverse().find((event) => wins >= event.requiredWins)?.id ?? 'rookie-night-run';
  const rawUpgrades = source.upgrades && typeof source.upgrades === 'object' ? source.upgrades : {};
  const upgrades: CareerSave['upgrades'] = {};

  for (const vehicleId of ownedVehicleIds) upgrades[vehicleId] = sanitizeUpgradeLevels(rawUpgrades[vehicleId]);

  const rawEventWins = source.eventWins && typeof source.eventWins === 'object' ? source.eventWins : {};
  const eventWins: CareerSave['eventWins'] = {};
  for (const eventId of knownEvents) eventWins[eventId] = asSafeInteger(rawEventWins[eventId]);

  const settledRaceIds = Array.isArray(source.settledRaceIds)
    ? source.settledRaceIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0).slice(-80)
    : [];

  const podiums = Math.max(wins, asSafeInteger(source.podiums));
  const bestPlace = source.bestPlace === null || source.bestPlace === undefined
    ? null
    : Math.min(4, Math.max(1, asSafeInteger(source.bestPlace, 4)));

  return {
    credits: asSafeInteger(source.credits, DEFAULT_CAREER_SAVE.credits),
    ownedVehicleIds,
    selectedVehicleId,
    selectedEventId,
    upgrades,
    completedRaces: asSafeInteger(source.completedRaces),
    wins,
    podiums,
    bestPlace,
    eventWins,
    settledRaceIds,
  };
}

export function getUpgradeLevels(save: CareerSave, vehicleId: VehicleId): VehicleUpgradeLevels {
  return sanitizeUpgradeLevels(save.upgrades[vehicleId]);
}

export function getUpgradeCost(type: UpgradeType, currentLevel: number): number {
  const definition = UPGRADE_CATALOG.find((upgrade) => upgrade.id === type);
  if (!definition) return Number.POSITIVE_INFINITY;
  const level = Math.max(0, Math.floor(currentLevel));
  return Math.round(definition.baseCost * (1 + level * 0.65));
}

export function getVehiclePerformance(
  vehicleId: VehicleId,
  levels: VehicleUpgradeLevels,
): VehicleDynamicsModifiers {
  const definition = VEHICLE_CATALOG.find((vehicle) => vehicle.id === vehicleId) ?? VEHICLE_CATALOG[0]!;
  return {
    engineScale: definition.performance.engineScale * (1 + levels.engine * 0.085),
    maximumSpeedScale: definition.performance.maximumSpeedScale * (1 + levels.engine * 0.025),
    gripScale: definition.performance.gripScale * (1 + levels.tyres * 0.1),
    steeringScale: definition.performance.steeringScale * (1 + levels.handling * 0.075),
    massScale: definition.performance.massScale,
  };
}

export function isCareerEventUnlocked(eventId: CareerEventId, save: CareerSave): boolean {
  const event = CAREER_EVENTS.find((entry) => entry.id === eventId);
  return Boolean(event && save.wins >= event.requiredWins);
}

export function getCareerEvent(eventId: CareerEventId): CareerEventDefinition {
  return CAREER_EVENTS.find((event) => event.id === eventId) ?? CAREER_EVENTS[0]!;
}

export function purchaseVehicle(save: CareerSave, vehicleId: VehicleId): CareerActionResult {
  const vehicle = VEHICLE_CATALOG.find((entry) => entry.id === vehicleId);
  if (!vehicle) return { ok: false, save, reason: 'invalid-item' };
  if (save.ownedVehicleIds.includes(vehicleId)) return { ok: false, save, reason: 'already-owned' };
  if (save.credits < vehicle.unlockCost) return { ok: false, save, reason: 'insufficient-credits' };

  const nextSave = sanitizeCareerSave({
    ...save,
    credits: save.credits - vehicle.unlockCost,
    ownedVehicleIds: [...save.ownedVehicleIds, vehicleId],
    selectedVehicleId: vehicleId,
    upgrades: { ...save.upgrades, [vehicleId]: { engine: 0, tyres: 0, handling: 0 } },
  });
  return { ok: true, save: nextSave, creditsSpent: vehicle.unlockCost };
}

export function purchaseUpgrade(
  save: CareerSave,
  vehicleId: VehicleId,
  type: UpgradeType,
): CareerActionResult {
  if (!save.ownedVehicleIds.includes(vehicleId)) return { ok: false, save, reason: 'locked' };
  const current = getUpgradeLevels(save, vehicleId);
  const level = current[type];
  if (level >= MAX_UPGRADE_LEVEL) return { ok: false, save, reason: 'max-level' };
  const cost = getUpgradeCost(type, level);
  if (save.credits < cost) return { ok: false, save, reason: 'insufficient-credits' };

  const nextSave = sanitizeCareerSave({
    ...save,
    credits: save.credits - cost,
    upgrades: { ...save.upgrades, [vehicleId]: { ...current, [type]: level + 1 } },
  });
  return { ok: true, save: nextSave, creditsSpent: cost };
}

export function settleCareerRace(
  save: CareerSave,
  raceId: string,
  eventId: CareerEventId,
  requestedPlace: number,
): RaceSettlement {
  if (!raceId.trim() || save.settledRaceIds.includes(raceId)) {
    return { save, creditsAwarded: 0, alreadySettled: true, blockedByLock: false };
  }

  const event = getCareerEvent(eventId);
  if (save.wins < event.requiredWins) {
    return { save, creditsAwarded: 0, alreadySettled: false, blockedByLock: true };
  }
  const place = Math.min(4, Math.max(1, Math.floor(Number.isFinite(requestedPlace) ? requestedPlace : 4)));
  const placeBonus = [0, 220, 130, 70, 25][place] ?? 0;
  const creditsAwarded = event.completionReward + placeBonus;
  const eventWins = { ...save.eventWins };
  if (place === 1) eventWins[eventId] = (eventWins[eventId] ?? 0) + 1;

  const nextSave = sanitizeCareerSave({
    ...save,
    credits: save.credits + creditsAwarded,
    completedRaces: save.completedRaces + 1,
    wins: save.wins + Number(place === 1),
    podiums: save.podiums + Number(place <= 3),
    bestPlace: save.bestPlace === null ? place : Math.min(save.bestPlace, place),
    eventWins,
    settledRaceIds: [...save.settledRaceIds, raceId].slice(-80),
  });
  return { save: nextSave, creditsAwarded, alreadySettled: false, blockedByLock: false };
}
