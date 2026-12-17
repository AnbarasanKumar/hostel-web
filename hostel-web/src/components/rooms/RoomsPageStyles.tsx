export default function RoomsPageStyles() {
  return (
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .rm-wrap { font-family: 'Inter', sans-serif; padding: 24px 32px; max-width: 1600px; margin: 0 auto; }

        .rm-layout { display: flex; flex-direction: column; gap: 24px; align-items: stretch; margin-top: 12px; }
        .rm-main { flex: 1; min-width: 0; }

        /* ── Branch dropdown (replaces the old horizontal branch strip) ── */
        .rm-branch-dropdown-wrap { position: relative; display: inline-block; }
        .rm-branch-dropdown-trigger {
          display: flex; align-items: center; justify-content: space-between; gap: 24px;
          min-width: 220px; padding: 0 14px; height: 40px; border-radius: 10px;
          border: 1px solid #e2e8f0; background: #fff; cursor: pointer;
          font-size: 13px; font-weight: 600; color: #0f172a; transition: border-color 0.15s;
        }
        .rm-branch-dropdown-trigger:hover { border-color: #cbd5e1; }
        .rm-branch-dropdown-trigger.disabled { cursor: not-allowed; opacity: 0.6; }
        .rm-branch-dropdown-trigger-left { display: flex; align-items: center; gap: 10px; }
        .rm-branch-dropdown-chevron { transition: transform 0.15s; color: #64748b; }
        .rm-branch-dropdown-chevron.open { transform: rotate(180deg); }

        .rm-branch-dropdown-menu {
          position: absolute; top: calc(100% + 6px); left: 0; z-index: 30;
          width: 300px; max-height: 340px; overflow-y: auto;
          background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
          box-shadow: 0 8px 24px rgba(15,23,42,0.12); padding: 6px;
        }
        .rm-branch-dropdown-search {
          display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0;
          border-radius: 8px; padding: 0 10px; height: 34px; margin-bottom: 6px; background: #fafafa;
        }
        .rm-branch-dropdown-search input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; }

        /* Items are real <button>s now (keyboard accessible); reset button chrome. */
        .rm-branch-dropdown-item {
          display: flex; align-items: center; gap: 8px; padding: 9px 10px; border-radius: 8px;
          font-size: 13px; font-weight: 500; color: #334155; cursor: pointer;
          width: 100%; border: none; background: transparent; text-align: left;
        }
        .rm-branch-dropdown-item:hover { background: #f8fafc; }
        .rm-branch-dropdown-item.active { background: #f3e8ff; color: #5200FF; font-weight: 600; }
        .rm-branch-dropdown-item.disabled { cursor: not-allowed; opacity: 0.5; }
        .rm-branch-dropdown-item .check-slot { width: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .rm-branch-dropdown-empty { padding: 12px 10px; font-size: 12.5px; color: #64748b; text-align: center; }

        .rm-main-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; gap: 12px; flex-wrap: wrap; }
        .rm-main-header-right { display: flex; align-items: center; gap: 12px; }
        .rm-btn-outline { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; transition: all 0.2s; }
        .rm-btn-outline:hover { background: #f8fafc; }
        .rm-btn-primary { display: flex; align-items: center; gap: 8px; background: #5200FF; border: none; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 600; color: #fff; cursor: pointer; transition: background 0.2s; }
        .rm-btn-primary:hover { background: #4200cc; }

        .rm-page-title { font-size: 20px; font-weight: 700; color: #0f172a; margin: 0; letter-spacing: -0.01em; }
        .rm-filters-row { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
        .rm-search-main { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 12px; height: 38px; background: #fff; width: 280px; }
        .rm-search-main input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; }
        .rm-filters-row .rm-branch-dropdown-trigger { height: 38px; min-width: 200px; }
        .rm-clear-btn { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: #475569; cursor: pointer; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; height: 38px; padding: 0 14px; transition: background 0.2s; }
        .rm-clear-btn:hover { background: #f8fafc; }

        .rm-table-container { background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.02); overflow: hidden; }
        .rm-table { width: 100%; border-collapse: collapse; min-width: 860px; }
        .rm-table th { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; padding: 16px 20px; text-align: left; border-bottom: 1px solid #f1f5f9; background: #fafafa; letter-spacing: 0.5px; }
        .rm-table td { padding: 16px 20px; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
        .rm-table tr:last-child td { border-bottom: none; }
        .rm-table tr:hover { background: #fdfcff; }

        .rm-col-number { font-size: 14px; font-weight: 600; color: #0f172a; }
        .rm-type-badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; }

        .rm-branch-name { font-size: 13px; font-weight: 600; color: #0f172a; }

        .rm-count { font-size: 14px; font-weight: 600; color: #0f172a; text-align: center; }

        /* Status badge text colours darkened for WCAG AA contrast (was 16a34a / f97316 / 3b82f6). */
        .rm-status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .rm-status-badge.occupied { color: #166534; background: #f0fdf4; border: 1px solid #bbf7d0; }
        .rm-status-badge.partially { color: #9a3412; background: #fff7ed; border: 1px solid #fed7aa; }
        .rm-status-badge.available { color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; }

        .rm-pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid #f1f5f9; background: #fff; flex-wrap: wrap; gap: 12px; }
        .rm-page-info { font-size: 13px; color: #64748b; }
        .rm-page-controls { display: flex; align-items: center; gap: 6px; }
        .rm-page-btn { min-width: 32px; height: 32px; padding: 0 8px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; }
        .rm-page-btn:hover:not(:disabled) { background: #f8fafc; }
        .rm-page-btn.active { background: #5200FF; color: #fff; border-color: #5200FF; }
        .rm-page-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .rm-page-ellipsis { min-width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; color: #64748b; }

        /* Mobile-only improvements: retain desktop presentation and all data logic. */
        .rm-table-scroll { max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .rm-table-scroll:focus-visible { outline: 2px solid #5200FF; outline-offset: -2px; }
        @media (max-width: 767px) {
          .rm-wrap { padding: 14px 10px 28px; width: 100%; max-width: 100%; }
          .rm-layout, .rm-main, .rm-table-container { width: 100%; min-width: 0; max-width: 100%; }
          .rm-layout { gap: 12px; margin-top: 0; }

          /* Header: title on the left, compact "Add Room" button on the right
             (same layout as the Branch page's "Add Branch" button). */
          .rm-main-header {
            display: flex !important; flex-direction: row !important;
            align-items: center !important; justify-content: space-between !important;
            flex-wrap: nowrap !important; gap: 10px; margin-bottom: 12px;
          }
          .rm-main-header .rm-page-title { font-size: 18px; flex: 1 1 auto; min-width: 0; }
          .rm-main-header .rm-main-header-right {
            display: flex !important; flex: 0 0 auto !important;
            width: auto !important; margin-left: auto; gap: 8px;
          }
          .rm-main-header .rm-main-header-right .rm-btn-primary {
            width: auto !important; flex: 0 0 auto !important;
            height: 34px; padding: 0 12px; font-size: 12px; gap: 6px;
            white-space: nowrap; border-radius: 8px;
          }

          .rm-branch-dropdown-wrap { display: block; width: 100%; min-width: 0; }
          .rm-branch-dropdown-trigger { width: 100%; min-width: 0; max-width: 100%; height: 40px; }
          .rm-branch-dropdown-trigger-left { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .rm-branch-dropdown-menu { width: 100%; max-width: 100%; }
          .rm-btn-outline { min-width: 0; height: 40px; padding: 0 14px; justify-content: center; font-size: 12px; white-space: nowrap; }
          .rm-filters-row { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; margin-bottom: 14px; }
          .rm-search-main { width: 100%; min-width: 0; grid-column: 1 / -1; height: 40px; }
          .rm-search-main input { min-width: 0; }
          .rm-filters-row .rm-branch-dropdown-wrap { grid-column: 1 / -1; }
          .rm-filters-row .rm-branch-dropdown-trigger { min-width: 0; height: 40px; }
          .rm-clear-btn { grid-column: 1 / -1; margin: 0; height: 40px; justify-content: center; }
          .rm-table-container { border-radius: 12px; }
          .rm-table { min-width: 900px; }
          .rm-table th, .rm-table td { padding: 12px 14px; }
          .rm-pagination { padding: 12px; gap: 10px; }
          .rm-page-info { font-size: 12px; }
          .rm-page-controls { margin-left: auto; max-width: 100%; flex-wrap: wrap; }
          .rm-dialog-landscape, .rm-dialog-landscape.rm-dialog-compact { width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important; max-height: 90dvh; overflow-y: auto; }
          .rm-dialog-grid, .rm-entry-fields { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
          .rm-dialog-grid > *, .rm-entry-fields > * { min-width: 0; }
          .rm-flat-pick { grid-template-columns: 1fr; gap: 12px; }
        }
        @media (max-width: 380px) {
          .rm-wrap { padding: 10px 7px 20px; }
          .rm-dialog-grid, .rm-entry-fields { grid-template-columns: 1fr; }
        }


        /* Landscape dialog layout for Add/Edit Room — widened so a
           3-column grid reads comfortably and fields never feel
           squeezed against the card edges. */
        .rm-dialog-landscape { max-width: 900px !important; width: 96vw; }
        .rm-dialog-landscape.rm-dialog-compact { max-width: 680px !important; }
        /* 2 x 2 grid: Room Number | Room Type, then Total Beds | Monthly Rent */
        .rm-dialog-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px 20px; }
        .rm-dialog-grid .rm-span-3 { grid-column: 1 / -1; }
        /* Flat dialog: each room is a card with the same 2 x 2 grid */
        .rm-entry-grid { display: flex; flex-direction: column; gap: 12px; }
        .rm-entry-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; }
        .rm-entry-head { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.3px; }
        .rm-entry-remove { height: 30px; width: 30px; display: flex; align-items: center; justify-content: center; border: 1px solid #fecaca; border-radius: 8px; background: #fff; cursor: pointer; }
        .rm-entry-remove:hover { background: #fef2f2; }
        @media (max-width: 520px) {
          .rm-dialog-grid { grid-template-columns: 1fr; }
          .rm-entry-fields { grid-template-columns: 1fr; }
        }

        /* Existing Flat | New Flat Number — two labelled fields side by side */
        .rm-flat-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
        .rm-flat-pick > :only-child { grid-column: 1 / -1; }
        @media (max-width: 520px) { .rm-flat-pick { grid-template-columns: 1fr; } }

        /* Existing-flat dropdown: each flat has its own edit / delete buttons */
        .rm-flat-dd { position: relative; }
        .rm-flat-trigger { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 40px; padding: 0 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; font-size: 14px; color: #0f172a; cursor: pointer; text-align: left; }
        .rm-flat-trigger .placeholder { color: #64748b; }
        .rm-flat-menu { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; max-height: 210px; overflow-y: auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,0.12); padding: 4px; }
        .rm-flat-row { display: flex; align-items: center; gap: 2px; border-radius: 8px; }
        .rm-flat-row:hover { background: #f8fafc; }
        .rm-flat-row.active { background: #f3e8ff; }
        .rm-flat-opt { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: none; background: transparent; font-size: 13.5px; font-weight: 500; color: #334155; cursor: pointer; text-align: left; }
        .rm-flat-row.active .rm-flat-opt { color: #5200FF; font-weight: 600; }
        .rm-flat-check { width: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .rm-flat-act { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: none; background: transparent; border-radius: 6px; cursor: pointer; flex-shrink: 0; }
        .rm-flat-act:hover:not(:disabled) { background: #e2e8f0; }
        .rm-flat-act.danger:hover:not(:disabled) { background: #fee2e2; }
        .rm-flat-act:disabled { opacity: 0.5; cursor: not-allowed; }
        .rm-flat-act.boxed { width: 40px; height: 40px; border: 1px solid #e2e8f0; background: #fff; border-radius: 8px; }

        /* Soften the selected/focus ring on selects & inputs inside the
           dialog so a chosen value (e.g. a picked Branch) reads as a
           normal filled field instead of a bright, full-width blue
           highlight competing with the label above it. */
        .rm-dialog-landscape button[role="combobox"],
        .rm-dialog-landscape input {
          border-color: #e2e8f0 !important;
          box-shadow: none !important;
        }
        .rm-dialog-landscape button[role="combobox"]:focus,
        .rm-dialog-landscape button[role="combobox"]:focus-visible,
        .rm-dialog-landscape input:focus,
        .rm-dialog-landscape input:focus-visible {
          border-color: #5200FF !important;
          box-shadow: 0 0 0 3px rgba(82,0,255,0.12) !important;
          outline: none !important;
        }
      `}</style>
  );
}
