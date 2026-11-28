export const adminStyles = `
  .admin-page { max-width: 1240px; margin: 0 auto; }
  .admin-page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 24px;
  }
  .admin-page-title {
    font-size: 24px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.4px;
  }
  .admin-page-subtitle {
    font-size: 13px;
    color: #64748b;
    margin-top: 4px;
  }
  .admin-card {
    background: white;
    border-radius: 14px;
    border: 1px solid #e2e8f0;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    overflow: hidden;
  }
  .admin-card-header {
    padding: 18px 22px;
    border-bottom: 1px solid #f1f5f9;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .admin-card-title {
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
  }
  .admin-card-body { padding: 22px; }
  .admin-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 9px 16px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: all 0.15s ease;
    text-decoration: none;
    white-space: nowrap;
  }
  .admin-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none !important; }
  .admin-btn-primary {
    background: linear-gradient(135deg, #FF6B35, #FF8F5E);
    color: white;
    box-shadow: 0 2px 8px rgba(255,107,53,0.28);
  }
  .admin-btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(255,107,53,0.38); }
  .admin-btn-success { background: #10b981; color: white; }
  .admin-btn-success:hover:not(:disabled) { background: #059669; }
  .admin-btn-danger { background: #fee2e2; color: #dc2626; }
  .admin-btn-danger:hover:not(:disabled) { background: #fecaca; }
  .admin-btn-ghost { background: white; color: #475569; border: 1px solid #e2e8f0; }
  .admin-btn-ghost:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .admin-btn-sm { padding: 6px 11px; font-size: 12px; border-radius: 7px; }
  .admin-btn-icon {
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 7px;
    border: 1px solid #e2e8f0;
    background: white;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.15s;
  }
  .admin-btn-icon:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .admin-btn-icon:disabled { opacity: 0.35; cursor: not-allowed; }
  .admin-table-wrap {
    width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  .admin-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 640px;
  }
  .admin-table th {
    padding: 12px 16px;
    text-align: left;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #64748b;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
  }
  .admin-table td {
    padding: 13px 16px;
    font-size: 13px;
    color: #334155;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
  }
  .admin-table tr:hover td { background: #f8fafc; }
  .admin-table tr:last-child td { border-bottom: none; }
  .admin-drag-row { transition: background 0.15s, opacity 0.15s; }
  .admin-drag-row.dragging { opacity: 0.45; background: #fff7ed !important; }
  .admin-drag-row.drag-over td { border-top: 2px solid #FF6B35; background: #fff7ed; }
  .admin-drag-handle {
    cursor: grab;
    color: #94a3b8;
    padding: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    user-select: none;
  }
  .admin-drag-handle:hover { color: #FF6B35; background: #fff7ed; }
  .admin-drag-handle:active { cursor: grabbing; }
  .admin-input {
    width: 100%;
    padding: 10px 13px;
    border: 1px solid #d1d5db;
    border-radius: 9px;
    font-size: 13px;
    color: #1f2937;
    background: white;
    transition: border-color 0.15s, box-shadow 0.15s;
    outline: none;
  }
  .admin-input:focus { border-color: #FF6B35; box-shadow: 0 0 0 3px rgba(255,107,53,0.12); }
  .admin-input.error { border-color: #dc2626; background: #fef2f2; }
  .admin-input::placeholder { color: #9ca3af; }
  .admin-error-text {
    color: #dc2626;
    font-size: 12px;
    font-weight: 500;
    margin-top: 4px;
  }
  .admin-preview-image {
    margin-top: 10px;
    height: 84px;
    border-radius: 10px;
    object-fit: cover;
    border: 1px solid #e2e8f0;
  }
  .admin-label {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: #475569;
    margin-bottom: 6px;
  }
  .admin-form-group { margin-bottom: 16px; }
  .admin-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
  }
  .admin-badge-success { background: #dcfce7; color: #166534; }
  .admin-badge-warning { background: #fef3c7; color: #92400e; }
  .admin-badge-danger { background: #fee2e2; color: #dc2626; }
  .admin-badge-info { background: #dbeafe; color: #1e40af; }
  .admin-badge-neutral { background: #f1f5f9; color: #475569; }
  .admin-pill {
    padding: 6px 13px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    border: 1px solid #e2e8f0;
    background: white;
    color: #475569;
    cursor: pointer;
    transition: all 0.15s;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .admin-pill:hover { border-color: #cbd5e1; background: #f8fafc; }
  .admin-pill.active {
    background: #0f172a;
    color: white;
    border-color: #0f172a;
  }
  .admin-tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 20px;
    background: #e2e8f0;
    border-radius: 10px;
    padding: 4px;
    overflow-x: auto;
  }
  .admin-tab-btn {
    padding: 8px 16px;
    background: transparent;
    border: none;
    border-radius: 7px;
    color: #475569;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .admin-tab-btn.active {
    background: white;
    color: #FF6B35;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  }
  .admin-empty {
    padding: 48px 20px;
    text-align: center;
    color: #94a3b8;
  }
  .admin-stat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 16px;
    margin-bottom: 24px;
  }
  .admin-stat-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 18px 20px;
    display: flex;
    align-items: center;
    gap: 14px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  }
  .admin-stat-icon {
    width: 44px;
    height: 44px;
    border-radius: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .admin-stat-value {
    font-size: 22px;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.1;
  }
  .admin-stat-label {
    font-size: 12px;
    color: #64748b;
    margin-top: 3px;
  }
  .admin-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
    padding: 16px;
  }
  .admin-modal {
    background: white;
    border-radius: 16px;
    width: 100%;
    max-width: 580px;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
  }
  .admin-modal-header {
    padding: 18px 22px;
    border-bottom: 1px solid #f1f5f9;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: sticky;
    top: 0;
    background: white;
    z-index: 2;
  }
  .admin-modal-title {
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }
  .admin-modal-close {
    background: none;
    border: none;
    cursor: pointer;
    padding: 6px;
    color: #94a3b8;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .admin-modal-close:hover { background: #f1f5f9; color: #475569; }
  .admin-modal-body { padding: 22px; }
  .admin-modal-footer {
    padding: 16px 22px;
    border-top: 1px solid #f1f5f9;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    background: #f8fafc;
  }
  .admin-toggle {
    position: relative;
    width: 44px;
    height: 24px;
    background: #cbd5e1;
    border: none;
    border-radius: 12px;
    cursor: pointer;
    transition: background 0.2s;
    flex-shrink: 0;
  }
  .admin-toggle.active { background: #10b981; }
  .admin-toggle::after {
    content: '';
    position: absolute;
    width: 20px;
    height: 20px;
    background: white;
    border-radius: 50%;
    top: 2px;
    left: 2px;
    transition: transform 0.2s;
    box-shadow: 0 1px 3px rgba(0,0,0,0.18);
  }
  .admin-toggle.active::after { transform: translateX(20px); }
  .admin-select {
    width: 100%;
    padding: 10px 13px;
    border: 1px solid #d1d5db;
    border-radius: 9px;
    font-size: 13px;
    color: #1f2937;
    background: white;
    outline: none;
    cursor: pointer;
  }
  .admin-select:focus { border-color: #FF6B35; box-shadow: 0 0 0 3px rgba(255,107,53,0.12); }
  .admin-checkbox {
    width: 16px;
    height: 16px;
    accent-color: #FF6B35;
    cursor: pointer;
  }
  .admin-textarea {
    width: 100%;
    padding: 10px 13px;
    border: 1px solid #d1d5db;
    border-radius: 9px;
    font-size: 13px;
    color: #1f2937;
    background: white;
    resize: vertical;
    outline: none;
    font-family: inherit;
  }
  .admin-textarea:focus { border-color: #FF6B35; box-shadow: 0 0 0 3px rgba(255,107,53,0.12); }
  .admin-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .admin-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
  .admin-divider { height: 1px; background: #f1f5f9; margin: 20px 0; }
  .admin-section-title {
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 14px;
    padding-bottom: 8px;
    border-bottom: 1px solid #f1f5f9;
  }
  .admin-toast {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 200;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 18px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
    color: white;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25);
    animation: admin-toast-in 0.22s ease-out;
  }
  .admin-toast.success { background: #0f172a; border-left: 4px solid #10b981; }
  .admin-toast.error { background: #991b1b; border-left: 4px solid #fca5a5; }
  @keyframes admin-toast-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @media (max-width: 768px) {
    .admin-grid-2, .admin-grid-3 { grid-template-columns: 1fr; }
    .admin-stat-grid { grid-template-columns: 1fr 1fr; }
    .admin-card-header { padding: 14px 16px; }
    .admin-card-body { padding: 16px; }
    .admin-toast { left: 16px; right: 16px; bottom: 16px; }
  }
  @media (max-width: 480px) {
    .admin-stat-grid { grid-template-columns: 1fr; }
  }
`;
