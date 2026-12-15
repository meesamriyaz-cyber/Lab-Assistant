import AuditEvent from '../../models/AuditEvent.js';
import { branchIdFor } from '../../config/branch.js';

const allowedMetadata = new Set([
  'orderNumber', 'invoiceNumber', 'receiptNumber', 'code', 'status', 'fromStatus', 'toStatus',
  'changedCount', 'reportVersion', 'contentHash', 'role', 'isActive', 'paymentMethod',
  'amount', 'resultCount', 'testCount', 'specimenStatus', 'qualityStatus', 'version', 'controlVersion', 'decision'
]);

function safeMetadata(metadata = {}) {
  return Object.fromEntries(Object.entries(metadata).filter(([key, value]) => {
    if (!allowedMetadata.has(key)) return false;
    if (typeof value === 'string') return value.length <= 120;
    if (typeof value === 'number') return Number.isFinite(value);
    return typeof value === 'boolean';
  }));
}

export async function recordAuditEvent(user, event, session = null) {
  if (!user?.id && !user?._id) return;
  const entry = {
    branchId: branchIdFor(user),
    isDemo: user.isDemo === true,
    actor: user.id || user._id,
    action: event.action,
    entityType: event.entityType,
    entityId: String(event.entityId),
    targetLabel: String(event.targetLabel || '').slice(0, 120),
    metadata: safeMetadata(event.metadata),
    occurredAt: event.occurredAt || new Date()
  };
  if (session) return (await AuditEvent.create([entry], { session }))[0];
  return AuditEvent.create(entry);
}
