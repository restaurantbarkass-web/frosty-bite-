import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface ResponsiveColumns {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

export interface VirtualizedProductGridProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  getItemKey?: (item: T, index: number) => string | number;
  gridClassName?: string;
  virtualizeThreshold?: number;
  overscanRows?: number;
  columns?: ResponsiveColumns;
  estimatedRowHeight?: number;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}

const DEFAULT_COLUMNS: ResponsiveColumns = {
  base: 1,
  sm: 2,
  lg: 3,
};

export function resolveColumnCount(width: number, columns: ResponsiveColumns): number {
  const base = columns.base ?? 1;
  const sm = columns.sm ?? base;
  const md = columns.md ?? sm;
  const lg = columns.lg ?? md;
  const xl = columns.xl ?? lg;

  if (width >= 1280) return xl;
  if (width >= 1024) return lg;
  if (width >= 768) return md;
  if (width >= 640) return sm;
  return base;
}

export function computeVisibleRowRange(params: {
  relativeTop: number;
  viewportHeight: number;
  rowStride: number;
  totalRows: number;
  overscanRows: number;
}): { startRow: number; endRow: number } {
  if (params.totalRows <= 0) {
    return { startRow: 0, endRow: 0 };
  }
  const effectiveStride = Math.max(120, params.rowStride);
  const visibleStartPx = Math.max(0, -params.relativeTop);
  const visibleEndPx = Math.max(0, params.viewportHeight - params.relativeTop);
  const maxRowIndex = Math.max(0, params.totalRows - 1);

  const rawStart = Math.floor(visibleStartPx / effectiveStride) - params.overscanRows;
  const rawEnd =
    visibleEndPx <= 0
      ? Math.min(maxRowIndex, Math.max(1, params.overscanRows))
      : Math.ceil(visibleEndPx / effectiveStride) + params.overscanRows;

  const startRow = Math.max(0, Math.min(maxRowIndex, rawStart));
  const endRow = Math.max(startRow, Math.min(maxRowIndex, rawEnd));
  return { startRow, endRow };
}

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let current = el?.parentElement ?? null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Lightweight responsive virtualized product grid.
 * Falls back to a normal CSS Grid for small collections (<= virtualizeThreshold)
 * and renders only visible rows + overscan buffer rows for large catalogs.
 */
export function VirtualizedProductGrid<T>({
  items,
  renderItem,
  getItemKey,
  gridClassName = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8',
  virtualizeThreshold = 18,
  overscanRows = 2,
  columns = DEFAULT_COLUMNS,
  estimatedRowHeight = 380,
  scrollContainerRef,
  className = '',
}: VirtualizedProductGridProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerGridRef = useRef<HTMLDivElement | null>(null);

  const shouldVirtualize = items.length > virtualizeThreshold;

  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );
  const [rowStride, setRowStride] = useState<number>(estimatedRowHeight);
  const [rowGap, setRowGap] = useState<number>(24);
  const [visibleRange, setVisibleRange] = useState<{ startRow: number; endRow: number }>(() => ({
    startRow: 0,
    endRow: Math.max(0, overscanRows * 2),
  }));

  const colCount = useMemo(
    () => Math.max(1, resolveColumnCount(viewportWidth, columns)),
    [viewportWidth, columns]
  );

  const totalRows = useMemo(
    () => (colCount > 0 ? Math.ceil(items.length / colCount) : 0),
    [items.length, colCount]
  );

  const recalculateVisibleRows = useCallback(() => {
    if (!shouldVirtualize) return;
    const containerEl = containerRef.current;
    if (!containerEl) return;

    const scrollParent =
      scrollContainerRef?.current ?? findScrollParent(containerEl);

    let relativeTop: number;
    let viewportHeight: number;

    if (scrollParent) {
      const containerRect = containerEl.getBoundingClientRect();
      const scrollRect = scrollParent.getBoundingClientRect();
      relativeTop = containerRect.top - scrollRect.top;
      viewportHeight = scrollParent.clientHeight || window.innerHeight;
    } else {
      relativeTop = containerEl.getBoundingClientRect().top;
      viewportHeight = window.innerHeight || 800;
    }

    const { startRow, endRow } = computeVisibleRowRange({
      relativeTop,
      viewportHeight,
      rowStride,
      totalRows,
      overscanRows,
    });

    setVisibleRange((prev) =>
      prev.startRow === startRow && prev.endRow === endRow
        ? prev
        : { startRow, endRow }
    );
  }, [shouldVirtualize, scrollContainerRef, rowStride, totalRows, overscanRows]);

  const measureGridMetrics = useCallback(() => {
    if (!shouldVirtualize) return;
    const innerEl = innerGridRef.current;
    if (!innerEl) return;

    const computed = window.getComputedStyle(innerEl);
    const parsedGap = parseFloat(computed.rowGap || computed.gap || '24');
    const resolvedGap = Number.isFinite(parsedGap) ? parsedGap : 24;

    const children = innerEl.children;
    if (children.length === 0) return;

    const firstEl = children[0] as HTMLElement;
    let nextStride = firstEl.offsetHeight + resolvedGap;

    if (children.length > colCount) {
      const secondRowEl = children[colCount] as HTMLElement;
      const offsetDiff = secondRowEl.offsetTop - firstEl.offsetTop;
      if (offsetDiff > 80) {
        nextStride = offsetDiff;
      }
    } else {
      let maxHeightInRow = 0;
      for (let i = 0; i < children.length; i++) {
        const h = (children[i] as HTMLElement).offsetHeight;
        if (h > maxHeightInRow) maxHeightInRow = h;
      }
      if (maxHeightInRow > 80) {
        nextStride = maxHeightInRow + resolvedGap;
      }
    }

    if (nextStride >= 100) {
      setRowGap((prev) => (Math.abs(prev - resolvedGap) >= 1 ? resolvedGap : prev));
      setRowStride((prev) => (Math.abs(prev - nextStride) >= 2 ? nextStride : prev));
    }
  }, [shouldVirtualize, colCount]);

  // Listen to scroll and resize via rAF-throttled handlers only when virtualized
  useEffect(() => {
    if (!shouldVirtualize) return;

    let rafId: number | null = null;
    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        recalculateVisibleRows();
      });
    };

    const handleResize = () => {
      setViewportWidth(window.innerWidth);
      scheduleUpdate();
    };

    const scrollParent =
      scrollContainerRef?.current ?? findScrollParent(containerRef.current);

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    if (scrollParent) {
      scrollParent.addEventListener('scroll', scheduleUpdate, { passive: true });
    }

    recalculateVisibleRows();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      if (scrollParent) {
        scrollParent.removeEventListener('scroll', scheduleUpdate);
      }
    };
  }, [shouldVirtualize, scrollContainerRef, recalculateVisibleRows]);

  // Observe rendered grid rows to keep stride aligned across responsive breakpoints
  useEffect(() => {
    if (!shouldVirtualize) return;
    const innerEl = innerGridRef.current;
    if (!innerEl) return;

    measureGridMetrics();

    if (typeof ResizeObserver === 'undefined') return;
    let frameId: number | null = null;
    const ro = new ResizeObserver(() => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        measureGridMetrics();
        recalculateVisibleRows();
      });
    });

    ro.observe(innerEl);
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      ro.disconnect();
    };
  }, [shouldVirtualize, items.length, colCount, measureGridMetrics, recalculateVisibleRows]);

  // Fast path: small lists render directly without virtualization overhead
  if (!shouldVirtualize) {
    return (
      <div className={gridClassName}>
        {items.map((item, idx) => (
          <React.Fragment key={getItemKey ? getItemKey(item, idx) : idx}>
            {renderItem(item, idx)}
          </React.Fragment>
        ))}
      </div>
    );
  }

  const clampedStartRow = Math.max(0, Math.min(Math.max(0, totalRows - 1), visibleRange.startRow));
  const clampedEndRow = Math.max(
    clampedStartRow,
    Math.min(Math.max(0, totalRows - 1), visibleRange.endRow)
  );

  const startIndex = clampedStartRow * colCount;
  const endIndex = Math.min(items.length, (clampedEndRow + 1) * colCount);
  const visibleItems = items.slice(startIndex, endIndex);

  const totalHeight = Math.max(0, totalRows * rowStride - rowGap);
  const topOffset = clampedStartRow * rowStride;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      style={{ height: `${totalHeight}px` }}
    >
      <div
        ref={innerGridRef}
        className={gridClassName}
        style={{
          transform: `translate3d(0, ${topOffset}px, 0)`,
          willChange: 'transform',
        }}
      >
        {visibleItems.map((item, localIdx) => {
          const absoluteIdx = startIndex + localIdx;
          return (
            <React.Fragment key={getItemKey ? getItemKey(item, absoluteIdx) : absoluteIdx}>
              {renderItem(item, absoluteIdx)}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export default VirtualizedProductGrid;
