import React from 'react';
import logoImg from '../assets/logo.png';

/**
 * FastKesh Logo — Brand-consistent image implementation.
 */
export default function FastKeshLogo({ width, size, white = false }) {
  const finalWidth = width || size || 160;
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <img src={logoImg} alt="FastKesh" style={{ width: finalWidth }} />
    </div>
  );
}
