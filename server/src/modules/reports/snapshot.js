import { createHash } from 'node:crypto';

function canonicalValue(value) {
  if (value instanceof Date) return value.toISOString();
  if (value == null || typeof value !== 'object') return value;
  if (typeof value.toHexString === 'function') return value.toHexString();
  if (Array.isArray(value)) return value.map(canonicalValue);
  return Object.keys(value).sort().reduce((result, key) => {
    result[key] = canonicalValue(value[key]);
    return result;
  }, {});
}

export function createReportSnapshot(order) {
  return {
    orderNumber: order.orderNumber,
    patientSnapshot: { ...order.patientSnapshot },
    createdAt: order.createdAt,
    items: order.items.map(item => item.toObject({ depopulate: true }))
  };
}

export function hashReportSnapshot(snapshot) {
  return createHash('sha256').update(JSON.stringify(canonicalValue(snapshot))).digest('hex');
}
