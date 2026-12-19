import React from 'react';

export function SoldStamp({ small = false, large = false }: { small?: boolean; large?: boolean }) {
  return <span style={{
    position: 'absolute', top: '50%', left: '50%', pointerEvents: 'none',
    transform: 'translate(-50%, -50%) rotate(-16deg)',
    background: '#AE1623', color: '#fff', border: '2px solid white',
    boxShadow: '0 0 0 2px #AE1623, 0 4px 12px #0005',
    borderRadius: 4, fontFamily: 'Arial, sans-serif', fontWeight: 900,
    fontSize: small ? 12 : large ? 30 : 20, lineHeight: 1.1,
    letterSpacing: '.12em', padding: '.28em .65em', whiteSpace: 'nowrap',
  }}>VENDIDO</span>;
}
