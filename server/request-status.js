const nextStatuses = {
  pending: ['accepted', 'rejected'],
  accepted: ['progress'],
  progress: ['completed'],
};

export function canTransitionRequest(current, next) {
  return Object.hasOwn(nextStatuses, current) && nextStatuses[current].includes(next);
}
