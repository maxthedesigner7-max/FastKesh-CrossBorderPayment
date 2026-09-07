/*
 * FastKesh wordmark — the real brand asset (black "FastKesh" with a green
 * gradient circle for the "a"). Source PNG is shared with the three portals
 * (admin/merchant/agent all ship the same file).
 *
 * The asset is a dark wordmark on transparency, so `tone="light"` is rendered
 * by inverting it to white (see .fk-logo-img[data-tone="light"] in index.css).
 */
import logo from '../assets/logo.png';

export default function Logo({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  return (
    <img
      src={logo}
      alt="FastKesh"
      className={`fk-logo-img ${className}`}
      data-tone={tone}
      width={1000}
      height={194}
    />
  );
}
