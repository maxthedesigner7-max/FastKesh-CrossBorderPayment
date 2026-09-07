/*
 * FastKesh wordmark.
 *
 * This is a placeholder recreation: "FastKesh" in a heavy geometric face with a
 * green gradient dot standing in for the "a". To use the real asset, drop it at
 * src/assets/logo.svg and replace the span below with:
 *   import logo from '../assets/logo.svg';
 *   return <img src={logo} alt="FastKesh" className={className} height={height} />;
 */
export default function Logo({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  return (
    <span className={`fk-logo ${className}`} data-tone={tone} aria-label="FastKesh" role="img">
      F<span className="fk-logo-dot" aria-hidden="true" />stKesh
    </span>
  );
}
