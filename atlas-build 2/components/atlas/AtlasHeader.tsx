'use client';

interface AtlasHeaderProps {
  locationCount: number;
  selectedName?: string;
}

export default function AtlasHeader({ locationCount, selectedName }: AtlasHeaderProps) {
  return (
    <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Wordmark */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span style={{
            fontWeight: 700,
            fontSize: '15px',
            letterSpacing: '0.08em',
            color: '#ffffff',
          }}>
            4PLANET
          </span>
          <span style={{
            fontWeight: 300,
            fontSize: '15px',
            letterSpacing: '0.12em',
            color: 'rgba(255,255,255,0.45)',
          }}>
            ATLAS
          </span>
        </div>
        <div style={{
          width: '1px',
          height: '14px',
          background: 'rgba(255,255,255,0.12)',
        }} />
        <span style={{
          fontSize: '11px',
          color: 'rgba(255,255,255,0.35)',
          letterSpacing: '0.04em',
          fontWeight: 400,
        }}>
          Spatial Intelligence Interface
        </span>
      </div>

      {/* Right status */}
      <div className="flex items-center gap-4">
        {selectedName && (
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', letterSpacing: '0.04em' }}>
            {selectedName}
          </span>
        )}
        <div className="flex items-center gap-2">
          <div style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: '#2E2EFF',
            boxShadow: '0 0 6px #2E2EFF',
          }} />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.06em' }}>
            {locationCount} NODES ACTIVE
          </span>
        </div>
        <div className="tag tag-blue" style={{ fontSize: '9px' }}>
          v0 Prototype
        </div>
      </div>
    </header>
  );
}
