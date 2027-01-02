# Pink City circuit

Phase 2 uses a deterministic closed ellipse with a 16 m x-radius, 24 m z-radius, and 11.4 m drivable width.

- The road visual is one indexed BufferGeometry ribbon sampled at 256 segments.
- Road and barrier physics are static Rapier cuboid colliders sampled at 128 segments.
- Both barrier walls follow the road edges. Checkpoint gates sit perpendicular to the route tangent.
- Race order is Start, Checkpoint 1, Checkpoint 2, Checkpoint 3, Finish.
- The default race length is three completed laps.
- Gate crossing is directional and checks the interpolated crossing point against the legal road width.
- Lap timing uses the browser monotonic performance clock.

This is a contained circuit prototype, not open-world terrain streaming. Track scale and tuning are centralized in circuit.ts.
