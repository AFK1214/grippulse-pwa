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
  const rafRef = useRef<number | null>(null);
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

  const commitIndex = useCallback(
    (rawIdx: number) => {
      if (disabledRef.current) return;
      const list = optionsRef.current;
      if (list.length === 0) return;
      const idx = clampIndex(rawIdx, list.length);

      if (programmaticTargetRef.current !== null) {
        if (idx !== programmaticTargetRef.current) {
          return;
        }
        clearProgrammaticLock();
      }

      setVisualIndex((prev) => (prev === idx ? prev : idx));
      const nextVal = list[idx].value;
      if (lastCommittedValueRef.current !== nextVal) {
        lastCommittedValueRef.current = nextVal;
        onChangeRef.current(nextVal);
      }
    },
    [clearProgrammaticLock]
  );

  const scrollToIndex = useCallback(
    (rawIdx: number, behavior: ScrollBehavior) => {
      const el = scrollRef.current;
      if (!el || optionsRef.current.length === 0) return;
      const idx = clampIndex(rawIdx, optionsRef.current.length);
      clearProgrammaticLock();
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
    [clearProgrammaticLock]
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

  // Sync drum scroll position when value changes externally (presets, preset switch, max clamp)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || options.length === 0) return;

    const targetTop = propIndex * ITEM_HEIGHT;
    const isOutOfSync = Math.abs(el.scrollTop - targetTop) > 1.5;

    if (lastCommittedValueRef.current !== value || isOutOfSync) {
      lastCommittedValueRef.current = value;
      setVisualIndex((prev) => (prev === propIndex ? prev : propIndex));
      if (isOutOfSync) {
        scrollToIndex(propIndex, disabled || getPrefersReducedMotion() ? 'auto' : 'smooth');
      }
    }
  }, [disabled, options.length, propIndex, scrollToIndex, value]);

  // Native scrollsnapchanging / scrollsnapchange with rAF + scrollend + debounce fallback for Safari/Firefox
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

    const handleUserGestureStart = () => {
      if (programmaticTargetRef.current !== null) {
        clearProgrammaticLock();
      }
    };

    const handleSnapChanging = (event: Event) => {
      const idx = readSnapIndex(event);
      if (idx === null) return;
      setVisualIndex((prev) => (prev === idx ? prev : idx));
    };

    const handleSnapChange = (event: Event) => {
      const idx = readSnapIndex(event);
      if (idx === null) return;
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
      commitIndex(idx);
    };

    const handleScroll = () => {
      if (!hasSnapChanging && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const idx = getClosestIdx();
          setVisualIndex((prev) => (prev === idx ? prev : idx));
        });
      }

      if (!hasSnapChange) {
        if (scrollDebounceRef.current !== null) {
          window.clearTimeout(scrollDebounceRef.current);
        }
        scrollDebounceRef.current = window.setTimeout(() => {
          scrollDebounceRef.current = null;
          commitIndex(getClosestIdx());
        }, 120);
      }
    };

    const handleScrollEnd = () => {
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = null;
      }
      commitIndex(getClosestIdx());
    };

    el.addEventListener('touchstart', handleUserGestureStart, { passive: true });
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
      el.removeEventListener('touchstart', handleUserGestureStart);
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
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = null;
      }
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
    };
  }, [clearProgrammaticLock, commitIndex]);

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
              <span className="wheel-opt-num tabular">{opt.label}</span>
              {opt.unit && <span className="wheel-opt-unit">{opt.unit}</span>}
            </div>
          );
        })}
        <div className="wheel-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
