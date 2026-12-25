// Phase is measured in steps. At each integer the other foot touches down.
// Foreshorten the whole step in depth, including the distance used by the clock.
export const stepLength = (vertical: number) => 68 - 8 * vertical * vertical;
export const duckStepLength = 46;

export function footfall(phase: number, side: number) {
  const cycle = (phase + (side < 0 ? 1 : 0)) % 2;
  // Move the planted foot back at road speed. Only the returning foot lifts.
  if (cycle <= 1) return { reach: 1 - 2 * cycle, lift: 0, tilt: 0 };
  const arc = Math.PI * (cycle - 1);
  return {
    reach: -Math.cos(arc),
    lift: Math.sin(arc),
    tilt: Math.sin(2 * arc),
  };
}

// The boot rolls from heel to toe at the ends of a stride. The ankle follows
// the contact point directly under the body but has a shorter range in depth.
function ankleTravel(distance: number, contact: number, roll: number) {
  const n = Math.abs(distance);
  if (n <= contact) return distance;
  return Math.sign(distance) * (contact + roll * Math.tanh((n - contact) / roll));
}

export function puppyFoot(phase: number, side: number, vertical: number, pace: number) {
  const { reach, lift, tilt } = footfall(phase, side);
  const horizontal = Math.sqrt(Math.max(0, 1 - vertical * vertical));
  const depth = Math.abs(vertical);
  const forward = reach * pace * stepLength(vertical) * 0.5;
  const ground = forward * vertical - side * horizontal * pace * 3;
  // Blend from a profile to two distinct tracks before the rear view takes over.
  const blend = Math.max(0, Math.min(1, (depth - 0.22) / 0.33));
  const facing = blend * blend * (3 - 2 * blend);
  const lane = side * (18 + pace * (17 * facing - 14));
  const along = forward * horizontal;
  return {
    x: lane + along,
    ground,
    hipOffset: side * (14 - 8 * pace * (1 - facing)),
    ankleX: lane + along * (1 - facing) + ankleTravel(along, 5, 4) * facing,
    ankleY: ankleTravel(ground, 6, 5),
    lift: lift * pace * (1 - 0.47 * depth),
    tilt: tilt * pace * (1 - 0.78 * depth),
  };
}

export type Pose = {
  time: number;
  phase: number;
  pace: number;
  run: boolean;
  face: number;
  joy: number;
  away?: boolean;
  skip?: number;
  vertical?: number;
  calm?: boolean;
};

/** Positions in the dog's local coordinates, before mirroring and scene scaling. */
export function walkPose(pose: Pose) {
  const { time, phase, pace, run, joy, calm, skip = 0 } = pose;
  const vertical = run ? 0 : (pose.vertical ?? 0);
  const away = !run && !!pose.away;
  const motion = calm ? 0.46 : 1;
  const depth = Math.abs(vertical);
  const yaw = Math.sqrt(Math.max(0, 1 - depth * depth)) * pace;
  const stride = Math.cos(phase * Math.PI) * pace * motion;
  const weight = Math.sin(phase * Math.PI) * pace * motion;
  const sway = weight * (1.3 + 2.4 * depth);
  const rise = weight * weight * (5.2 - 1.8 * depth) - (2 + depth) * pace;
  const lean = (away ? 0 : -0.085 * (1 - depth * pace)) + 0.05 * weight + 0.075 * stride * vertical;
  const jumping = Math.sin(joy * Math.PI);
  const bounce = (run ? Math.abs(weight) * 10 : rise) + skip * 6 + jumping * 35 + Math.sin(time * 2.8) * 1.5;
  const coatY = (run ? -53 : -63) - bounce;
  const angle = run ? 1.31 + weight * 0.09 : lean;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const legs = [1, -1].map((side) => {
    const foot = puppyFoot(phase, side, vertical, pace);
    // Rotate the hip with the coat and the ankle with its boot cuff.
    const hipX = run ? -45 + side * 7 : sway + foot.hipOffset * cos - 15 * sin;
    const hipY = run ? -39 - bounce : coatY + 15 * cos + foot.hipOffset * sin;
    const bootX = foot.ankleX + side * skip * 22 - (run ? 45 : 0);
    const raised = foot.lift * (calm ? 10 : 17);
    const bootY = foot.ankleY - 2 - raised - (side > 0 ? skip * 28 : 0) - jumping * (side === 1 ? 40 : 35);
    const tilt = foot.tilt * motion * 0.33 - side * (skip * 0.4 + jumping * 0.24);
    const bend = (1 + 7 * foot.lift) * (1 - depth) + side * 3 * depth;
    const ankleX = bootX + 15 * Math.sin(tilt);
    const ankleY = bootY - 15 * Math.cos(tilt);
    const heel = Math.min(1, foot.lift * motion * 1.8);
    return { hipX, hipY, ankleX, ankleY, bend, bootX, bootY, tilt, heel };
  });
  return { away, depth, yaw, stride, weight, sway, jumping, bounce, coatY, angle, legs };
}

export type LegPose = ReturnType<typeof walkPose>['legs'][number];
