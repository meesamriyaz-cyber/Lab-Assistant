import { LoaderCircle } from 'lucide-react';

export default function Button({
  children,
  variant = 'primary',
  className = '',
  busy = false,
  ...props
}) {
  return (
    <button {...props} className={`button button-${variant} ${className}`} disabled={busy || props.disabled}>
      {busy && <LoaderCircle className="spin" size={15} aria-hidden="true" />}
      {children}
    </button>
  );
}
