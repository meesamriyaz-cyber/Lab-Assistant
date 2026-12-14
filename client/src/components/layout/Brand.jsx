import { Activity } from 'lucide-react';
import { uiConfig } from '../../config/ui.js';

export default function Brand({ compact = false }) {
  return (
    <div className={`brand-lockup ${compact ? 'brand-compact' : ''}`}>
      <span className="brand-symbol"><Activity size={19} strokeWidth={1.8} /></span>
      <span className="brand-wordmark">
        <b>{uiConfig.brand.name}</b>
        {!compact && <small>{uiConfig.brand.descriptor}</small>}
      </span>
    </div>
  );
}
