import type { Credits, GoalHours } from "./types";

export const CO2_PER_KM_PER_PAX = 0.21; // kg CO2 saved per km per passenger

/**
 * Passenger bonus matrix. Rows = goal base (goal/2), columns = simultaneous
 * passengers (1..4). Values are driver points awarded for the trip.
 * (RF-5.3)
 */
export const BONUS_MATRIX: Record<GoalHours, [number, number, number, number]> = {
  60: [30, 60, 60, 90],
  120: [60, 90, 120, 180],
  180: [90, 120, 180, 180],
};

/** Driver points for a trip given the active goal and number of passengers (1..4). */
export function driverPointsForTrip(goal: GoalHours, passengers: number): number {
  const n = Math.max(1, Math.min(4, passengers));
  return BONUS_MATRIX[goal][n - 1];
}

/** Minimum unlock block (15/15, 30/30, 45/45) per goal. */
export function unlockBlock(goal: GoalHours): number {
  return goal / 4; // 60->15, 120->30, 180->45
}

/** CO2 saved for a single validated trip. */
export function co2ForTrip(km: number, passengers: number): number {
  return km * Math.max(1, passengers) * CO2_PER_KM_PER_PAX;
}

export interface VasoState {
  goal: GoalHours;
  half: number; // goal / 2, the quota for each side
  passengerCredited: number; // capped at half
  driverCredited: number; // capped at half, limited by 50/50 rule
  pendingBalance: number; // driver excess waiting for passenger balance
  totalCredited: number; // passengerCredited + driverCredited, capped at goal
  progressPct: number; // 0..100 toward goal
  passengerPct: number; // 0..100 toward its half
  driverPct: number; // 0..100 toward its half
  unlocked: boolean; // reached the minimum 15/15 block
  balanced: boolean; // 50/50 satisfied
}

/**
 * Apply the 50/50 rule.
 * - Each side has a quota of goal/2.
 * - Driver credit cannot exceed passenger hours (the other 50%): the excess
 *   stays in pendingBalance until the user rides more as passenger.
 */
export function computeVaso(credits: Credits, goal: GoalHours): VasoState {
  const half = goal / 2;

  const passengerCredited = Math.min(credits.passengerHours, half);

  // 50/50: driver credit is capped by passenger hours accumulated.
  const rawDriver = credits.driverPoints;
  const allowedByBalance = credits.passengerHours; // cannot outpace passenger side
  const driverEffective = Math.min(rawDriver, allowedByBalance);
  const driverCredited = Math.min(driverEffective, half);

  const pendingBalance = Math.max(0, rawDriver - driverCredited);

  const totalCredited = Math.min(passengerCredited + driverCredited, goal);
  const block = unlockBlock(goal);

  return {
    goal,
    half,
    passengerCredited,
    driverCredited,
    pendingBalance,
    totalCredited,
    progressPct: (totalCredited / goal) * 100,
    passengerPct: (passengerCredited / half) * 100,
    driverPct: (driverCredited / half) * 100,
    unlocked: passengerCredited >= block && driverCredited >= block,
    balanced: Math.abs(passengerCredited - driverCredited) < 0.001,
  };
}

export function emptyCredits(userId: string): Credits {
  return { userId, passengerHours: 0, driverPoints: 0, pendingBalance: 0, co2Saved: 0 };
}
