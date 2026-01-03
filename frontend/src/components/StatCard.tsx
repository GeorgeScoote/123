import { ReactNode } from 'react';

export default function StatCard({
  title,
  value,
  icon,
  footer
}: {
  title: string;
  value: ReactNode;
  icon?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="card">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
            {title}
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 0.2 }}>{value}</div>
        </div>
        {icon ? (
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              display: 'grid',
              placeItems: 'center',
              border: '1px solid rgba(255,255,255,0.10)',
              background: 'rgba(0,0,0,0.20)'
            }}
          >
            {icon}
          </div>
        ) : null}
      </div>
      {footer ? <div style={{ marginTop: 10 }} className="muted">{footer}</div> : null}
    </div>
  );
}
