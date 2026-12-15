import type { Tenant } from "@/lib/types";
import { MONTHS } from "@/lib/types";
import { occupancyDaysInMonth, parseLocalDate } from "@/components/checkout/checkoutHelpers";

export function createCheckoutEBCalculations(context: Record<string, any>) {
  const {
    tenantLastBilledReading,
    isAcRoom,
    selectedTenant,
    hasAcReading,
    acUnits,
    acPrev,
    acCurr,
    roomOnlyTenants,
    isApproximate,
    isFlatScope,
    flatTenants,
    checkOutDate,
    isFixedMode,
    fixedApplied,
    hasFinalReading,
    approxUnits,
    approxRateApplied,
    isApproxFlat,
    approxWindowStart,
  } = context;

  // NORMAL (main-meter) share â€” Extract mode.
  //
  // The split runs over the FULL main-meter units (e.g. 100 -> 190 = 90
  // units). AC units are NOT deducted from the main meter first: the AC
  // share is a separate charge that is ADDED on top (see calculateAcShare).
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const calculateProportionalEBShare = (
    tenantId: number | null | undefined,
    prevReading: number,
    currReading: number,
    rate: number,
    occupants: Tenant[]
  ): { share: number; units: number; segments: { units: number; count: number }[] } => {
    if (!tenantId || !(currReading > prevReading) || occupants.length === 0) {
      return { share: 0, units: 0, segments: [] };
    }

    const numericTenantId = Number(tenantId);

    const isPresentInSegment = (
      t: Tenant,
      segStart: number,
      segEnd: number
    ): boolean => {
      const join = Number(t.joinReading);
      if (!Number.isFinite(join) || join > segStart) return false;

      const lastBilled = tenantLastBilledReading.get(Number(t.id));

      if (Number(t.id) === numericTenantId) {
        if (lastBilled != null && segEnd > lastBilled) return false;
        return currReading >= segEnd;
      }

      if (t.status === "Checked_Out") {
        const co = Number(t.checkoutReading);
        if (Number.isFinite(co)) {
          return co >= segEnd;
        }
        if (lastBilled != null) return segEnd <= lastBilled;
        return false;
      }
      if (lastBilled != null && segEnd > lastBilled) return false;
      return true;
    };

    const boundarySet = new Set<number>();
    occupants.forEach((t) => {
      const join = Number(t.joinReading);
      if (Number.isFinite(join) && join > prevReading && join < currReading) {
        boundarySet.add(join);
      }
      if (Number(t.id) !== numericTenantId) {
        const co = Number(t.checkoutReading);
        if (t.status === "Checked_Out" && Number.isFinite(co) && co > prevReading && co < currReading) {
          boundarySet.add(co);
        }
      }
      const lastBilled = tenantLastBilledReading.get(Number(t.id));
      if (lastBilled != null && lastBilled > prevReading && lastBilled < currReading) {
        boundarySet.add(lastBilled);
      }
    });

    const points = [
      prevReading,
      ...Array.from(boundarySet).sort((a, b) => a - b),
      currReading,
    ];

    let share = 0;
    let myUnits = 0;
    const segments: { units: number; count: number }[] = [];

    for (let i = 0; i < points.length - 1; i++) {
      const segStart = points[i];
      const segEnd = points[i + 1];
      const segUnits = segEnd - segStart;
      if (segUnits <= 0) continue;

      const presentInSegment = occupants.filter((t) =>
        isPresentInSegment(t, segStart, segEnd)
      );

      const presentCount = presentInSegment.length || 1;

      segments.push({ units: segUnits, count: presentCount });

      const tenantPresent = presentInSegment.some(
        (t) => Number(t.id) === numericTenantId
      );

      if (tenantPresent) {
        myUnits += segUnits / presentCount;
        share += (segUnits * rate) / presentCount;
      }
    }

    return { share, units: myUnits, segments };
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // AC share. The room's AC units are shared ONLY by the tenants of that
  // AC room, split by AC-meter segments (acJoinReading / acCheckoutReading).
  // Returns the selected tenant's AC UNITS. This is charged IN ADDITION to
  // the normal main-meter share (Extract mode) or to the flat's Approximate
  // share (Approximate Flat mode, at the same Approximate rate).
  //
  // ROOM property: isAcRoom is false, so this always returns 0 units â€” an AC
  // room is billed exactly like a non-AC room.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const calculateAcShare = (): {
    units: number;
    segments: { units: number; count: number }[];
  } => {
    if (!isAcRoom || !selectedTenant || !hasAcReading || acUnits <= 0) {
      return { units: 0, segments: [] };
    }

    const acStart = Number(acPrev || 0);
    const acEnd = Number(acCurr);
    const selectedId = Number(selectedTenant.id);

    // Everyone who has lived in this AC room (monthly + daily headcount).
    const occupants = roomOnlyTenants;

    const acCheckoutOf = (t: Tenant): number | null => {
      const v = Number((t as any).acCheckoutReading);
      return Number.isFinite(v) && v > 0 ? v : null;
    };

    const isPresent = (t: Tenant, segStart: number, segEnd: number): boolean => {
      const join = Number((t as any).acJoinReading ?? 0);
      if (Number.isFinite(join) && join > segStart) return false;

      if (Number(t.id) === selectedId) return acEnd >= segEnd;

      if (t.status === "Checked_Out") {
        const co = acCheckoutOf(t);
        return co != null && co >= segEnd;
      }
      return true;
    };

    const pts = new Set<number>([acStart, acEnd]);
    occupants.forEach((t) => {
      const join = Number((t as any).acJoinReading ?? 0);
      if (Number.isFinite(join) && join > acStart && join < acEnd) pts.add(join);
      if (Number(t.id) !== selectedId && t.status === "Checked_Out") {
        const co = acCheckoutOf(t);
        if (co != null && co > acStart && co < acEnd) pts.add(co);
      }
    });
    const sorted = Array.from(pts).sort((a, b) => a - b);

    let units = 0;
    const segments: { units: number; count: number }[] = [];

    for (let i = 0; i < sorted.length - 1; i++) {
      const segStart = sorted[i];
      const segEnd = sorted[i + 1];
      const segUnits = segEnd - segStart;
      if (segUnits <= 0) continue;

      const present = occupants.filter((t) => isPresent(t, segStart, segEnd));
      const count = present.length || 1;
      segments.push({ units: segUnits, count });

      if (present.some((t) => Number(t.id) === selectedId)) {
        units += segUnits / count;
      }
    }

    return { units, segments };
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Approximate / Fixed (occupancy-days) share â€” TIME-SLICE rule.
  // Mirrors EBReadingServiceImpl.splitApproximateWithFrozen.
  //
  //  â€¢ Every tenant who left on/before this check-out date makes a slice
  //    boundary on their own check-out day (this tenant too).
  //  â€¢ APPROX_FLAT ONLY: every tenant who joined mid-month (on or before
  //    this check-out date) also makes a slice boundary on their check-in
  //    day. The cost used before the joiner arrived is settled at that
  //    boundary and the joiner pays none of it.
  //  â€¢ Cost settled at a boundary:
  //      APPROX_ROOM / APPROX_FLAT -> (reading at boundary - window start) x rate
  //            (check-out boundary: the leaver's checkout reading;
  //             join boundary:      the joiner's join reading)
  //      FIXED_ROOM  / FIXED_FLAT  -> fixed amount x dayOfMonth / daysInMonth
  //  â€¢ Slice cost = cost at this boundary - cost at the previous boundary.
  //    It is shared only by the tenants PRESENT in that slice, in
  //    proportion to the days each was present in the slice.
  //  â€¢ A slice with nobody in it carries its cost into the next slice.
  //  â€¢ This tenant's share = the sum of his part of every slice up to his
  //    own check-out day. Nothing after that day can change it.
  // Month = the month of the chosen Check-Out Date.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const calculateApproximateShare = (): {
    share: number;
    total: number;
    myDays: number;
    breakdown: string;
    monthLabel: string;
  } | null => {
    if (!isApproximate || !selectedTenant) return null;

    const checkOut   = parseLocalDate(checkOutDate) ?? new Date();
    const y          = checkOut.getFullYear();
    const m          = checkOut.getMonth();
    const monthStart = new Date(y, m, 1);
    const monthEnd   = new Date(y, m + 1, 0);
    const monthLen   = monthEnd.getDate();
    const monthLabel = `${MONTHS[m] ?? m + 1} ${y}`;
    const selectedId = Number(selectedTenant.id);

    const pool = (isFlatScope ? flatTenants : roomOnlyTenants)
      // DAILY-stay tenants are not part of the monthly EB split.
      .filter((t) => t.tenantStay !== "DAILY");

    // The tenant being checked out is always in the pool.
    const pooled = pool.some((t) => Number(t.id) === selectedId)
      ? pool
      : [...pool, selectedTenant];

    // Same rule as the backend's sanitizedCheckoutReading().
    const validCheckoutReading = (t: Tenant): number | null => {
      const co = Number((t as any).checkoutReading);
      const join = Number(t.joinReading);
      if (!Number.isFinite(co) || co <= 0) return null;
      if (Number.isFinite(join) && join > 0 && co <= join) return null;
      return co;
    };

    const rate = approxRateApplied;

    type Person = {
      isSelected: boolean;
      checkIn: Date | null;
      out: Date | null;            // effective check-out date (null = still there)
      boundaryCost: number | null; // cost settled on their check-out day
      joinDay: number | null;      // day-of-month of a mid-month join boundary
      joinCost: number | null;     // cost settled on that join day
    };

    const people: Person[] = pooled.map((t) => {
      const isSelected = Number(t.id) === selectedId;
      const checkIn = parseLocalDate(t.checkInDate as any);
      const out = isSelected
        ? checkOut
        : t.status === "Checked_Out"
          ? parseLocalDate((t as any).checkOutDate)
          : null;

      let boundaryCost: number | null = null;
      const insideWindow =
        out != null &&
        out.getTime() >= monthStart.getTime() &&
        out.getTime() <= checkOut.getTime();

      if (insideWindow && out) {
        if (isFixedMode) {
          boundaryCost = (fixedApplied * out.getDate()) / monthLen;
        } else if (isSelected) {
          boundaryCost = hasFinalReading ? approxUnits * rate : 0;
        } else {
          const co = validCheckoutReading(t);
          // A leaver with no usable checkout reading is NOT frozen by the
          // backend in rate mode, so it makes no boundary.
          boundaryCost =
            co != null ? Math.max(co - approxWindowStart, 0) * rate : null;
        }
      }

      // Join boundary (APPROX_FLAT only): a tenant who checked in AFTER the
      // 1st of this month and on/before the check-out date. The joiner is
      // not present on the check-in day itself, so the slice that ends on
      // that day is shared only by the people who were already there.
      let joinDay: number | null = null;
      let joinCost: number | null = null;
      if (
        isApproxFlat &&
        hasFinalReading &&
        checkIn != null &&
        checkIn.getTime() > monthStart.getTime() &&
        checkIn.getTime() <= checkOut.getTime()
      ) {
        const jr = Number(t.joinReading);
        if (Number.isFinite(jr) && jr > 0) {
          joinDay = checkIn.getDate();
          joinCost = Math.max(jr - approxWindowStart, 0) * rate;
        }
      }

      return { isSelected, checkIn, out, boundaryCost, joinDay, joinCost };
    });

    const total = isFixedMode
      ? fixedApplied
      : hasFinalReading
        ? approxUnits * rate
        : 0;

    const myDays = occupancyDaysInMonth(
      parseLocalDate(selectedTenant.checkInDate as any),
      checkOut,
      monthStart,
      monthEnd
    );

    if (!isFixedMode && !hasFinalReading) {
      return { share: 0, total, myDays, breakdown: "", monthLabel };
    }

    // Was this person counted as present on day-of-month `day`?
    // Check-in day NOT counted (unless already there on the 1st);
    // check-out day IS counted.
    const presentOn = (p: Person, day: number): boolean => {
      const d = new Date(y, m, day).getTime();
      const alreadyThere = !p.checkIn || p.checkIn.getTime() <= monthStart.getTime();
      const there = alreadyThere || (p.checkIn as Date).getTime() < d;
      if (!there) return false;
      return !p.out || d <= p.out.getTime();
    };

    // Boundaries: day -> cost settled by then (max if several land on the
    // same day). Check-out days always; join days in APPROX_FLAT only.
    const cumAt = new Map<number, number>();
    people.forEach((p) => {
      if (p.out && p.boundaryCost != null) {
        const day = p.out.getDate();
        cumAt.set(day, Math.max(cumAt.get(day) ?? 0, p.boundaryCost));
      }
      if (p.joinDay != null && p.joinCost != null) {
        cumAt.set(p.joinDay, Math.max(cumAt.get(p.joinDay) ?? 0, p.joinCost));
      }
    });
    const boundaryDays = Array.from(cumAt.keys()).sort((a, b) => a - b);
    const selectedIdx = people.findIndex((p) => p.isSelected);

    let share = 0;
    let carry = 0;
    let fromDay = 1;
    let prevCum = 0;
    const parts: string[] = [];

    boundaryDays.forEach((toDay) => {
      const cum = Math.max(cumAt.get(toDay) ?? 0, prevCum);   // never goes backwards
      const cost = cum - prevCum + carry;

      const days = people.map((p) => {
        let n = 0;
        for (let d = fromDay; d <= toDay; d++) if (presentOn(p, d)) n++;
        return n;
      });
      const sum = days.reduce((a, b) => a + b, 0);

      if (cost > 0 && sum > 0) {
        const mine = days[selectedIdx];
        if (mine > 0) {
          share += (cost * mine) / sum;
          parts.push(`â‚¹${Math.round(cost).toLocaleString()}Ã—${mine}/${sum}`);
        }
        carry = 0;
      } else {
        carry = cost > 0 ? cost : 0;   // vacant slice -> carry forward
      }

      fromDay = toDay + 1;
      prevCum = cum;
    });

    return { share, total, myDays, breakdown: parts.join(" + "), monthLabel };
  };

  return { calculateProportionalEBShare, calculateAcShare, calculateApproximateShare };
}
