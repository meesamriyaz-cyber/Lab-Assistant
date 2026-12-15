import Sequence from '../../models/Sequence.js';
import { branchCodeFor, defaultBranchId } from '../../config/branch.js';

export async function nextReceiptNumber(branchId = defaultBranchId, at = new Date()) {
  const branchCode = branchCodeFor(branchId);
  const timezone = process.env.CENTRE_TIME_ZONE || 'Asia/Kolkata';
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(at).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
  const date = `${parts.year}${parts.month}${parts.day}`;
  const key = `${branchId}:receipt:${date}`;
  let sequence;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      sequence = await Sequence.findByIdAndUpdate(key, { $inc: { value: 1 } }, {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
      });
      break;
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) throw error;
    }
  }
  return `${branchCode}-REC-${date}-${String(sequence.value).padStart(4, '0')}`;
}
