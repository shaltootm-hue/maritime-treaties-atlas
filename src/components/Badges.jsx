import React from 'react';

export function AgencyBadge({ org }) {
  if (org === 'UN') {
    return (
      <span
        className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold shrink-0"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--un-accent) 16%, transparent)',
          color: 'var(--un-accent)',
        }}
      >
        UN
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium shrink-0"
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
        className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-semibold"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--success) 16%, transparent)',
          color: 'var(--success)',
        }}
        title="Ratified / Acceded"
      >
        ✓
      </span>
    ) : (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--success) 16%, transparent)',
          color: 'var(--success)',
        }}
      >
        ✓ Ratified
      </span>
    );
  }
  if (status === 'd') {
    return compact ? (
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-semibold"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--warning) 20%, transparent)',
          color: 'var(--warning)',
        }}
        title="Denounced"
      >
        d
      </span>
    ) : (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--warning) 20%, transparent)',
          color: 'var(--warning)',
        }}
      >
        ✕ Denounced
      </span>
    );
  }
  return compact ? (
    <span
      className="inline-flex items-center justify-center w-6 h-6 rounded text-xs opacity-40"
      style={{ color: 'var(--text-muted)' }}
      title="Not Party"
    >
      ·
    </span>
  ) : (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs whitespace-nowrap"
      style={{
        backgroundColor: 'var(--surface-muted)',
        color: 'var(--text-muted)',
      }}
    >
      Not Party
    </span>
  );
}
