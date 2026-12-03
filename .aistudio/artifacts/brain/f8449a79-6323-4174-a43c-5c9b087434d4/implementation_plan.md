# Frosty Bite Bakery — Ultimate Performance Engineering

Transform Frosty Bite Bakery into an exceptionally fast, optimized, production-grade ecommerce application with lightweight initial loading, intelligent caching, route-based splitting, and smooth 60 FPS mobile/desktop performance.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Confirmed preferences from Phase 1 alignment govern this plan:
> 1. **Vite Manual Chunking**: Optimal vendor splitting separating React/Router, Supabase, and motion libraries.
> 2. **Client-Side LRU Caching**: Stale-while-revalidate catalog caching to eliminate duplicate Supabase queries.
> 3. **Component-Level Lazy Loading**: Defer rendering of heavy below-the-fold product grids and search modules.

---

### 1. Overview & Core Concept

- **What It Does**: Optimizes bundle sizes, memory consumption, data-fetching duplication, and initial paint times without altering any existing bakery catalog items, cart logic, Supabase database schemas, or checkout workflows.
- **Target Audience / Persona**: High-traffic mobile and desktop bakery customers and administrators on Android WebViews and slower connections.
- **Key Value**: Delivers instantaneous initial loading, zero unnecessary component mounting, buttery-smooth route transitions, and robust offline-resilient caching.

---

### 2. Performance Audit & Optimization Phases

1. **Route-Based Code Splitting & Lazy Loading**: Ensure all customer and admin pages (`HomePage`, `CategoriesPage`, `Checkout`, `Profile`, `Orders`, `AdminLayout`, `ProductDetail`, etc.) are lazy-loaded via `React.lazy` and `Suspense` with lightweight route loaders.
2. **Vite Build & Manual Chunking**: Configure `vite.config.ts` manual chunks for vendor dependencies (`react`, `supabase`, `motion`, `firebase`, `lucide`) to optimize caching and reduce initial JavaScript payload.
3. **Intelligent Caching & SWR**: Implement a lightweight in-memory LRU product/catalog cache with stale-while-revalidate semantics in `MenuContext` / `ProductsRepository` to prevent duplicate Supabase fetches during navigation.
4. **Component-Level Lazy Loading**: Defer rendering of heavy below-the-fold product grids, search overlay modules, and admin sections using intersection observers or Suspense boundaries.
5. **Image & Asset Optimization**: Enforce proper `loading="lazy"`, `fetchpriority="high"` for LCP hero elements, and robust zero-broken-image fallbacks across product cards and bestseller carousels.
6. **Regression Verification**: Run `compile_applet`, `lint_applet`, and verify complete customer and admin flows.
