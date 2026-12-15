export function isDemoUser(user) {
  return user?.isDemo === true;
}

export function demoScopeFor(user) {
  return isDemoUser(user) ? { isDemo: true } : { isDemo: { $ne: true } };
}
