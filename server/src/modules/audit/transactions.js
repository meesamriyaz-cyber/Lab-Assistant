import mongoose from 'mongoose';
import { recordAuditEvent } from './events.js';

export async function runAuditedMutation(user, mutation) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const outcome = await mutation(session);
      result = outcome?.result;
      if (outcome?.event) await recordAuditEvent(user, outcome.event, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
