import { useEffect, useRef, type RefObject } from 'react';

export const DIALOG_CLOSEDBY_ANY = { closedby: 'any' } as Record<string, string>;

export function useModalDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void
): void {
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Sync open prop -> native top-layer showModal() / close()
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [dialogRef, open]);

  // Sync native close event + Safari closedby="any" light-dismiss fallback
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleNativeClose = () => {
      el.returnValue = '';
      if (openRef.current) {
        onCloseRef.current();
      }
    };

    el.addEventListener('close', handleNativeClose);

    const needsLightDismissFallback = !('closedBy' in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        el.removeEventListener('close', handleNativeClose);
      };
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent): boolean => {
      const r = el.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && el.open) {
        el.close();
      }
      pressedOutside = false;
    };

    el.addEventListener('pointerdown', handlePointerDown);
    el.addEventListener('pointerup', handlePointerUp);

    return () => {
      el.removeEventListener('close', handleNativeClose);
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dialogRef]);
}
