export const REAPPLY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface ReapplyCooldownState {
  isLocked: boolean;
  remainingMs: number;
  unlockAt: Date | null;
  remainingLabel: string;
}

export const getReapplyCooldown = (rejectedAt?: string): ReapplyCooldownState => {
  if (!rejectedAt) {
    return { isLocked: false, remainingMs: 0, unlockAt: null, remainingLabel: '' };
  }
  const rejectedTime = new Date(rejectedAt).getTime();
  if (Number.isNaN(rejectedTime)) {
    return { isLocked: false, remainingMs: 0, unlockAt: null, remainingLabel: '' };
  }
  const unlockTime = rejectedTime + REAPPLY_COOLDOWN_MS;
  const remainingMs = Math.max(0, unlockTime - Date.now());
  if (remainingMs <= 0) {
    return {
      isLocked: false,
      remainingMs: 0,
      unlockAt: new Date(unlockTime),
      remainingLabel: '',
    };
  }
  const hours = Math.floor(remainingMs / (60 * 60 * 1000));
  const minutes = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
  const remainingLabel = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  return {
    isLocked: true,
    remainingMs,
    unlockAt: new Date(unlockTime),
    remainingLabel,
  };
};
