/*
 * FastKesh wordmark — the real brand asset (the "a" is a lime gradient circle).
 * `logo.png` is the original dark artwork; `logo-light.png` is the same file
 * with the black letters turned white and the lime circle kept, for the
 * site's dark ground. The portals ship the dark original.
 */
import logoDark from '../assets/logo.png';
import logoLight from '../assets/logo-light.png';

export default function Logo({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  return (
    <img
      src={tone === 'light' ? logoLight : logoDark}
      alt="FastKesh"
      className={`fk-logo-img ${className}`}
      width={1000}
      height={194}
    />
  );
}
