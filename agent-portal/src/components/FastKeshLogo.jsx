import React from 'react';

/**
 * FastKesh Logo — Premium SVG Implementation.
 * Modern fintech aesthetic with 'FK' glyph symbolizing speed and liquidity.
 */
export default function FastKeshLogo({ width, size, white = false }) {
  const finalWidth = width || size || 160;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <img 
        src="/logo.png" 
        alt="FastKesh" 
        style={{ 
          width: finalWidth,
          filter: white ? 'brightness(0) invert(1)' : 'none'
        }} 
      />
    </div>
  );
}
