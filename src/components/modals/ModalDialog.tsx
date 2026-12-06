'use client';

import React, { useEffect, useRef, useState } from 'react';

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText =
    'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  /** Allow backdrop click light-dismiss via closedby="any" (with Safari fallback). */
  lightDismiss?: boolean;
  /** Prevent Esc / backdrop dismissal while an async action or mandatory choice is active. */
  disableDismiss?: boolean;
  /** Sheet alignment: 'bottom-sheet' (mobile bottom sheet, desktop centered) or 'center'. */
  placement?: 'bottom-sheet' | 'center';
  /** Classes applied to the inner surface panel inside <dialog>. */
  panelClassName?: string;
  /** Optional ref forwarded to the inner panel if needed. */
  children: React.ReactNode;
}

/**
 * Native <dialog> modal wrapper following modern web top-layer, focus management,
 * overscroll containment, closedby light-dismiss, and @starting-style exit fallback guidance.
 */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  isOpen,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  lightDismiss = true,
  disableDismiss = false,
  placement = 'bottom-sheet',
  panelClassName = '',
  children,
}) => {
  const [rendered, setRendered] = useState(isOpen);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  const closingRef = useRef(false);

  if (isOpen && !rendered) {
    setRendered(true);
  }

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Open via showModal() or close cleanly with top-layer exit animation fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!rendered || !dialog) return;

    let cancelled = false;

    if (isOpen) {
      closingRef.current = false;
      dialog.removeAttribute('data-closing');
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open or detached
        }
      }
      return;
    }

    // isOpen became false while dialog is still open -> run exit transition then unmount
    if (dialog.open && !closingRef.current) {
      closingRef.current = true;
      const runClose = async () => {
        if (!supportsTopLayerExit()) {
          dialog.setAttribute('data-closing', '');
          const animations = dialog.getAnimations({ subtree: true });
          if (animations.length > 0) {
            await Promise.race([
              Promise.allSettled(animations.map((a) => a.finished)),
              new Promise((r) => setTimeout(r, 350)),
            ]);
          }
          if (cancelled || !dialog.hasAttribute('data-closing')) return;
          dialog.removeAttribute('data-closing');
        }
        if (!cancelled && dialog.open) {
          dialog.close();
          dialog.returnValue = '';
        }
        if (!cancelled) {
          closingRef.current = false;
          setRendered(false);
        }
      };
      void runClose();
    } else if (!dialog.open) {
      queueMicrotask(() => {
        if (!cancelled) {
          setRendered(false);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, rendered]);

  // Native cancel (Esc / back gesture) & closedby="any" fallback for Safari
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!rendered || !dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      if (!disableDismiss) {
        onCloseRef.current();
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      if (!closingRef.current && isOpen) {
        onCloseRef.current();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback when closedBy is unsupported (e.g., Safari)
    let cleanupLightDismiss: (() => void) | undefined;
    if (
      lightDismiss &&
      !disableDismiss &&
      !('closedBy' in HTMLDialogElement.prototype)
    ) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          onCloseRef.current();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupLightDismiss = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      cleanupLightDismiss?.();
    };
  }, [rendered, lightDismiss, disableDismiss, isOpen]);

  if (!rendered) return null;

  const closedByValue = disableDismiss
    ? 'none'
    : lightDismiss
      ? 'any'
      : 'closerequest';

  const dialogLayoutClass =
    placement === 'bottom-sheet'
      ? 'apple-dialog w-full sm:w-auto max-w-full sm:max-w-[calc(100%-2rem)] mt-auto mb-0 sm:my-auto mx-auto items-end sm:items-center justify-center'
      : 'apple-dialog w-[calc(100%-2rem)] sm:w-auto max-w-full my-auto mx-auto items-center justify-center';

  return (
    <dialog
      ref={dialogRef}
      closedby={closedByValue}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className={dialogLayoutClass}
    >
      <div className={panelClassName}>{children}</div>
    </dialog>
  );
};
