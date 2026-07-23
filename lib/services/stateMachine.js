const TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) {
    return true;
  }

  const allowed = TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function validateTransition(fromStatus, toStatus) {
  if (!canTransition(fromStatus, toStatus)) {
    throw new Error(`Invalid status transition from ${fromStatus} to ${toStatus}`);
  }
}

export function getAllowedTransitions(status) {
  return TRANSITIONS[status] || [];
}
