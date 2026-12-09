import React from 'react';

export function AgencyBadge({ org }) {
  if (org === 'UN') {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wide shrink-0"
        style={{
          backgroundColor: 'var(--surface-variant)',
          color: 'var(--primary)',
        }}
      >
        UN
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wide shrink-0"
      style={{
        backgroundColor: 'var(--surface-muted)',
        color: 'var(--text-muted)',
      }}
    >
      IMO
    </span>
  );
}

export function StatusBadge({ status, compact = false }) {
  if (status === 'x') {
    return compact ? (
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-mono font-bold"
        style={{
          backgroundColor: 'var(--surface-variant)',
          color: 'var(--primary)',
        }}
        title="Ratified / Acceded"
      >
        ✓
      </span>
    ) : (
      <span
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap"
        style={{
          backgroundColor: 'var(--surface-variant)',
          color: 'var(--primary)',
        }}
      >
        ✓ Ratified
      </span>
    );
  }
  if (status === 'd') {
    return compact ? (
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-mono font-bold"
        style={{
          backgroundColor: 'var(--accent-soft)',
          color: 'var(--on-secondary-container)',
        }}
        title="Denounced"
      >
        d
      </span>
    ) : (
      <span
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap"
        style={{
          backgroundColor: 'var(--accent-soft)',
          color: 'var(--on-secondary-container)',
        }}
      >
        ✕ Denounced
      </span>
    );
  }
  return compact ? (
    <span
      className="inline-flex items-center justify-center w-6 h-6 rounded text-xs opacity-45"
      style={{ color: 'var(--text-muted)' }}
      title="Not Party"
    >
      ·
    </span>
  ) : (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap"
      style={{
        backgroundColor: 'var(--surface-muted)',
        color: 'var(--text-muted)',
      }}
    >
      Not Party
    </span>
  );
}
