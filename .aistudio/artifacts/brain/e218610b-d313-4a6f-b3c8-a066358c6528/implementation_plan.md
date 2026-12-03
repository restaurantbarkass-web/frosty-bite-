# Frosty Bite — Floating Smart Cart Experience

Keep customers shopping seamlessly on their current page when adding items by replacing automatic cart-drawer opening with a live, animated `FloatingCartBar` anchored cleanly above the bottom navigation.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Confirmed product and visual choices from Phase 1 alignment govern this plan, overriding any dark-theme defaults in the original brief.

- **Visual Theme (Confirmed)**: **Always use Everyday cream and coral theme** across both Everyday Collection and Luxury Collection modes, matching the storefront's warm cream surface (`#FAF8F5` / white), espresso ink, and coral (`#E76A54`) primary accent.
- **View Cart Action (Confirmed)**: **Open existing cart drawer on current page** via the shared cart context when tapping `VIEW CART`, preserving scroll position, active filters, and browsing context instead of redirecting away.
- **Scroll & Viewport Positioning (Updated per User Feedback)**: **Sit cleanly above `BottomNav` when visible, and smoothly glide down to take `BottomNav`'s exact bottom slot whenever `BottomNav` hides** (both when `BottomNav` hides during downward mobile scroll and on desktop screens or pages where `BottomNav` is hidden).

---

### 1. Overview & Core Concept

- **What It Does**: Eliminates the jarring interruption where adding a treat immediately slides open the cart drawer, replacing it with silent live state updates and an interactive floating cart summary bar (`FloatingCartBar`) showing the cart icon, total item quantity, total payable price, and a `VIEW CART →` button.
- **Target Audience / Persona**: Everyday and Luxury Frosty Bite shoppers browsing multiple cakes, pastries, or deals on mobile touch devices and desktop browsers who want continuous browsing paired with one-tap cart access.
- **Key Value**: Lets customers build multi-item boxes uninterrupted while keeping live item counts, discount-adjusted totals, and one-tap checkout readiness anchored in the natural thumb zone.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **First Item Added**: Customer taps **Add** on any product card, bestseller strip, search quick-add, or campaign grid item → item enters the shared cart state, toast & fly-to-cart feedback run as before, the cart drawer stays closed, and `FloatingCartBar` slides smoothly upward into view above the bottom dock.
  2. **Adding / Adjusting Items**: Customer keeps scrolling or switches between categories, offers, or Everyday/Luxury modes → tapping **Add** or `+`/`−` updates total item quantity (sum of quantities, e.g., 2 + 1 = 3) and total price in place while pulsing the cart icon and item count.
  3. **Opening the Cart**: Customer taps `VIEW CART →` on `FloatingCartBar` → the existing slide-over cart drawer opens directly over the current page with full itemized controls, suggestions, coupon breakdown, and checkout button intact; `FloatingCartBar` steps aside while the drawer is open.
  4. **Cart Emptied / Restricted Flows**: When all items are removed or the cart is cleared, `FloatingCartBar` slides smoothly down and unmounts; it never renders on Checkout, UPI Payment, Order Tracking/Confirmation, Feedback, Loyalty, Auth, Admin, or Product Detail (which already carries a fixed bottom purchase bar).

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Warm artisanal patisserie utility bar — crisp, airy, tactile, and seamlessly paired with the existing floating bottom dock.
  - *Color Palette & Mood*: Crisp warm-white frosted surface (`--card` `#ffffff` over `#FAF8F5` cream atmosphere) with subtle `#EFE8DD` hairline border, soft warm elevation shadow, deep espresso ink (`#1c1917`), muted warm stone labels (`#78716c`), and `#E76A54` coral focal accents on the cart icon badge and `VIEW CART →` CTA.
  - *Typography & Hierarchy*: Existing app display & sans pairing (`Inter` / geometric headings), tabular numerals (`tabular-nums`) for total price (`₹450`) and item quantity so numbers never jitter horizontally during updates, with crisp single-line `whitespace-nowrap` labels and `≥ 44px` tap height.
  - *Layout & Dynamic Safe Positioning*:
    - **Mobile (`< md`) — Dock Visible**: Full-width floating bar with `12px` (`inset-x-3`) safe horizontal margins anchored cleanly **above** the floating bottom navigation (`~74px` vertical offset above safe-area bottom), keeping both controls compact (`~54px` tall) and non-overlapping.
    - **Mobile (`< md`) — Dock Hidden on Scroll**: When `BottomNav` slides down out of view on downward scroll, `FloatingCartBar` smoothly translates downward (`translateY`) in sync (`~320ms cubic-bezier(0.16, 1, 0.3, 1)`) to occupy `BottomNav`'s exact safe-area bottom slot (`max(12px, env(safe-area-inset-bottom) + 8px)`), maximizing screen space while keeping cart access one thumb-tap away. When the user scrolls up or pauses and `BottomNav` reappears, `FloatingCartBar` smoothly glides back above it.
    - **Desktop (`md+`) & Dock-Free Eligible Views**: Centered compact floating bar (`max-w-lg`, `bottom-6`) sitting directly in the clean bottom slot where `BottomNav` is hidden.

- **Interactive Feedback & Motion**:
  - *First Appearance / Removal*: Compositor-only upward slide (`translateY` + `opacity` + subtle `scale` `0.96 → 1`) via `cubic-bezier(0.16, 1, 0.3, 1)` settling cleanly within `~220ms`, and smooth downward exit when `totalItems === 0`.
  - *Dock-Sync Vertical Glide*: Smooth GPU-composited `transform` (`translateY`) transition synced with `BottomNav` hide/show state so vertical repositioning never triggers layout thrashing.
  - *Live Increment Reaction*: Crisp `180ms` spring nudge on the shopping cart icon and item counter whenever quantity increases, plus smooth total update with zero layout shift.
  - *Accessibility & Performance*: Honors `prefers-reduced-motion` and the app's `perf-tier-low` mode, uses GPU-composited `transform`/`opacity` only, and cleans up all animation timers and scroll listeners on unmount.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Decouple Drawer Auto-Open in Shared Cart Provider**:
  - *Chosen Approach*: Remove automatic drawer-opening from the shared `addToCart` mutation (and from Search Quick Add), while keeping explicit "Buy Now" and "Reorder" flows untouched.
  - *Why*: Guarantees consistent non-disruptive browsing across every catalog card, campaign card, bestseller carousel, and product page without duplicating handlers.
  - *Alternatives Considered*: Editing every call site individually with custom flags — rejected as brittle and prone to missed entry points.

- **Decision 2 — Single Shared Cart Context & Pricing Pipeline**:
  - *Chosen Approach*: Bind `FloatingCartBar` directly to the existing `CartContext` (`totalItems`, `totalPrice`, `isCartOpen`, `setIsCartOpen`) backed by existing `localStorage` + IndexedDB persistence.
  - *Why*: Item counts automatically sum total quantities (`sum(item.quantity)`), totals reflect active coupons/discounts automatically, and switching between Everyday and Luxury collections never clears or desynchronizes cart contents.
  - *Alternatives Considered*: Maintaining a local summary cache or separate bar store — rejected to strictly avoid dual sources of truth.

- **Decision 3 — Coordinated Bottom-Slot Handoff & Route Eligibility**:
  - *Chosen Approach*: Share `BottomNav` visibility state cleanly inside the app shell (synced with mobile scroll hide/show, route visibility, and desktop `md+` breakpoint) and mount `FloatingCartBar` globally inside the app shell alongside the cart drawer and bottom dock. When `BottomNav` is visible, `FloatingCartBar` floats above it; when `BottomNav` hides on downward mobile scroll or on desktop/profile views, `FloatingCartBar` smoothly translates down to occupy the bottom slot. Still hide `FloatingCartBar` entirely on Checkout, UPI Payment, Order Tracking/Confirmation, Feedback, Loyalty, Auth, Admin, Open Cart Drawer, Fullscreen Search, and Product Detail (which has its own fixed purchase bar).
  - *Why*: Avoids floating-bar gaps when scrolling down on mobile, prevents z-index or double-bar collisions, and keeps 60 FPS GPU-composited motion across Android WebView and desktop browsers.
  - *Alternatives Considered*: Keeping `FloatingCartBar` locked at a permanent high `bottom` offset even when `BottomNav` hides — rejected because it leaves an awkward empty void beneath the cart bar while scrolling.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Shared Cart Context & Persistence                    │
│  CartState (cart[], totalItems = Σqty, totalPrice = subtotal - disc)    │
│  CartActions (addToCart [no auto-open], updateQuantity, setIsCartOpen)  │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ live state updates                      │ open drawer
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│   Customer Storefront Triggers│         │  App Shell Dock Coordinator   │
│  • Product / Premium Cards    │         │  • Tracks BottomNav Visible   │
│  • Bestsellers Carousel       │         │    (Scroll Up / Pause vs Hide │
│  • Search Quick Add           │         │     on Scroll Down / Desktop) │
│  • Campaign / Offers / PDP    │         │  • Route & Modal Eligibility  │
└───────────────────────────────┘         └───────────────┬───────────────┘
                                                          │ renders when
                                                          │ totalItems > 0
                                                          ▼
                                          ┌───────────────────────────────┐
                                          │       FloatingCartBar         │
                                          │  ┌─────────────────────────┐  │
                                          │  │ 🛒  N ITEMS      ₹Total │  │
                                          │  │             VIEW CART → │  │
                                          │  └─────────────────────────┘  │
                                          │  • Cream & Coral Theme        │
                                          │  • Dock Shown → Above Dock    │
                                          │  • Dock Hidden / Desktop →    │
                                          │    Glides Down to Bottom Slot │
                                          └───────────────┬───────────────┘
                                                          │ click VIEW CART
                                                          ▼
                                          ┌───────────────────────────────┐
                                          │   Existing Slide Cart Drawer  │
                                          │   & Checkout Pipeline         │
                                          └───────────────────────────────┘
```

- **Data Model & State**:
  - Consumes `totalItems` (`Σ cart[i].quantity`), `totalPrice` (coupon-adjusted subtotal), and `isCartOpen` directly from existing cart state without altering product IDs, product variations, Supabase syncing, or persistence storage keys.
  - Mode switching (`normal` ↔ `premium`) updates only catalog presentation and never mutates cart state.

- **Interactive Component & State Mapping**:
  - **Add to Cart Controls**: Trigger `addToCart(item)` → update `cart` array, play sound/haptics & flying-cart feedback, show non-blocking toast, keep user on current route with drawer closed.
  - **Explicit Buy Now / View Cart Controls**: Keep opening checkout or setting `isCartOpen(true)` immediately so quick-checkout shortcuts continue working seamlessly.
  - **`FloatingCartBar`**: Reacts to `totalItems` transitions (`0 → >0` slides in; `n → n+1` animates icon/count badge and updates tabular total; `>0 → 0` slides down smoothly). Tapping `VIEW CART →` triggers `setIsCartOpen(true)` on the current page.
