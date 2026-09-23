// Date-based monthly rent proration — mirrors the backend
// RentProrationUtil (com.hostel.utils.RentProrationUtil) so the Rent page
// can show/derive the correct amount client-side without waiting on a
// round trip, while the backend remains the authoritative source (it
// recomputes/overrides the same figure server-side when a Rent record is
// generated for a tenant's check-in month).
//
// Rule:
//  - The tenant's check-in month is billed proportionally, based on the
//    number of days actually occupied in that calendar month.
//  - Every subsequent complete calendar month is billed at the full
//    monthly rent, regardless of how many days that month has.
//
// Days-in-month is always resolved dynamically (via the JS Date engine),
// so this automatically handles 28/29/30/31-day months, leap years
// included, without any hardcoded month lengths.

// Whether the check-in date itself counts as a billable day. Keep this in
// sync with the backend's `hostel.rent.checkin-day-chargeable` property
// (defaults to true there too): check-in on the 1st bills the full month.
export const CHECK_IN_DAY_CHARGEABLE = true;

export interface RentBreakdown {
  monthlyRent: number;
  daysInMonth: number;
  checkInDate: string | null;
  proRated: boolean;
  occupiedDays: number;
  dailyRent: number;
  rentAmount: number;
}

/** Days in the given calendar month (1-12), leap-year aware. */
export function daysInMonth(month: number, year: number): number {
  // Day 0 of "next month" is the last day of `month`.
  return new Date(year, month, 0).getDate();
}

/** True when (month, year) is the same calendar month as the check-in date. */
export function isCheckInMonth(
  checkInDate: string | null | undefined,
  month: number,
  year: number
): boolean {
  if (!checkInDate) return false;
  const d = new Date(checkInDate);
  if (isNaN(d.getTime())) return false;
  return d.getMonth() + 1 === month && d.getFullYear() === year;
}

/** Occupied days within the check-in month only. */
export function occupiedDaysInCheckInMonth(
  checkInDate: string,
  monthDaysTotal: number,
  checkInDayChargeable: boolean = CHECK_IN_DAY_CHARGEABLE
): number {
  const d = new Date(checkInDate);
  const checkInDay = d.getDate();
  const occupied = checkInDayChargeable
    ? monthDaysTotal - checkInDay + 1
    : monthDaysTotal - checkInDay;
  return Math.max(0, Math.min(occupied, monthDaysTotal));
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Full proration breakdown for a tenant's rent in a given billing month —
 * pro-rated for the check-in month, full monthlyRent for any later month.
 */
export function computeRentBreakdown(
  monthlyRent: number,
  checkInDate: string | null | undefined,
  month: number,
  year: number,
  checkInDayChargeable: boolean = CHECK_IN_DAY_CHARGEABLE
): RentBreakdown {
  const totalDays = daysInMonth(month, year);
  const proRated = isCheckInMonth(checkInDate, month, year);
  const daily = totalDays > 0 ? monthlyRent / totalDays : 0;

  if (proRated && checkInDate) {
    const occupied = occupiedDaysInCheckInMonth(checkInDate, totalDays, checkInDayChargeable);
    return {
      monthlyRent,
      daysInMonth: totalDays,
      checkInDate,
      proRated: true,
      occupiedDays: occupied,
      dailyRent: daily,
      rentAmount: round2(daily * occupied),
    };
  }

  return {
    monthlyRent,
    daysInMonth: totalDays,
    checkInDate: checkInDate ?? null,
    proRated: false,
    occupiedDays: totalDays,
    dailyRent: daily,
    rentAmount: round2(monthlyRent),
  };
}

/**
 * Convenience wrapper returning just the rent amount payable for the given
 * billing month (pro-rated for the check-in month, full rent otherwise).
 * Returns `monthlyRent` unchanged when there's no checkInDate to work with.
 */
export function computeRentForMonth(
  monthlyRent: number,
  checkInDate: string | null | undefined,
  month: number,
  year: number,
  checkInDayChargeable: boolean = CHECK_IN_DAY_CHARGEABLE
): number {
  if (!checkInDate) return round2(monthlyRent);
  return computeRentBreakdown(monthlyRent, checkInDate, month, year, checkInDayChargeable).rentAmount;
}