import { useMemo } from "react";
import type { Rent, Tenant } from "@/lib/types";
import type { RentRow } from "@/components/rent/rentTypes";

export function useRentRowData(context: Record<string, any>): RentRow[] {
  const {
    filteredBills,
    ebBills,
    rooms,
    roomById,
    roomByNumber,
    tenants,
    tenantMap,
    tenantsByRoomId,
    tenantsByFlatId,
    rentsByTenant,
    selectedBranch,
    selectedRoom,
    month,
    year,
    nextMonth,
    nextYear,
    isFuturePeriod,
    isCurrentPeriod,
    rents,
    deferredSearch,
    tenantNameMap,
    tenantRentMap,
    tenantPendingMap,
    pendingDamageMap,
    dueConfigByBranch,
    allEBReadings,
    calculateInformationalShare,
    informationalByTenant,
    resolveInformationalAmount,
    resolveRoom,
    getRoomById,
    getRoomObj,
    getRentStatus,
    normalizeStatus,
    checkedInAfterMonth,
    BILL_EB_BEFORE_CHECKIN,
    isDailyTenant,
    computeDailyAdvance,
    tenantPhoneMap,
    resolveTenantName,
    NO_DUE_RESULT,
    resolveTenantRent,
    resolveTenantEB,
    resolveTenantDue,
    getCheckInFees,
    splitCheckInPending,
    getAvailableCredit,
    computePreviousPending,
    previousMonthsLabel,
    monthHasReading,
    getOccupants,
    isCheckInMonth,
    role,
    branchId,
  } = context;
  return useMemo((): RentRow[] => {
    if (isFuturePeriod) return [];

    const q = deferredSearch.toLowerCase();
    const mergedInformationalTenantIds = new Set<number>();

    const ebRows: RentRow[] = filteredBills
      .map((bill): RentRow | null => {
      const b = bill as any;

      if (b.tenantId == null) return null;

      let room = resolveRoom(bill.roomNumber);
      if (!room && b.tenantId) {
        const tenant = tenantMap.get(Number(b.tenantId));
        if (tenant) room = getRoomById(tenant.roomId);
      }

      const tenant = tenantMap.get(Number(b.tenantId));
      const rentRecord = getRentStatus(
        b.tenantId,
        bill.roomNumber,
        room?.id
      );

      // Month is BEFORE the tenant's check-in month: normally no row. If an EB
      // bill exists for him anyway, keep an EB-only row (rent 0, no due).
      const preCheckIn = checkedInAfterMonth(tenant?.checkInDate, month, year);
      if (!rentRecord && preCheckIn && !(BILL_EB_BEFORE_CHECKIN && Number(b.amount ?? 0) > 0)) {
        return null;
      }

      // Whole rupees: EB (units × rate) can carry paise, the page never does.
      const liveEB = Math.round(b.amount ?? 0);

      if (tenant && isDailyTenant(tenant) && !rentRecord) {
        const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
        const ebBalance = Math.round(advanceEB - liveEB);
        const additionalEBDue = ebBalance < 0 ? -ebBalance : 0;
        const displayDamage = Math.round(pendingDamageMap.get(Number(b.tenantId)) ?? 0);
        const totalPaidAtCheckIn = Math.round(tenant.totalAmount ?? advanceRent + advanceEB);

        const flatNumber =
          bill.flatNumber ||
          (() => {
            if (!room?.flatId) return "";
            const flatBill = ebBills.find(
              (eb) => eb.flatNumber && resolveRoom(eb.roomNumber)?.flatId === room!.flatId
            );
            return flatBill?.flatNumber ?? String(room.flatId);
          })();

        return {
          tenantId:      b.tenantId,
          tenantName:    b.tenantName ?? resolveTenantName(Number(b.tenantId)),
          tenantPhone:   tenantPhoneMap.get(Number(b.tenantId)) ?? "",
          roomNumber:    room?.roomNumber ?? bill.roomNumber,
          flatNumber,
          // Daily rent only (days x per-day). The advance EB is billed in TOTAL
          // as max(advance EB, actual EB) so TOTAL matches what was collected.
          rentPerBed:    Math.round(advanceRent),
          displayEB:     liveEB,
          damageAmount:  displayDamage,
          total:         Math.round(advanceRent) + Math.max(liveEB, Math.round(advanceEB)) + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          paid:          totalPaidAtCheckIn,
          previousPending: 0,
          currentPending:  additionalEBDue + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          pending:         additionalEBDue + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          tenantPending:   tenantPendingMap.get(Number(b.tenantId)) ?? 0,
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          liveEB,
          paymentStatus:   undefined,
          isDaily:         true,
          advanceEB,
          ebBalance,
        };
      }

      const rentPerBed = resolveTenantRent(Number(b.tenantId), room);

      const recordTotal  = rentRecord ? Math.round(Number(rentRecord.totalAmount  || 0)) : 0;
      const recordRent   = rentRecord ? Math.round(Number(rentRecord.rentAmount   || 0)) : rentPerBed;
      const recordEB     = rentRecord ? Math.round(Number(rentRecord.ebAmount     || 0)) : liveEB;
      const recordDamage = rentRecord ? Math.round(Number((rentRecord as any).damageAmount || 0)) : 0;

      const isPaid = normalizeStatus(rentRecord?.paymentStatus) === "PAID";

      let displayEB = rentRecord ? (isPaid ? recordEB : liveEB) : liveEB;

      const infoReading = informationalByTenant.get(Number(b.tenantId));
      if (infoReading && !isPaid) {
        const resolved = resolveTenantEB(tenant, room, displayEB, infoReading, Number(b.tenantId));
        displayEB = resolved.eb;
        if (resolved.usedInfo) mergedInformationalTenantIds.add(Number(b.tenantId));
      }
      displayEB = Math.round(displayEB);

      const displayRent   = rentRecord ? recordRent   : rentPerBed;
      const due =
        preCheckIn && !rentRecord
          ? NO_DUE_RESULT
          : resolveTenantDue(Number(b.tenantId), room, rentRecord);
      const dueAmt = Math.round(due.dueAmount);
      const displayDamage = rentRecord
        ? recordDamage
        : Math.round(pendingDamageMap.get(Number(b.tenantId)) ?? 0);

      const rawTenantPending = tenantPendingMap.get(Number(b.tenantId)) ?? 0;

      // Not generated yet + this is the tenant's own check-in month (current OR
      // past period).
      const showFullCheckInPending =
        !rentRecord &&
        !!tenant &&
        !isDailyTenant(tenant) &&
        isCheckInMonth(tenant.checkInDate, month, year);

      // Advance + registration: taken from the generated record, or previewed
      // from the tenant while the rent is not generated yet.
      const previewFees = showFullCheckInPending
        ? getCheckInFees(tenant)
        : { advance: 0, regFees: 0 };
      const recordAdvance = rentRecord
        ? Math.round(Number(rentRecord.advanceAmount || 0))
        : previewFees.advance;
      const recordReg = rentRecord
        ? Math.round(Number(rentRecord.registrationFeeAmount || 0))
        : previewFees.regFees;

      // What the tenant owed at check-in = advance + registration + rent.
      // Tenant.pendingAmount is the unpaid part of it; the rest was paid.
      const previewCharges = showFullCheckInPending
        ? previewFees.advance + previewFees.regFees + rentPerBed
        : 0;

      const { extraPending, rentCredit } = rentRecord
        ? { extraPending: rawTenantPending, rentCredit: 0 }
        : showFullCheckInPending
        ? {
            extraPending: Math.max(0, rawTenantPending - previewCharges),
            rentCredit:   Math.max(0, previewCharges - rawTenantPending),
          }
        : splitCheckInPending(Number(b.tenantId), displayRent);
      const tenantPendingAmt = Math.round(extraPending);
      const checkInRentPending = rentRecord
        ? 0
        : Math.max(0, Math.round(rawTenantPending - extraPending));

      // Old Pending AMT that was collected together with this rent (combined payment).
      // Tenant.pendingAmount is already 0 by then, so without this the row would show
      // Total 8,429 even though 8,775 was paid.
      const pendingPaid = rentRecord
        ? Math.round(Number((rentRecord as any).pendingAmtPaid || 0))
        : 0;

      // Generated + PAID: the record total already includes advance + registration.
      // Otherwise rebuild it from the parts and add advance + registration.
      const displayTotal = (rentRecord
        ? (isPaid
            ? recordTotal
            : displayRent + displayEB + displayDamage + dueAmt + recordAdvance + recordReg)
        : rentPerBed + displayEB + displayDamage + dueAmt + recordAdvance + recordReg) +
        tenantPendingAmt + pendingPaid;

      // Credit from an EARLIER overpayment. A generated bill already carries it
      // inside paidAmount; a bill that is not generated yet gets a preview here.
      const creditPreview = rentRecord
        ? 0
        : Math.min(
            getAvailableCredit(Number(b.tenantId)),
            Math.max(0, displayTotal - Math.round(rentCredit))
          );

      const currentPaid   = rentRecord
        ? Math.round(Number(rentRecord.paidAmount || 0)) + pendingPaid
        : Math.round(rentCredit) + creditPreview;
      const currentStatus = normalizeStatus(rentRecord?.paymentStatus);

      const currentPending = rentRecord
        ? currentStatus === "PAID"
          ? tenantPendingAmt
          : currentStatus === "PARTIAL"
          ? displayTotal - currentPaid
          : displayTotal - pendingPaid
        : Math.max(0, displayTotal - Math.round(rentCredit) - creditPreview);

      const { previousPending, prevUnpaidRents } =
        computePreviousPending(Number(b.tenantId), month, year);

      const flatNumber =
        bill.flatNumber ||
        (() => {
          if (!room?.flatId) return "";
          const flatBill = ebBills.find(
            (eb) => eb.flatNumber && resolveRoom(eb.roomNumber)?.flatId === room!.flatId
          );
          return flatBill?.flatNumber ?? String(room.flatId);
        })();

      const ebCarryNote =
        !rentRecord && Number(b.carriedAmount ?? 0) > 0
          ? `incl. ${b.carriedLabel}: ₹${new Intl.NumberFormat("en-IN").format(Math.round(Number(b.carriedAmount)))}`
          : undefined;

      return {
        tenantId:      b.tenantId,
        tenantName:    b.tenantName ?? resolveTenantName(Number(b.tenantId)),
        tenantPhone:   tenantPhoneMap.get(Number(b.tenantId)) ?? "",
        roomNumber:    room?.roomNumber ?? bill.roomNumber,
        flatNumber,
        rentPerBed:    displayRent,
        displayEB,
        noEbReading:   !!b.noEbReading,
        ebCarryNote,
        damageAmount:  displayDamage,
        dueAmount:     dueAmt,
        dueDays:       due.dueDays,
        duePerDay:     due.perDay,
        total:         displayTotal,
        paid:          currentPaid,
        previousPending,
        previousLabel: previousMonthsLabel(prevUnpaidRents),
        currentPending,
        pending:       previousPending + currentPending,
        tenantPending: tenantPendingAmt,
        pendingPaid,
        checkInRentPending,
        advanceAmount:         recordAdvance,
        registrationFeeAmount: recordReg,
        creditApplied: Math.round(Number((rentRecord as any)?.creditApplied ?? 0)),
        creditPreview,
        excessAmount:  Math.round(Number((rentRecord as any)?.excessAmount ?? 0)),
        rentRecord,
        unitId:        room?.unitId,
        amount:        displayEB,
        paymentStatus: rentRecord?.paymentStatus,
      };
      })
      .filter((r): r is RentRow => r !== null);

    const ebTenantRoomKeys = new Set(
      filteredBills.map((b) => {
        const bAny = b as any;
        let room = resolveRoom(b.roomNumber);
        if (!room && bAny.tenantId) {
          const tenant = tenantMap.get(Number(bAny.tenantId));
          if (tenant) room = getRoomById(tenant.roomId);
        }
        return `${bAny.tenantId}-${room?.id ?? b.roomNumber}`;
      })
    );

    const currentMonthRentMap = new Map<string, Rent>();
    rents.forEach((r) => {
      if (Number(r.rentMonth) !== month || Number(r.rentYear) !== year) return;
      const key      = `${r.tenantId}-${r.roomId}`;
      const existing = currentMonthRentMap.get(key);
      if (!existing) {
        currentMonthRentMap.set(key, r);
      } else {
        const es = normalizeStatus(existing.paymentStatus);
        const ns = normalizeStatus(r.paymentStatus);
        if (
          ns === "PAID" ||
          (ns === "PARTIAL" && es === "PENDING") ||
          (ns === "PARTIAL" &&
            es === "PARTIAL" &&
            Number(r.paidAmount || 0) > Number(existing.paidAmount || 0))
        ) {
          currentMonthRentMap.set(key, r);
        }
      }
    });

    const orphanRows: RentRow[] = Array.from(currentMonthRentMap.values())
      .filter((r) => {
        const key = `${r.tenantId}-${r.roomId}`;
        if (ebTenantRoomKeys.has(key)) return false;

        if (!tenantMap.has(Number(r.tenantId))) return false;

        if (role !== "ADMIN" && branchId) {
          const room = getRoomById(r.roomId);
          if (!room || String(room.unitId) !== String(branchId)) return false;
        }
        return true;
      })
      .filter((r) => {
        const room         = getRoomById(r.roomId);
        const resolvedName = resolveTenantName(Number(r.tenantId));
        const searchStr    = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        return searchStr.includes(q);
      })
      .map((r) => {
        const room        = getRoomById(r.roomId);
        const recordTotal  = Math.round(Number(r.totalAmount || 0));
        const recordRent   = Math.round(Number(r.rentAmount  || 0));
        const recordEB     = Math.round(Number(r.ebAmount    || 0));
        const recordDamage = Math.round(Number((r as any).damageAmount || 0));
        const currentPaid  = Math.round(Number(r.paidAmount  || 0));
        const status       = normalizeStatus(r.paymentStatus);

        const orphanTenantPending = tenantPendingMap.get(Number(r.tenantId)) ?? 0;
        const orphanPendingPaid   = Math.round(Number((r as any).pendingAmtPaid || 0));
        const currentPending =
          (status === "PAID"
            ? 0
            : status === "PARTIAL"
            ? recordTotal - currentPaid
            : recordTotal) + orphanTenantPending;

        const { previousPending, prevUnpaidRents } = computePreviousPending(
          Number(r.tenantId),
          month,
          year
        );

        return {
          tenantId:        Number(r.tenantId),
          tenantName:      resolveTenantName(Number(r.tenantId)),
          tenantPhone:     tenantPhoneMap.get(Number(r.tenantId)) ?? "",
          roomNumber:      room?.roomNumber ?? String(r.roomId),
          flatNumber:      (room as any)?.flatNumber ?? "-",
          displayEB:       recordEB,
          noEbReading:     recordEB === 0 && !monthHasReading(room, r.roomId),
          rentPerBed:      recordRent,
          damageAmount:    recordDamage,
          dueAmount:       Math.round(Number(r.dueAmount ?? 0)),
          dueDays:         Number(r.dueDays ?? 0),
          duePerDay:       Number(r.duePerDay ?? 0),
          total:           recordTotal + orphanTenantPending + orphanPendingPaid,
          paid:            currentPaid + orphanPendingPaid,
          previousPending,
          previousLabel:   previousMonthsLabel(prevUnpaidRents),
          currentPending,
          pending:         previousPending + currentPending,
          tenantPending:   tenantPendingMap.get(Number(r.tenantId)) ?? 0,
          pendingPaid:     orphanPendingPaid,
          advanceAmount:         Math.round(Number(r.advanceAmount || 0)),
          registrationFeeAmount: Math.round(Number(r.registrationFeeAmount || 0)),
          creditApplied:   Math.round(Number((r as any).creditApplied ?? 0)),
          excessAmount:    Math.round(Number((r as any).excessAmount ?? 0)),
          rentRecord:      r,
          unitId:          room?.unitId,
          amount:          recordEB,
          paymentStatus:   r.paymentStatus,
        };
      });

    const informationalRows: RentRow[] = Array.from(informationalByTenant.entries())
      .map(([tenantIdRaw, r]) => {
        const tenantId = Number(tenantIdRaw);
        if (mergedInformationalTenantIds.has(tenantId)) return null;

        const tenant   = tenantMap.get(tenantId);

        if (!tenant || !isDailyTenant(tenant)) return null;

        const room =
          (r.roomId != null ? getRoomById(r.roomId) : undefined) ??
          (tenant.roomId != null ? getRoomById(tenant.roomId) : undefined);

        if (role !== "ADMIN" && branchId && (!room || String(room.unitId) !== String(branchId))) {
          return null;
        }

        const resolvedName = resolveTenantName(tenantId);
        const searchStr = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const prevReading = Number(r.previousReading ?? 0);
        const currReading = Number(r.currentReading ?? 0);
        const rate = Number(r.ebRate ?? 0) || 13;

        const occupants = getOccupants(room, r.roomId);

        const storedUnits  = Number(r.unitsConsumed ?? 0);
        const storedAmount = Number(r.ebAmount ?? 0);

        let grossAmount = storedAmount;
        if (!storedUnits && !storedAmount) {
          const computed = calculateInformationalShare(
            tenantId, prevReading, currReading, rate, occupants
          );
          grossAmount = computed.amount;
        }
        grossAmount = Math.round(grossAmount);

        const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
        const ebBalance = Math.round(advanceEB - grossAmount);
        const additionalEBDue = ebBalance < 0 ? -ebBalance : 0;
        const displayDamage = Math.round(pendingDamageMap.get(tenantId) ?? 0);
        const totalPaidAtCheckIn = Math.round(tenant.totalAmount ?? advanceRent + advanceEB);

        const flatNumber =
          (room as any)?.flatNumber ??
          (room?.flatId ? String(room.flatId) : "");

        return {
          tenantId,
          tenantName:    resolvedName,
          tenantPhone:   tenantPhoneMap.get(tenantId) ?? "",
          roomNumber:    room?.roomNumber ?? "—",
          flatNumber,
          // Daily rent only; EB is billed as max(advance EB, actual EB) in TOTAL.
          rentPerBed:    Math.round(advanceRent),
          displayEB:     grossAmount,
          damageAmount:  displayDamage,
          total:         Math.round(advanceRent) + Math.max(grossAmount, Math.round(advanceEB)) + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          paid:          totalPaidAtCheckIn,
          previousPending: 0,
          currentPending:  additionalEBDue + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          pending:         additionalEBDue + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          tenantPending:   tenantPendingMap.get(tenantId) ?? 0,
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          grossAmount,
          paymentStatus:   undefined,
          isDaily:         true,
          advanceEB,
          ebBalance,
          fromInformationalReading: true,
        } as RentRow;
      })
      .filter((r): r is RentRow => r !== null);

    const coveredTenantIds = new Set<number>([
      ...ebRows.map((r) => r.tenantId),
      ...orphanRows.map((r) => r.tenantId),
      ...informationalRows.map((r) => r.tenantId),
    ]);

    const damageOnlyRows: RentRow[] = Array.from(pendingDamageMap.entries())
      .filter(
        ([tenantId, amount]) =>
          amount > 0 &&
          !coveredTenantIds.has(Number(tenantId)) &&
          tenantMap.has(Number(tenantId))
      )
      .map(([tenantId]) => {
        const tenant = tenantMap.get(Number(tenantId));
        if (!tenant) return null;

        const room   = getRoomById(tenant.roomId);

        if (role !== "ADMIN" && branchId && (!room || String(room.unitId) !== String(branchId))) {
          return null;
        }

        const resolvedName = resolveTenantName(Number(tenantId));
        const searchStr = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const damageAmount = Math.round(pendingDamageMap.get(Number(tenantId)) ?? 0);
        const rentPerBed = tenant && isDailyTenant(tenant)
          ? Math.round(tenant.totalAmount ?? (() => {
              const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
              return advanceRent + advanceEB;
            })())
          : resolveTenantRent(Number(tenantId), room);

        const { extraPending, rentCredit } = splitCheckInPending(Number(tenantId), rentPerBed);
        const damageOnlyTotal   = rentPerBed + damageAmount + Math.round(extraPending);
        const damageOnlyPending = Math.max(0, damageOnlyTotal - Math.round(rentCredit));

        return {
          tenantId:      Number(tenantId),
          tenantName:    resolvedName,
          tenantPhone:   tenantPhoneMap.get(Number(tenantId)) ?? "",
          roomNumber:    room?.roomNumber ?? "—",
          flatNumber:    (room as any)?.flatNumber ?? "-",
          displayEB:     0,
          rentPerBed,
          damageAmount,
          total:         damageOnlyTotal,
          paid:          Math.round(rentCredit),
          previousPending: 0,
          currentPending:  damageOnlyPending,
          pending:         damageOnlyPending,
          tenantPending:   Math.round(extraPending),
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          0,
          paymentStatus:   undefined,
        } as RentRow;
      })
      .filter((r): r is RentRow => r !== null);

    /* ── SAFETY NET: EVERY ACTIVE TENANT MUST HAVE A ROW ──
       Active tenants that the backend EB bill did not return (and that have no
       rent record / damage row yet) were missing from the page and the Excel
       (98 rows vs 105 active tenants). They are added here and billed WITHOUT EB
       (EB cell shows "—") until the EB bill returns a share for them.
       Daily tenants show their advance EB and are billed
       daily rent + advance EB, so TOTAL matches what was collected at check-in.
       A tenant is skipped only when the NEXT month's rent is already generated
       (it absorbed this month), matching the ebBills DEFER rule. */
    const coveredAfterDamage = new Set<number>([
      ...coveredTenantIds,
      ...damageOnlyRows.map((r) => r.tenantId),
    ]);

    const nextMonthBilledFor = (t: Tenant): boolean =>
      (rentsByTenant.get(Number(t.id)) ?? []).some(
        (r) => Number(r.rentMonth) === nextMonth && Number(r.rentYear) === nextYear
      );

    const missingActiveRows: RentRow[] = tenants
      .filter((t) => t.status === "Active" && !coveredAfterDamage.has(Number(t.id)))
      .map((t): RentRow | null => {
        const tid = Number(t.id);
        if (t.roomId == null) return null;

        const room = getRoomById(t.roomId);
        if (!room) return null;

        if (role !== "ADMIN" && branchId && String(room.unitId) !== String(branchId)) return null;
        if (checkedInAfterMonth(t.checkInDate, month, year)) return null;

        const daily = isDailyTenant(t);
        if (!daily && nextMonthBilledFor(t)) return null;

        const searchStr = `${t.name} ${room.roomNumber} ${(room as any)?.flatNumber ?? ""}`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const flatNumber =
          (room as any)?.flatNumber ?? (room.flatId ? String(room.flatId) : "");
        const displayDamage = Math.round(pendingDamageMap.get(tid) ?? 0);
        const rawPending = tenantPendingMap.get(tid) ?? 0;

        if (daily) {
          const { advanceRent, advanceEB } = computeDailyAdvance(t);
          const paidAtCheckIn = Math.round(t.totalAmount ?? advanceRent + advanceEB);
          const dailyRent = Math.round(advanceRent);
          const dailyEB   = Math.round(advanceEB);
          return {
            tenantId:      tid,
            tenantName:    t.name,
            tenantPhone:   t.phone ?? "",
            roomNumber:    room.roomNumber,
            flatNumber,
            rentPerBed:    dailyRent,                                           // e.g. 29 x 250 = 7,250
            displayEB:     dailyEB,                                             // advance EB, e.g. 250
            noEbReading:   true,
            damageAmount:  displayDamage,
            total:         dailyRent + dailyEB + displayDamage + rawPending,    // e.g. 7,500
            paid:          paidAtCheckIn,                                       // e.g. 7,500
            previousPending: 0,
            currentPending:  displayDamage + rawPending,
            pending:         displayDamage + rawPending,
            tenantPending:   rawPending,
            rentRecord:      undefined,
            unitId:          room.unitId,
            amount:          0,
            paymentStatus:   undefined,
            isDaily:         true,
            advanceEB,
            ebBalance:       0,
          };
        }

        const rent = resolveTenantRent(tid, room);
        const due = resolveTenantDue(tid, room, undefined);
        const dueAmt = Math.round(due.dueAmount);

        const showFullCheckInPending = isCheckInMonth(t.checkInDate, month, year);
        const fees = showFullCheckInPending ? getCheckInFees(t) : { advance: 0, regFees: 0 };
        const charges = showFullCheckInPending ? fees.advance + fees.regFees + rent : 0;

        const { extraPending, rentCredit } = showFullCheckInPending
          ? {
              extraPending: Math.max(0, rawPending - charges),
              rentCredit:   Math.max(0, charges - rawPending),
            }
          : splitCheckInPending(tid, rent);
        const tenantPendingAmt = Math.round(extraPending);
        const checkInRentPending = Math.max(0, Math.round(rawPending - extraPending));

        const total = rent + fees.advance + fees.regFees + displayDamage + dueAmt + tenantPendingAmt;

        // Credit from an earlier overpayment (preview; the bill is not generated yet).
        const creditPreview = Math.min(
          getAvailableCredit(tid),
          Math.max(0, total - Math.round(rentCredit))
        );
        const currentPending = Math.max(0, total - Math.round(rentCredit) - creditPreview);
        const { previousPending, prevUnpaidRents } = computePreviousPending(tid, month, year);

        return {
          tenantId:      tid,
          tenantName:    t.name,
          tenantPhone:   t.phone ?? "",
          roomNumber:    room.roomNumber,
          flatNumber,
          rentPerBed:    rent,
          displayEB:     0,
          noEbReading:   true,
          damageAmount:  displayDamage,
          dueAmount:     dueAmt,
          dueDays:       due.dueDays,
          duePerDay:     due.perDay,
          total,
          paid:          Math.round(rentCredit) + creditPreview,
          previousPending,
          previousLabel: previousMonthsLabel(prevUnpaidRents),
          currentPending,
          pending:       previousPending + currentPending,
          tenantPending: tenantPendingAmt,
          checkInRentPending,
          advanceAmount:         fees.advance,
          registrationFeeAmount: fees.regFees,
          creditPreview,
          rentRecord:    undefined,
          unitId:        room.unitId,
          amount:        0,
          paymentStatus: undefined,
        };
      })
      .filter((r): r is RentRow => r !== null);

    let allRows = [...ebRows, ...orphanRows, ...informationalRows, ...damageOnlyRows, ...missingActiveRows];

    if (selectedBranch !== "all") {
      allRows = allRows.filter((r) => String(r.unitId) === selectedBranch);
    }

    if (selectedRoom !== "all") {
      allRows = allRows.filter((r) => {
        const room = getRoomObj(r.roomNumber) ?? getRoomById(r.rentRecord?.roomId ?? "");
        return room ? String(room.id) === selectedRoom : false;
      });
    }

    allRows = [...allRows].sort((a, b) => {
      const ra = a.roomNumber && a.roomNumber !== "—" ? a.roomNumber : null;
      const rb = b.roomNumber && b.roomNumber !== "—" ? b.roomNumber : null;
      if (ra === null && rb === null) return a.tenantName.localeCompare(b.tenantName);
      if (ra === null) return 1;
      if (rb === null) return -1;

      const byRoom = ra.localeCompare(rb, undefined, { numeric: true, sensitivity: "base" });
      if (byRoom !== 0) return byRoom;

      return a.tenantName.localeCompare(b.tenantName, undefined, { sensitivity: "base" });
    });

    return allRows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filteredBills,
    ebBills,
    rooms,
    roomById,
    roomByNumber,
    tenants,
    tenantMap,
    tenantsByRoomId,
    tenantsByFlatId,
    rentsByTenant,
    selectedBranch,
    selectedRoom,
    month,
    year,
    nextMonth,
    nextYear,
    isFuturePeriod,
    isCurrentPeriod,
    rents,
    deferredSearch,
    tenantNameMap,
    tenantRentMap,
    tenantPendingMap,
    pendingDamageMap,
    dueConfigByBranch,
    allEBReadings,
    calculateInformationalShare,
    informationalByTenant,
    resolveInformationalAmount,
  ]);

}
