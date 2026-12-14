import { uiConfig } from '../../config/ui.js';

export default function StatusBadge({ status }) {
  const item = uiConfig.orderStatuses[status] || { label: status, tone: 'neutral' };
  return <span className={`status-badge tone-${item.tone}`}><i />{item.label}</span>;
}
