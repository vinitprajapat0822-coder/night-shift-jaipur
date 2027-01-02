import { describe, expect, it } from 'vitest';
import { computeVehicleCommand, getGearAndRpm, VEHICLE_TUNING } from './vehicleDynamics';

const neutralInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

describe('vehicle dynamics command model', () => {
  it('starts neutral without applying engine or service-brake force', () => {
    const command = computeVehicleCommand(neutralInput, 0);
    expect(command.engineForcePerWheel).toBe(0);
    expect(command.brakeForcePerWheel).toBe(0);
    expect(command.steeringAngle).toBe(0);
    expect(command.gear).toBe('1');
    expect(command.rpm).toBeGreaterThanOrEqual(900);
  });

  it('sends forward throttle to the rear-wheel-drive axle', () => {
    const command = computeVehicleCommand({ ...neutralInput, throttle: 1 }, 0);
    expect(command.engineForcePerWheel).toBe(VEHICLE_TUNING.engineForcePerDrivenWheel);
    expect(command.brakeForcePerWheel).toBe(0);
  });

  it('limits engine force as the configured maximum speed is approached', () => {
    const atLimit = computeVehicleCommand({ ...neutralInput, throttle: 1 }, VEHICLE_TUNING.maximumSpeedMps);
    expect(atLimit.engineForcePerWheel).toBe(0);
  });

  it('uses service brakes while the car is moving forward', () => {
    const command = computeVehicleCommand({ ...neutralInput, brake: 0.5 }, 10);
    expect(command.brakeForcePerWheel).toBe(VEHICLE_TUNING.serviceBrakeForcePerWheel * 0.5);
    expect(command.engineForcePerWheel).toBe(0);
  });

  it('selects reverse drive after the forward speed falls below the stop threshold', () => {
    const command = computeVehicleCommand({ ...neutralInput, brake: 1 }, 0.2);
    expect(command.engineForcePerWheel).toBe(-VEHICLE_TUNING.reverseForcePerDrivenWheel);
    expect(command.gear).toBe('1');
  });

  it('continues reverse drive while reverse input is held', () => {
    const command = computeVehicleCommand({ ...neutralInput, brake: 1 }, -3);
    expect(command.engineForcePerWheel).toBeLessThan(0);
    expect(command.gear).toBe('R');
  });

  it('cuts reverse engine force at the reverse speed limit', () => {
    const command = computeVehicleCommand(
      { ...neutralInput, brake: 1 },
      -VEHICLE_TUNING.maximumReverseSpeedMps - 1,
    );
    expect(command.engineForcePerWheel).toBe(0);
  });

  it('applies front steering and fades steering range as speed rises', () => {
    const slow = computeVehicleCommand({ ...neutralInput, steer: 1 }, 0);
    const fast = computeVehicleCommand({ ...neutralInput, steer: 1 }, VEHICLE_TUNING.steeringFadeSpeedMps);
    expect(slow.steeringAngle).toBe(VEHICLE_TUNING.steeringAngleAtLowSpeed);
    expect(fast.steeringAngle).toBe(VEHICLE_TUNING.steeringAngleAtHighSpeed);
  });

  it('clamps invalid steering and preserves rear handbrake intent', () => {
    const command = computeVehicleCommand({ ...neutralInput, steer: 5, handbrake: true }, 0);
    expect(command.steeringAngle).toBe(VEHICLE_TUNING.steeringAngleAtLowSpeed);
    expect(command.handbrakeForcePerRearWheel).toBe(VEHICLE_TUNING.handbrakeForcePerRearWheel);
  });


  it('applies bounded garage engine, speed, grip and steering modifiers', () => {
    const tuned = computeVehicleCommand(
      { ...neutralInput, throttle: 1, steer: 1 },
      0,
      { engineScale: 1.2, maximumSpeedScale: 1.1, gripScale: 1.15, steeringScale: 1.1, massScale: 1 },
    );
    expect(tuned.engineForcePerWheel).toBeCloseTo(VEHICLE_TUNING.engineForcePerDrivenWheel * 1.2);
    expect(tuned.steeringAngle).toBeCloseTo(VEHICLE_TUNING.steeringAngleAtLowSpeed * 1.1);

    const atTunedLimit = computeVehicleCommand(
      { ...neutralInput, throttle: 1 },
      VEHICLE_TUNING.maximumSpeedMps * 1.1,
      { engineScale: 1.2, maximumSpeedScale: 1.1, gripScale: 1.15, steeringScale: 1.1, massScale: 1 },
    );
    expect(atTunedLimit.engineForcePerWheel).toBe(0);
  });

  it('maps speed bands to stable gear and RPM values', () => {
    expect(getGearAndRpm(10).gear).toBe('1');
    expect(getGearAndRpm(40).gear).toBe('2');
    expect(getGearAndRpm(70).gear).toBe('3');
    expect(getGearAndRpm(110).gear).toBe('4');
    expect(getGearAndRpm(150).gear).toBe('5');
    expect(getGearAndRpm(150).rpm).toBeLessThanOrEqual(7200);
  });
});
