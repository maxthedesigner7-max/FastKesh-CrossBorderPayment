import React from 'react';
import logoLight from './assets/fastkesh-logo.png';
import logoDark from './assets/fastkesh-logo-dark.png';

/**
 * The FastKesh wordmark, shared by all three portals.
 *
 * The asset is trimmed to the glyphs, so `width` is the visible width and the
 * box has no invisible padding to throw alignment off. `center` centres it in
 * its container (sign-in screens). The dark-ink and light-ink variants are
 * swapped by CSS on <html data-theme> (see base.css .fk-logo), so the mark is
 * legible in both themes without a re-render.
 */
export default function FastKeshLogo({ width, size, center = false }) {
  const w = width || size || 160;
  const style = { width: w, height: 'auto', margin: center ? '0 auto' : 0 };
  return (
    <span className="fk-logo" style={{ display: center ? 'block' : 'inline-block', lineHeight: 0 }}>
      <img src={logoLight} alt="FastKesh" className="fk-logo-light" style={style} />
      <img src={logoDark} alt="" aria-hidden="true" className="fk-logo-dark" style={style} />
    </span>
  );
}
