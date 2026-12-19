import React from 'react';

export function SoldStamp({ small = false, large = false }: { small?: boolean; large?: boolean }) {
  return <span style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit' }}>
    <span style={{
      position: 'absolute', top: '50%', left: '50%', width: '125%', textAlign: 'center',
      transform: 'translate(-50%, -50%) rotate(-19deg)',
      background: '#AE1623', color: '#fff', borderBlock: '2px solid white',
      boxShadow: '0 0 0 2px #AE1623, 0 4px 12px #0005',
      fontFamily: 'Arial, sans-serif', fontWeight: 900,
      fontSize: small ? 14 : large ? 34 : 23, lineHeight: 1.1,
      letterSpacing: '.14em', padding: '.32em 0', whiteSpace: 'nowrap',
    }}>VENDIDO</span>
  </span>;
}
