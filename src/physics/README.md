# Phase 1 vehicle physics

## Runtime model

- One dynamic Rapier rigid body represents the vehicle chassis.
- Four raycast wheels provide spring suspension and tire forces; visual wheel meshes are not physics bodies.
- Front wheels steer. Rear wheels receive engine force (rear-wheel drive).
- Brake input first slows forward travel and becomes reverse drive after the chassis is nearly stopped.
- Space enables a rear-axle handbrake.
- The raycast query excludes dynamic rigid bodies so the chassis cannot be mistaken for the road.
- The vehicle controller updates from `useBeforePhysicsStep` using Rapier's integration timestep. Rendering and telemetry are sampled separately in the R3F frame loop.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Accelerate | W / Arrow Up | Accelerate |
| Brake / reverse | S / Arrow Down | Brake / Reverse |
| Steer | A / D or Arrow Left / Right | Left / Right |
| Handbrake | Space | Keyboard only in Phase 1 |
| Camera mode | C | Camera button |
| Reset vehicle | R | Reset button |

Gamepad input uses the left stick for steering and the standard trigger axes for throttle/brake where available.

## Physics tuning

The base vehicle dimensions, mass, suspension, tire friction, braking, steering limits and speed cap are centralized in `vehicleDynamics.ts`. Tune values against in-browser telemetry and repeatable scenarios; do not tune by changing test expectations.

## Current boundaries

This is an arcade-style raycast vehicle model, not a wheel-by-wheel tire deformation simulation. RPM and gear are telemetry estimates derived from speed, not a complete clutch/gearbox simulation. Track collision geometry, lap timing, damage, AI and career progression are later phases.
