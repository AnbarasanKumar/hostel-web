interface HostelAdminStylesProps {
  colors: Record<string, string>;
}

export default function HostelAdminStyles({ colors: C }: HostelAdminStylesProps) {
  return (
    <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .h-wrap { font-family: 'Inter', sans-serif; min-height: 100%; color: #0f172a; }
        .h-panel { background: #fff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 2px 8px rgba(0,0,0,0.02); overflow: hidden; }
        .h-panel-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
        .h-panel-title { font-size: 18px; font-weight: 700; }
        .h-panel-actions { display: flex; align-items: center; gap: 10px; }
        .h-btn-outline { height: 38px; display: flex; align-items: center; gap: 6px; padding: 0 16px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff; font-size: 13px; font-weight: 600; color: ${C.subtle}; cursor: pointer; transition: all 0.2s; font-family: inherit; }
        .h-btn-outline:hover { background: #f8fafc; border-color: #cbd5e1; }
        .h-btn-outline.active { background: #eff6ff; border-color: #bfdbfe; color: ${C.primaryHover}; }
        .h-btn-primary { height: 38px; display: flex; align-items: center; gap: 6px; padding: 0 16px; border-radius: 999px; background: ${C.primary}; font-size: 13px; font-weight: 600; color: #fff; cursor: pointer; transition: all 0.2s; border: none; font-family: inherit; }
        .h-btn-primary:hover { background: ${C.primaryHover}; }
        .h-btn-outline:focus-visible, .h-btn-primary:focus-visible, .h-action-btn:focus-visible,
        .h-page-btn:focus-visible, .h-clear-filters:focus-visible, .h-filter-select:focus-visible { outline: 2px solid ${C.primary}; outline-offset: 2px; }
        .h-filters { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; background: #fff; }
        .h-filter-group { display: flex; flex-direction: column; gap: 6px; }
        .h-search-box { flex: 1; min-width: 260px; height: 38px; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; display: flex; align-items: center; padding: 0 16px; gap: 8px; }
        .h-search-box input { border: none; outline: none; width: 100%; font-size: 13px; font-family: inherit; color: #0f172a; }
        .h-search-box input::placeholder { color: ${C.muted}; }
        .h-filter-select { height: 38px; border: 1px solid #e2e8f0; border-radius: 999px; background: #fff; padding: 0 16px; font-size: 13px; font-weight: 500; color: ${C.subtle}; display: flex; align-items: center; justify-content: space-between; gap: 16px; cursor: pointer; min-width: 130px; }
        .h-filter-label { font-size: 10px; color: ${C.muted}; text-transform: uppercase; font-weight: 700; margin-left: 2px; }
        .h-clear-filters { height: 38px; display: flex; align-items: center; gap: 6px; padding: 0 16px; font-size: 13px; font-weight: 600; color: ${C.subtle}; background: transparent; border: none; cursor: pointer; font-family: inherit; }
        .h-clear-filters:hover { color: #0f172a; }
        .h-table-wrap { width: 100%; overflow-x: auto; }
        .h-table { width: 100%; border-collapse: collapse; table-layout: auto; }
        /* Fit the whole list on screen: no horizontal scroll at normal widths */
        .h-table th, .h-table td { padding-left: 10px; padding-right: 10px; }
        .h-table th:first-child, .h-table td:first-child { padding-left: 20px; }
        .h-table th:last-child, .h-table td:last-child { padding-right: 20px; }
        .h-table th:nth-child(1), .h-table td:nth-child(1) { width: 26%; }
        .h-table th:nth-child(2), .h-table td:nth-child(2) { white-space: nowrap; }
        .h-table th:nth-child(3), .h-table td:nth-child(3) { width: 20%; overflow-wrap: anywhere; }
        .h-table th:nth-child(4), .h-table td:nth-child(4) { white-space: nowrap; }
        .h-table th:nth-child(5), .h-table td:nth-child(5) { white-space: nowrap; }
        .h-table th:nth-child(6), .h-table td:nth-child(6) { white-space: nowrap; width: 1%; }
        .h-table th { font-size: 10.5px; letter-spacing: 0.3px; }
        .h-cell-hostel { gap: 10px; }
        .h-table th { padding: 14px 16px; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: ${C.subtle}; border-bottom: 1px solid #e2e8f0; background: #fff; }
        .h-table td { padding: 16px 16px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        .h-table tr:last-child td { border-bottom: none; }
        .h-table tr:hover td { background: #f8fafc; }
        .h-cell-hostel { display: flex; align-items: center; gap: 14px; }
        .h-cell-icon { width: 40px; height: 40px; border-radius: 50%; background: #eff6ff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .h-cell-name { font-weight: 600; color: #0f172a; font-size: 14px; margin-bottom: 2px; }
        .h-cell-sub { font-size: 12px; color: ${C.muted}; }
        .h-cell-tenants { display: flex; align-items: center; gap: 8px; font-weight: 500; font-size: 13px; }
        .h-actions { display: flex; align-items: center; gap: 6px; }
        .h-action-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid #e2e8f0; background: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; color: ${C.subtle}; transition: all 0.2s; padding: 0; }
        .h-action-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
        .h-action-btn:hover { background: #f1f5f9; border-color: #cbd5e1; color: #0f172a; }
        .h-action-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .h-pagination { padding: 16px 24px; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; background: #fff; border-radius: 0 0 16px 16px; }
        .h-page-info { font-size: 13px; color: ${C.subtle}; }
        .h-page-info strong { color: #0f172a; }
        .h-page-controls { display: flex; align-items: center; gap: 8px; }
        .h-page-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid #e2e8f0; background: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 13px; font-weight: 500; color: ${C.subtle}; transition: all 0.2s; padding: 0; }
        .h-page-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
        .h-page-btn:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; }
        .h-page-btn:disabled { cursor: not-allowed; }
        .h-page-btn.active { background: #eef2ff; color: #4338ca; border-color: #c7d2fe; font-weight: 600; }
        .h-page-btn[style*="auto"] { border-radius: 999px; }
        .h-view-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        .h-view-label { font-size: 12px; color: ${C.muted}; font-weight: 600; }
        .h-view-value { font-size: 13px; color: #0f172a; font-weight: 500; }
        .h-view-value.price { color: ${C.success}; font-weight: 700; }
        .h-view-doc-link { font-size: 13px; font-weight: 600; color: ${C.primary}; display: flex; align-items: center; gap: 4px; cursor: pointer; text-decoration: none; }
        .h-view-doc-link:hover { text-decoration: underline; }

        /* Modal Rounded & Landscape Layout Styles. */
        .h-modal-rounded {
          border-radius: 20px !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;
          max-height: 92vh;
          /* Hide the scrollbar so it no longer cuts into the rounded right corners.
             The modal still scrolls with the mouse wheel / trackpad / touch. */
          scrollbar-width: none;          /* Firefox */
          -ms-overflow-style: none;       /* old Edge / IE */
        }
        .h-modal-rounded::-webkit-scrollbar {
          display: none;                  /* Chrome, Brave, Edge, Safari */
          width: 0;
          height: 0;
        }

        .h-landscape-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
          margin-top: 6px;
        }

        .h-form-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .h-card-header {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #334155;
          padding-bottom: 6px;
          border-bottom: 1px solid #e2e8f0;
        }

        .h-card-inputs {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }

        .h-card-inputs .h-full {
          grid-column: span 2;
        }

        .h-card-inputs input,
        .h-card-inputs button[role="combobox"] {
          border-radius: 999px !important;
          background: #ffffff !important;
          height: 34px !important;
          font-size: 12.5px !important;
        }

        @media (max-width: 768px) {
          .h-landscape-grid {
            grid-template-columns: 1fr;
          }
        }

        .h-landscape-grid-compact {
          gap: 12px;
        }

        .h-form-card-compact {
          padding: 10px;
          gap: 6px;
        }

        .h-form-card-compact .h-card-inputs {
          gap: 6px;
        }

        .h-form-card-compact .h-card-header {
          padding-bottom: 5px;
        }

        @media (max-width: 768px) {
          .h-landscape-grid-compact {
            grid-template-columns: 1fr;
          }
        }

        /* ---- Two-page form: step indicator ---- */
        .h-steps {
          list-style: none;
          margin: 4px 0 6px;
          padding: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .h-step-item { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
        .h-step-item:last-child { flex: 0 1 auto; }
        .h-step {
          display: flex; align-items: center; gap: 10px;
          background: transparent; border: none; padding: 0;
          font-family: inherit; text-align: left; min-width: 0;
          cursor: default;
        }
        .h-step:not(:disabled) { cursor: pointer; }
        .h-step:focus-visible { outline: 2px solid ${C.primary}; outline-offset: 3px; border-radius: 8px; }
        .h-step-dot {
          width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0;
          display: inline-flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700;
          background: #fff; color: ${C.muted}; border: 1.5px solid #cbd5e1;
        }
        .h-step.current .h-step-dot { background: ${C.primary}; border-color: ${C.primary}; color: #fff; }
        .h-step.done .h-step-dot { background: ${C.success}; border-color: ${C.success}; color: #fff; }
        .h-step-text { display: flex; flex-direction: column; min-width: 0; }
        .h-step-label { font-size: 12.5px; font-weight: 600; color: ${C.subtle}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .h-step.current .h-step-label { color: #0f172a; }
        .h-step-hint { font-size: 11px; color: ${C.muted}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .h-step-line { flex: 1; height: 2px; background: #e2e8f0; border-radius: 2px; min-width: 16px; }
        .h-steps-footer-note { margin-right: auto; font-size: 12px; color: ${C.muted}; align-self: center; }

        @media (max-width: 640px) {
          .h-step-hint { display: none; }
          .h-step-label { font-size: 11.5px; }
          .h-steps-footer-note { display: none; }
        }

        /* Business Model card (Property Type → Tenant Rent Cycle / Room or Flat EB / Rent Due) */
        .h-bm-card { margin-top: 12px; }

        .h-bm-property { margin-bottom: 10px; }

        /* All four dropdowns in a 2 x 2 grid at the top of the card */
        .h-bm-selects {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .h-bm-select-cell { gap: 4px; min-width: 0; }
        .h-bm-select-label {
          font-size: 10.5px; font-weight: 700; letter-spacing: 0.04em;
          text-transform: uppercase; color: #475569; padding-left: 2px;
        }
        .h-bm-req { color: #dc2626; }
        .h-bm-extra {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 10px;
          padding: 10px;
          background: #ffffff;
          border: 1px dashed #cbd5e1;
          border-radius: 12px;
        }

        .h-bm-block {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          padding: 10px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
        }

        .h-bm-block-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
        }

        .h-bm-icon {
          width: 24px; height: 24px; border-radius: 8px;
          display: inline-flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }

        /* Extra inputs shown only when the dropdown needs them */
        .h-bm-inputs {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-top: 8px;
          border-top: 1px dashed #e2e8f0;
        }

        .h-bm-field { display: flex; flex-direction: column; gap: 3px; }
        .h-bm-field-label { font-size: 11px; font-weight: 600; color: ${C.subtle}; padding-left: 4px; }
        .h-bm-field-hint  { font-size: 10.5px; color: ${C.muted}; padding-left: 4px; }

        /* Dropdown trigger styling (matches the other rounded inputs) */
        .h-bm-select button[role="combobox"] {
          border-radius: 999px !important;
          background: #ffffff !important;
          height: 34px !important;
          font-size: 12.5px !important;
          font-weight: 500;
        }

        .h-bm-input-wrap { position: relative; }
        .h-bm-prefix {
          position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
          font-size: 12.5px; font-weight: 600; color: ${C.muted}; pointer-events: none;
        }
        .h-bm-input-wrap input {
          border-radius: 999px !important;
          background: #ffffff !important;
          height: 34px !important;
          font-size: 12.5px !important;
        }
        .h-bm-input-wrap input.has-prefix { padding-left: 26px !important; }

        .h-bm-banner {
          display: flex; align-items: center; gap: 6px;
          font-size: 11.5px; font-weight: 500; color: ${C.subtle};
          background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px;
          padding: 6px 10px;
        }
        .h-bm-banner.error { background: #fef2f2; border-color: #fecaca; color: ${C.danger}; }

        .h-bm-note {
          display: flex; align-items: flex-start; gap: 6px;
          font-size: 11px; color: ${C.subtle};
        }

        @media (max-width: 768px) {
          .h-bm-selects { grid-template-columns: 1fr; }
        }

        /* Keep the radios inside BusinessModelRentBilling (still radio cards) perfectly round */
        .h-bm-option [role="radio"] {
          flex: 0 0 16px !important;
          width: 16px !important;
          height: 16px !important;
          min-width: 16px !important;
          min-height: 16px !important;
          max-width: 16px !important;
          max-height: 16px !important;
          aspect-ratio: 1 / 1;
          padding: 0 !important;
          margin-top: 2px;
          border-radius: 50% !important;
        }
        .h-bm-option [role="radio"] > span {
          display: flex;
          align-items: center;
          justify-content: center;
        }
      `}</style>
  );
}
