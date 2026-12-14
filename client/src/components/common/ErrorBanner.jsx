import { CircleAlert } from 'lucide-react';

export default function ErrorBanner({ children }) {
  if (!children) return null;
  return (
    <div className="feedback feedback-error" role="alert">
      <CircleAlert size={17} />
      <span>{children}</span>
    </div>
  );
}
