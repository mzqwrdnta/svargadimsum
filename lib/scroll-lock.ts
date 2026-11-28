let lockCount = 0;
let previousOverflow = '';

/**
 * Kunci scroll body selama ada overlay terbuka (sheet detail, checkout, dll).
 * Dihitung dengan counter supaya sheet yang menutup tidak ikut melepas lock
 * milik overlay yang baru terbuka bersamaan.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') return () => {};

  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = previousOverflow;
      previousOverflow = '';
    }
  };
}