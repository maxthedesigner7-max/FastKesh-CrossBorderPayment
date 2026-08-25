const NAV = [
  { id: 'dashboard',    icon: '⚡', label: 'Overview' },
  { section: 'Finance' },
  { id: 'agents',      icon: '👤', label: 'Agents' },
  { id: 'merchants',   icon: '🏪', label: 'Merchants' },
  { id: 'transactions',icon: '💸', label: 'Transactions' },
  { section: 'Operations' },
  { id: 'fxrates',     icon: '💱', label: 'FX Rates' },
  { id: 'reconcile',   icon: '🏦', label: 'Reconciliation' },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">⚡</div>
        <div>
          <h1>AtomicSwap</h1>
          <span>Admin Console</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        {NAV.map((item, i) =>
          item.section ? (
            <div key={i} className="nav-section-label">{item.section}</div>
          ) : (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          )
        )}
      </nav>
    </aside>
  );
}
