const configuredBranchId = (process.env.DEFAULT_BRANCH_ID || 'main').trim().toLowerCase();
if (!/^[a-z0-9][a-z0-9-]{0,29}$/.test(configuredBranchId)) {
  throw new Error('DEFAULT_BRANCH_ID must be a lowercase branch code using letters, numbers, and hyphens.');
}

export const defaultBranchId = configuredBranchId;

export function branchIdFor(user) {
  return String(user?.branchId || defaultBranchId).trim().toLowerCase();
}

export function branchCodeFor(branchId) {
  const centreCode = (process.env.CENTRE_CODE || 'KDL').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  const normalizedBranch = String(branchId || defaultBranchId).trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  return normalizedBranch === 'MAIN' ? centreCode : `${centreCode}-${normalizedBranch}`;
}
