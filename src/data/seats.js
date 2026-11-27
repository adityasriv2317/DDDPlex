export const ROW_CONFIGS = [
  { label: 'A', z: -4.2, floorY: 0.25, depth: 2.15, seats: 10, tier: 'standard', note: 'Front Row' },
  { label: 'B', z: -2.05, floorY: 0.65, depth: 2.15, seats: 10, tier: 'standard', note: 'Close Immersion' },
  { label: 'C', z: 0.1, floorY: 1.1, depth: 2.15, seats: 10, tier: 'vip', note: 'Prime Center' },
  { label: 'D', z: 2.25, floorY: 1.6, depth: 2.15, seats: 10, tier: 'vip', note: 'Director Sweet Spot' },
  { label: 'E', z: 4.4, floorY: 2.15, depth: 2.15, seats: 10, tier: 'standard', note: 'Elevated View' },
  { label: 'F', z: 6.72, floorY: 2.75, depth: 2.48, seats: 8, tier: 'recliner', note: 'Luxury Recliner' },
  { label: 'G', z: 9.2, floorY: 3.35, depth: 2.48, seats: 8, tier: 'recliner', note: 'Luxury Recliner' },
  { label: 'H', z: 11.68, floorY: 3.95, depth: 2.48, seats: 8, tier: 'recliner', note: 'Skyline Recliner' },
];

export const SEATS_PER_ROW = 10;
export const SCREEN_CENTER = [0, 4.6, -11.5];

export function generateSeats() {
  const seats = [];

  ROW_CONFIGS.forEach((row, rowIndex) => {
    const isRecliner = row.tier === 'recliner';
    const seatPitch = isRecliner ? 1.56 : 1.22;
    const aisleHalfWidth = isRecliner ? 1.52 : 1.35;
    const halfCount = row.seats / 2;

    for (let num = 1; num <= row.seats; num++) {
      const isLeft = num <= halfCount;
      const x = isLeft
        ? -(aisleHalfWidth + (halfCount - num) * seatPitch)
        : aisleHalfWidth + (num - halfCount - 1) * seatPitch;

      const angleToScreen = Math.atan2(-x, row.z - SCREEN_CENTER[2]);
      const rotationY = angleToScreen * 0.48;

      const isSweetSpot =
        (row.label === 'C' || row.label === 'D') && num >= 4 && num <= 7;

      const eyePosition = isRecliner
        ? [x, row.floorY + 1.12, row.z + 0.16]
        : [x, row.floorY + 1.18, row.z - 0.04];

      seats.push({
        id: `${row.label}${num}`,
        row: row.label,
        rowIndex,
        number: num,
        tier: row.tier,
        isRecliner,
        isSweetSpot,
        note: isSweetSpot ? 'Sweet Spot' : row.note,
        position: [x, row.floorY, row.z],
        rotationY,
        eyePosition,
      });
    }
  });

  return seats;
}

export const THEATRE_SEATS = generateSeats();
export const DEFAULT_SEAT = THEATRE_SEATS.find((s) => s.id === 'D5') || THEATRE_SEATS[34];

/**
 * Returns the floor surface elevation Y at world (x, z) so the 3D avatar walks
 * cleanly up and down all tiered risers (A-H) and the rear projector lounge.
 */
export function getFloorHeightAt(x, z) {
  if (z >= 12.92) return 4.0;
  for (let i = ROW_CONFIGS.length - 1; i >= 0; i--) {
    const row = ROW_CONFIGS[i];
    const halfD = row.depth / 2;
    if (z >= row.z - halfD && z <= row.z + halfD) {
      return Math.abs(x) <= 8.6 ? row.floorY : 0;
    }
  }
  return 0;
}

/**
 * Keeps the walking avatar inside auditorium walls and slides smoothly around seats & projector.
 */
export function resolveWalkCollision(prevX, prevZ, nextX, nextZ) {
  let x = Math.max(-8.2, Math.min(8.2, nextX));
  let z = Math.max(-7.6, Math.min(14.8, nextZ));

  // Mini projector pedestal collision at (0, 14.35)
  if (Math.abs(x) < 0.65 && z > 13.75 && z < 14.95) {
    if (Math.abs(prevX) >= 0.65) x = prevX;
    else z = prevZ;
  }

  for (let i = 0; i < THEATRE_SEATS.length; i++) {
    const s = THEATRE_SEATS[i];
    const sx = s.position[0];
    const sz = s.position[2];
    const halfW = s.isRecliner ? 0.56 : 0.44;
    const halfDFront = s.isRecliner ? 0.72 : 0.38;
    const halfDBack = 0.38;

    const minX = sx - halfW;
    const maxX = sx + halfW;
    const minZ = sz - halfDFront;
    const maxZ = sz + halfDBack;

    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      const wasOutsideX = prevX <= minX || prevX >= maxX;
      const wasOutsideZ = prevZ <= minZ || prevZ >= maxZ;
      if (wasOutsideX) x = prevX;
      else if (wasOutsideZ) z = prevZ;
      else {
        x = prevX;
        z = prevZ;
      }
    }
  }

  return [x, z];
}

export function findNearestSeat(x, z, maxDistance = 1.55) {
  let best = null;
  let bestDist = maxDistance;
  for (let i = 0; i < THEATRE_SEATS.length; i++) {
    const s = THEATRE_SEATS[i];
    const dist = Math.hypot(x - s.position[0], z - s.position[2]);
    if (dist < bestDist) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}
