import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

export interface WheelPickerOption {
  value: number;
  label: string;
  unit?: string;
}

export interface WheelPickerProps {
  options: readonly WheelPickerOption[];
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  disabled?: boolean;
  showSelectionBand?: boolean;
  testId?: string;
}

interface ScrollSnapEvent extends Event {
  snapTargetBlock: Element | null;
}

const ITEM_HEIGHT = 34;

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, index));
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function WheelPicker({
  options,
  value,
  onChange,
  ariaLabel,
  disabled = false,
  showSelectionBand = true,
  testId,
}: WheelPickerProps) {
  const listId = useId();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastCommittedValueRef = useRef<number>(value);
  const programmaticTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<number | null>(null);
  const scrollDebounceRef = useRef<number | null>(null);
  const snapFixTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const isTouchingRef = useRef<boolean>(false);
  const didMountRef = useRef<boolean>(false);
  const suppressClickRef = useRef<boolean>(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    startTop: number;
    moved: boolean;
  } | null>(null);

  const propIndex = useMemo(() => {
    const found = options.findIndex((opt) => opt.value === value);
    return found >= 0 ? found : 0;
  }, [options, value]);

  const [visualIndex, setVisualIndex] = useState<number>(propIndex);

  const onChangeRef = useRef(onChange);
  const optionsRef = useRef(options);
  const disabledRef = useRef(disabled);
  useEffect(() => {
    onChangeRef.current = onChange;
    optionsRef.current = options;
    disabledRef.current = disabled;
  }, [disabled, onChange, options]);

  const clearProgrammaticLock = useCallback(() => {
    programmaticTargetRef.current = null;
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
  }, []);

  const clearSnapFix = useCallback(() => {
    if (snapFixTimerRef.current !== null) {
      window.clearTimeout(snapFixTimerRef.current);
      snapFixTimerRef.current = null;
    }
  }, []);

  const settleAndCommit = useCallback(
    (explicitIdx?: number) => {
      const el = scrollRef.current;
      const list = optionsRef.current;
      if (!el || list.length === 0 || disabledRef.current) return;
      if (isTouchingRef.current) return;

      const idx = clampIndex(
        explicitIdx ?? Math.round(el.scrollTop / ITEM_HEIGHT),
        list.length
      );

      if (programmaticTargetRef.current !== null) {
        if (idx !== programmaticTargetRef.current) {
          return;
        }
        clearProgrammaticLock();
      }

      // Self-heal mid-row stalls (e.g. iOS Safari momentum stopping at 25.4 * ITEM_HEIGHT)
      const exactTop = idx * ITEM_HEIGHT;
      if (Math.abs(el.scrollTop - exactTop) > 1) {
        el.scrollTo({
          top: exactTop,
          behavior: getPrefersReducedMotion() ? 'auto' : 'smooth',
        });
        clearSnapFix();
        snapFixTimerRef.current = window.setTimeout(() => {
          snapFixTimerRef.current = null;
          const currentEl = scrollRef.current;
          if (!currentEl || isTouchingRef.current || disabledRef.current) return;
          if (Math.abs(currentEl.scrollTop - exactTop) > 1) {
            currentEl.scrollTop = exactTop;
          }
        }, 220);
      }

      setVisualIndex((prev) => (prev === idx ? prev : idx));
      const nextVal = list[idx].value;
      if (lastCommittedValueRef.current !== nextVal) {
        lastCommittedValueRef.current = nextVal;
        onChangeRef.current(nextVal);
      }
    },
    [clearProgrammaticLock, clearSnapFix]
  );

  const scrollToIndex = useCallback(
    (rawIdx: number, behavior: ScrollBehavior) => {
      const el = scrollRef.current;
      if (!el || optionsRef.current.length === 0) return;
      const idx = clampIndex(rawIdx, optionsRef.current.length);
      clearProgrammaticLock();
      clearSnapFix();

      if (behavior === 'auto') {
        el.scrollTop = idx * ITEM_HEIGHT;
        return;
      }

      programmaticTargetRef.current = idx;
      programmaticTimerRef.current = window.setTimeout(() => {
        programmaticTargetRef.current = null;
        programmaticTimerRef.current = null;
      }, 950);

      el.scrollTo({
        top: idx * ITEM_HEIGHT,
        behavior,
      });
    },
    [clearProgrammaticLock, clearSnapFix]
  );

  // Initial synchronous positioning without jump animation
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (!didMountRef.current) {
      didMountRef.current = true;
      el.scrollTop = propIndex * ITEM_HEIGHT;
      lastCommittedValueRef.current = options[propIndex]?.value ?? value;
      setVisualIndex(propIndex);
    }
  }, [options, propIndex, value]);

  // Sync drum scroll position ONLY on external value changes (presets, exercise switch, 10:00 clamp)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || options.length === 0) return;
    if (value === lastCommittedValueRef.current || isTouchingRef.current) return;

    lastCommittedValueRef.current = value;
    setVisualIndex((prev) => (prev === propIndex ? prev : propIndex));

    const targetTop = propIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 1.5) {
      const farJump = Math.abs(targetTop - el.scrollTop) > ITEM_HEIGHT * 15;
      scrollToIndex(
        propIndex,
        disabled || farJump || getPrefersReducedMotion() ? 'auto' : 'smooth'
      );
    }
  }, [disabled, options.length, propIndex, scrollToIndex, value]);

  // Native scrollsnapchanging / scrollsnapchange + touch lifecycle + always-on settle watchdog
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const hasSnapChanging =
      typeof HTMLElement !== 'undefined' && 'onscrollsnapchanging' in HTMLElement.prototype;
    const hasSnapChange =
      typeof HTMLElement !== 'undefined' && 'onscrollsnapchange' in HTMLElement.prototype;

    const getClosestIdx = () =>
      clampIndex(Math.round(el.scrollTop / ITEM_HEIGHT), optionsRef.current.length);

    const readSnapIndex = (event: Event): number | null => {
      const target = (event as ScrollSnapEvent).snapTargetBlock;
      if (!(target instanceof HTMLElement)) return null;
      const parsed = Number(target.dataset.wheelIndex);
      return Number.isFinite(parsed) ? parsed : null;
    };

    const scheduleSettleWatchdog = () => {
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
      }
      scrollDebounceRef.current = window.setTimeout(() => {
        scrollDebounceRef.current = null;
        settleAndCommit();
      }, 140);
    };

    const handleUserGestureStart = () => {
      clearProgrammaticLock();
      clearSnapFix();
    };

    const handleTouchStart = () => {
      isTouchingRef.current = true;
      clearProgrammaticLock();
      clearSnapFix();
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
    };

    const handleTouchEnd = () => {
      isTouchingRef.current = false;
      scheduleSettleWatchdog();
    };

    const handleSnapChanging = (event: Event) => {
      const idx = readSnapIndex(event);
      if (idx === null) return;
      setVisualIndex((prev) => (prev === idx ? prev : idx));
    };

    const handleSnapChange = (event: Event) => {
      const idx = readSnapIndex(event);
      if (idx === null || isTouchingRef.current) return;
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
      settleAndCommit(idx);
    };

    const handleScroll = () => {
      if (!hasSnapChanging && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const idx = getClosestIdx();
          setVisualIndex((prev) => (prev === idx ? prev : idx));
        });
      }

      if (!isTouchingRef.current) {
        scheduleSettleWatchdog();
      }
    };

    const handleScrollEnd = () => {
      if (isTouchingRef.current) return;
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
      settleAndCommit();
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    el.addEventListener('wheel', handleUserGestureStart, { passive: true });
    el.addEventListener('scroll', handleScroll, { passive: true });
    el.addEventListener('scrollend', handleScrollEnd);

    if (hasSnapChanging) {
      el.addEventListener('scrollsnapchanging', handleSnapChanging);
    }
    if (hasSnapChange) {
      el.addEventListener('scrollsnapchange', handleSnapChange);
    }

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      el.removeEventListener('wheel', handleUserGestureStart);
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('scrollend', handleScrollEnd);
      if (hasSnapChanging) {
        el.removeEventListener('scrollsnapchanging', handleSnapChanging);
      }
      if (hasSnapChange) {
        el.removeEventListener('scrollsnapchange', handleSnapChange);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
      clearSnapFix();
      clearProgrammaticLock();
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
    };
  }, [clearProgrammaticLock, clearSnapFix, settleAndCommit]);

  const selectIndex = useCallback(
    (rawIdx: number) => {
      if (disabled || options.length === 0) return;
      const idx = clampIndex(rawIdx, options.length);
      const nextVal = options[idx].value;
      lastCommittedValueRef.current = nextVal;
      setVisualIndex(idx);
      scrollToIndex(idx, getPrefersReducedMotion() ? 'auto' : 'smooth');
      onChange(nextVal);
    },
    [disabled, onChange, options, scrollToIndex]
  );

  // Desktop mouse-only drag-to-roll (never intercepts touch so iOS/Android momentum scrolling is native)
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    clearProgrammaticLock();
    clearSnapFix();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startTop: el.scrollTop,
      moved: false,
    };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId || !el) return;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(dy) > 4) {
      drag.moved = true;
      el.setAttribute('data-dragging', 'true');
    }
    if (drag.moved) {
      const maxTop = Math.max(0, (options.length - 1) * ITEM_HEIGHT);
      el.scrollTop = Math.max(0, Math.min(maxTop, drag.startTop - dy));
    }
  };

  const finishMouseDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    if (el) {
      el.removeAttribute('data-dragging');
      try {
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      if (drag.moved) {
        suppressClickRef.current = true;
        if (suppressClickTimerRef.current !== null) {
          window.clearTimeout(suppressClickTimerRef.current);
        }
        suppressClickTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          suppressClickTimerRef.current = null;
        }, 120);
        const snappedIdx = clampIndex(Math.round(el.scrollTop / ITEM_HEIGHT), options.length);
        selectIndex(snappedIdx);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || options.length === 0) return;
    let nextIdx: number | null = null;
    switch (e.key) {
      case 'ArrowUp':
        nextIdx = propIndex - 1;
        break;
      case 'ArrowDown':
        nextIdx = propIndex + 1;
        break;
      case 'PageUp':
        nextIdx = propIndex - 5;
        break;
      case 'PageDown':
        nextIdx = propIndex + 5;
        break;
      case 'Home':
        nextIdx = 0;
        break;
      case 'End':
        nextIdx = options.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    selectIndex(nextIdx);
  };

  const activeOptionId = `${listId}-opt-${propIndex}`;

  return (
    <div
      className={`wheel-col${disabled ? ' disabled' : ''}`}
      data-wheel-picker={testId}
    >
      {showSelectionBand && <div className="wheel-selection-band" aria-hidden="true" />}

      <div
        ref={scrollRef}
        id={listId}
        className="wheel-scroll"
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={options.length > 0 ? activeOptionId : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishMouseDrag}
        onPointerCancel={finishMouseDrag}
      >
        <div className="wheel-spacer" aria-hidden="true" />
        {options.map((opt, idx) => {
          const dist = Math.abs(idx - visualIndex);
          const state = dist === 0 ? 'active' : dist === 1 ? 'near' : 'far';
          const isSelected = idx === propIndex;
          return (
            <div
              key={opt.value}
              id={`${listId}-opt-${idx}`}
              role="option"
              aria-selected={isSelected}
              data-wheel-index={idx}
              data-wheel-value={opt.value}
              data-wheel-state={state}
              className="wheel-option"
              onClick={() => {
                if (suppressClickRef.current) return;
                selectIndex(idx);
              }}
            >
              <span className="wheel-option-inner">
                <span className="wheel-opt-num tabular">{opt.label}</span>
                {opt.unit && <span className="wheel-opt-unit">{opt.unit}</span>}
              </span>
            </div>
          );
        })}
        <div className="wheel-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
