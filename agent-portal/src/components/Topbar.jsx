export default function Topbar({ title }) {
  const now = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <div className="topbar">
      <h2>{title}</h2>
      <span className="topbar-badge">⚡ LIVE ENGINE</span>
      <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{now}</span>
    </div>
  );
}
