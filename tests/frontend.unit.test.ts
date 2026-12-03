import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { isProductPremium, filterProductsByMode, getModeCategories } from '../src/utils/productModeFilter';
import { resolveColumnCount, computeVisibleRowRange } from '../src/components/VirtualizedProductGrid';
import { optimizeImageUrl, getCloudinaryUrl, getUnsplashUrl } from '../src/components/ui/OptimizedImage';
import { shouldPrefetch } from '../src/utils/preload';
import { CacheManager } from '../src/core/cache/CacheManager';
import { CacheKeys, CacheNamespace } from '../src/core/cache/CacheKeys';
import { searchService, getLocalClientRecommendation } from '../src/services/searchService';
import type { FoodItem } from '../src/types';

const makeProduct = (overrides: Partial<FoodItem> = {}): FoodItem => ({
  id: 'prod-1',
  name: 'Belgian Chocolate Truffle Cake',
  price: 699,
  category: 'Cakes',
  description: 'Rich dark chocolate ganache cake',
  image: '/images/truffle.png',
  rating: 4.8,
  available: true,
  stock_quantity: 10,
  is_premium: false,
  ...overrides,
});

// ------------------------------------------------------------
// 1. Storefront Normal vs Luxury Mode Filtering
// ------------------------------------------------------------
test('productModeFilter isolates Luxury items in premium mode while showing all in normal mode', () => {
  const everyday = makeProduct({ id: '1', category: 'Cookies', is_premium: false });
  const luxury = makeProduct({ id: '2', category: 'Luxury Cakes', is_premium: true });

  assert.equal(isProductPremium(everyday), false);
  assert.equal(isProductPremium(luxury), true);
  assert.equal(isProductPremium(null), false);

  const all = [everyday, luxury];
  assert.equal(filterProductsByMode(all, 'normal').length, 2);
  const premOnly = filterProductsByMode(all, 'premium');
  assert.equal(premOnly.length, 1);
  assert.equal(premOnly[0].id, '2');

  assert.deepEqual(getModeCategories(all, 'normal'), ['All', 'Cookies', 'Luxury Cakes']);
  assert.deepEqual(getModeCategories(all, 'premium'), ['All', 'Luxury Cakes']);
});

// ------------------------------------------------------------
// 2. Virtualized Grid Viewport & Responsive Row Math
// ------------------------------------------------------------
test('VirtualizedProductGrid resolves breakpoints and clamps visible row ranges accurately', () => {
  const cols = { base: 1, sm: 2, lg: 3, xl: 4 };
  assert.equal(resolveColumnCount(390, cols), 1);
  assert.equal(resolveColumnCount(640, cols), 2);
  assert.equal(resolveColumnCount(1024, cols), 3);
  assert.equal(resolveColumnCount(1280, cols), 4);

  // Below-the-fold grid (hero above grid): pre-renders initial rows up to overscanRows
  const belowFold = computeVisibleRowRange({
    relativeTop: 1200,
    viewportHeight: 800,
    rowStride: 400,
    totalRows: 30,
    overscanRows: 2,
  });
  assert.deepEqual(belowFold, { startRow: 0, endRow: 2 });

  // Mid-scroll through 100 rows (~400 products on 4-col desktop)
  const midScroll = computeVisibleRowRange({
    relativeTop: -4000, // row 10 at top of viewport
    viewportHeight: 800,
    rowStride: 400,
    totalRows: 100,
    overscanRows: 2,
  });
  assert.deepEqual(midScroll, { startRow: 8, endRow: 14 });

  // Scrolled to bottom clamps cleanly to last row (index 99)
  const bottomScroll = computeVisibleRowRange({
    relativeTop: -39600,
    viewportHeight: 800,
    rowStride: 400,
    totalRows: 100,
    overscanRows: 2,
  });
  assert.deepEqual(bottomScroll, { startRow: 97, endRow: 99 });

  // Empty catalog returns { 0, 0 } safely
  assert.deepEqual(
    computeVisibleRowRange({ relativeTop: 0, viewportHeight: 800, rowStride: 400, totalRows: 0, overscanRows: 2 }),
    { startRow: 0, endRow: 0 }
  );
});

// ------------------------------------------------------------
// 3. Responsive Image Optimization & Pass-Throughs
// ------------------------------------------------------------
test('optimizeImageUrl applies WebP/Cloudinary transforms and leaves local/pre-transformed URLs untouched', () => {
  const unsplash = optimizeImageUrl('https://images.unsplash.com/photo-123?auto=format&fit=crop&q=80&w=1200', 400);
  assert.match(unsplash, /w=400/);
  assert.match(unsplash, /q=75/);
  assert.match(unsplash, /fm=webp/);

  const cloudRaw = getCloudinaryUrl('https://res.cloudinary.com/demo/image/upload/sample.jpg', { w: 480, q: 'auto', f: 'auto' });
  assert.equal(cloudRaw, 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_480,c_limit/sample.jpg');

  // Pre-transformed Cloudinary URL should not double-apply transforms
  const alreadyOpt = 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/sample.jpg';
  assert.equal(getCloudinaryUrl(alreadyOpt, { w: 480 }), alreadyOpt);

  // Local path untouched
  assert.equal(optimizeImageUrl('/images/stitch/hero-cake.png', 400), '/images/stitch/hero-cake.png');
  assert.equal(getUnsplashUrl('/local.png', { w: 200 }), '/local.png');
});

// ------------------------------------------------------------
// 4. Network-Aware Prefetch Guard (Save-Data & 2G protection)
// ------------------------------------------------------------
test('shouldPrefetch disables prefetching offline, on saveData, and on 2g/slow-2g', () => {
  const origDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const setNav = (val: any) => {
    Object.defineProperty(globalThis, 'navigator', { value: val, configurable: true, writable: true });
  };

  try {
    setNav({ onLine: false });
    assert.equal(shouldPrefetch(), false);

    setNav({ onLine: true, connection: { saveData: true, effectiveType: '4g' } });
    assert.equal(shouldPrefetch(), false);

    setNav({ onLine: true, connection: { saveData: false, effectiveType: '2g' } });
    assert.equal(shouldPrefetch(), false);

    setNav({ onLine: true, connection: { saveData: false, effectiveType: 'slow-2g' } });
    assert.equal(shouldPrefetch(), false);

    setNav({ onLine: true, connection: { saveData: false, effectiveType: '4g' } });
    assert.equal(shouldPrefetch(), true);
  } finally {
    if (origDesc) {
      Object.defineProperty(globalThis, 'navigator', origDesc);
    } else {
      delete (globalThis as any).navigator;
    }
  }
});

// ------------------------------------------------------------
// 5. CacheManager Single-Flight Deduplication & SWR Invalidation
// ------------------------------------------------------------
test('CacheManager deduplicates concurrent calls, caches SWR values, and notifies subscribers on invalidation', async () => {
  let fetchCalls = 0;
  const fetcher = async () => {
    fetchCalls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { items: ['truffle', 'croissant'], seq: fetchCalls };
  };

  // 8 simultaneous identical calls collapse into 1 fetcher invocation
  const results = await Promise.all(
    Array.from({ length: 8 }, () => CacheManager.deduplicate('unit_test_dedup', fetcher))
  );
  assert.equal(fetchCalls, 1);
  assert.ok(results.every((r) => r.seq === 1));

  // SWR stores fresh data and serves instant cache hit on second call
  await CacheManager.remove(CacheKeys.COUPONS, CacheNamespace.STORE);
  let swrFetches = 0;
  const swrFetcher = async () => {
    swrFetches += 1;
    return [{ code: 'SWEET10' }];
  };

  const first = await CacheManager.staleWhileRevalidate(CacheKeys.COUPONS, swrFetcher, CacheNamespace.STORE, {
    ttlMs: 60_000,
  });
  assert.equal(first.isFromCache, false);
  assert.equal(swrFetches, 1);

  const second = await CacheManager.staleWhileRevalidate(CacheKeys.COUPONS, swrFetcher, CacheNamespace.STORE, {
    ttlMs: 60_000,
  });
  assert.equal(second.isFromCache, true);
  assert.equal(swrFetches, 1);

  // Subscribing & invalidating notifies listener with stale metadata
  let observedStale = false;
  const unsub = CacheManager.subscribe(
    CacheKeys.COUPONS,
    CacheNamespace.STORE,
    (_data, metadata) => {
      if (metadata?.isStale) observedStale = true;
    }
  );
  await CacheManager.invalidate(CacheKeys.COUPONS, CacheNamespace.STORE);
  unsub();
  assert.equal(observedStale, true);

  await CacheManager.remove(CacheKeys.COUPONS, CacheNamespace.STORE);
});

// ------------------------------------------------------------
// 6. Search Service Local Ranking, Abort Safety & Result Caching
// ------------------------------------------------------------
test('searchService ranks exact/prefix matches, respects AbortSignal, and caches AI responses', async () => {
  const catalog: FoodItem[] = [
    makeProduct({ id: 'c1', name: 'Chocolate Truffle Cake', category: 'Cakes', tags: ['bestseller', 'chocolate'] }),
    makeProduct({ id: 'c2', name: 'Dark Chocolate Brownie', category: 'Brownies', tags: ['chocolate', 'fudge'] }),
    makeProduct({ id: 'c3', name: 'Classic Croissant', category: 'Pastries', tags: ['butter', 'flaky'] }),
  ];

  const ranked = searchService.filterAndRankItems(catalog, 'chocolate truffle');
  assert.ok(ranked.length >= 1);
  assert.equal(ranked[0].id, 'c1');

  // Local client recommendation never breaks offline
  const localRec = getLocalClientRecommendation('birthday anniversary cake', catalog);
  assert.ok(localRec !== null);
  assert.equal(localRec.bestMatchId, 'c1');

  // Mocked fetch verifies cache hit + AbortSignal short-circuit
  const origFetch = globalThis.fetch;
  let apiCalls = 0;
  globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    apiCalls += 1;
    return new Response(JSON.stringify({ suggestions: ['Chocolate Truffle Cake', 'Chocolate Brownie'] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    // Aborted controller returns empty immediately without network call
    const abortedController = new AbortController();
    abortedController.abort();
    const abortedRes = await searchService.getAiSuggestions('aborted query test', catalog, abortedController.signal);
    assert.deepEqual(abortedRes, []);
    assert.equal(apiCalls, 0);

    // First valid call hits API once, second identical call hits bounded LRU cache
    const firstSuggestions = await searchService.getAiSuggestions('choco cache key', catalog);
    const secondSuggestions = await searchService.getAiSuggestions('CHOCO CACHE KEY', catalog);
    assert.deepEqual(firstSuggestions, ['Chocolate Truffle Cake', 'Chocolate Brownie']);
    assert.deepEqual(secondSuggestions, firstSuggestions);
    assert.equal(apiCalls, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

// ------------------------------------------------------------
// 7. Build Output Isolation Regression Guard
// ------------------------------------------------------------
test('built dist/index.html preloads exclude heavy deferred vendor chunks', () => {
  const htmlPath = path.resolve('dist/index.html');
  if (!fs.existsSync(htmlPath)) {
    return; // Build check skips gracefully if run before vite build
  }

  const html = fs.readFileSync(htmlPath, 'utf8');
  const head = html.split('</head>')[0] || html;
  const hrefs = [...head.matchAll(/href="\/assets\/([^"]+)"/g)].map((m) => m[1]);

  const forbiddenInInitialHead = [
    /firebase/i,
    /vendor-charts/i,
    /vendor-lottie/i,
    /vendor-maps/i,
    /vendor-qrcode/i,
    /vendor-dicebear/i,
    /vendor-motion/i,
  ];

  for (const href of hrefs) {
    for (const pattern of forbiddenInInitialHead) {
      assert.equal(
        pattern.test(href),
        false,
        `Unexpected heavy asset "${href}" preloaded/linked in initial <head> (matched ${pattern})`
      );
    }
  }
});
