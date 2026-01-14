# Performance Control Philosophy

## Regulating Outcomes, Not Parts

Traditional motorsport regulation tends to answer the wrong question.

Instead of asking "What does the car actually do on track?", it asks "What parts does it have?"
The result is dyno games, sealed boxes, invasive inspection, and endless rule creep.

OpenGrip takes a different approach.

We regulate behavior, not configuration.

## 3.1 Outcome-Based Regulation

OpenGrip does not police engines, ECUs, boost levels, or internal hardware.

There are:

- no dyno pulls
- no ECU access requirements
- no boost monitoring
- no fuel flow sensors
- no sealed components

Instead, compliance is determined entirely by observable performance.

If two cars accelerate the same way on track, they are equal for the purposes of competition, regardless of how they
achieve it.

This preserves:

- builder intellectual property
- engineering creativity
- practical enforceability

while eliminating the incentive to game paperwork.

## 3.2 Acceleration-Window Limiting

(Primary Performance Control)

Performance parity in OpenGrip is enforced through minimum elapsed time requirements across defined speed windows.

This method answers a simple, unavoidable question:

How hard does the car actually shove?

### How It Works

Cars must not accelerate faster than a defined minimum time through specific speed ranges.

Reference windows:

- 70 to 110 mph
- 90 to 130 mph

These windows capture mid- and high-speed tractive performance, where power, gearing, drag, and traction all matter.

### Test Conditions

- time derived from vehicle speed trace only
- no throttle, RPM, or engine data required
- no shifting permitted during the window
- monotonic acceleration only
- two directions, averaged
- the best (fastest) time governs compliance

Faster than the minimum = non-compliant.

## 3.3 Why This Works

Acceleration-window limiting:

- measures real delivered performance
- naturally includes aero drag and gearing
- penalizes narrow powerbands
- discourages transient tricks
- is extremely hard to cheat

It also avoids false precision.

We are not trying to equalize engines.
We are equalizing results.

## 3.4 Drag Control via Coastdown

(Anti-Gaming Measure)

Acceleration limits alone create one obvious loophole: adding drag to hide excess power.

OpenGrip closes this loophole directly.

### Coastdown Test

- zero-torque coast from approximately 130 to 90 mph
- two directions, averaged
- speed vs time measured

### Rule

The coastdown rate must not exceed a defined maximum drag threshold.

In simple terms:

- you may not add excessive drag to disguise power
- aero freedom must exist within a drag ceiling

This preserves creative freedom without turning regulation into a guessing game.

## 3.5 Measurement Over Inspection

All OpenGrip performance enforcement is based on:

- speed traces
- elapsed time
- repeatable physics

Not:

- sealed parts
- internal inspection
- subjective judgment
- proprietary tools

If a rule cannot be enforced with minimal instrumentation and clear observation, it does not belong at the platform
level.
