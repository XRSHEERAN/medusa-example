# Meta Pixel — Medusa storefront (drop-in)

Pixel: **sheeraq888** (`686368660695203`)

This repo is a Docker starter template, so there is no runnable storefront
app here to install into. These files are drop-in for the generated
`nextjs-starter-medusa` storefront (per the README flow: generate the
storefront, then copy this repo's `storefront/` over it).

## Files

- `src/lib/meta-pixel.ts` — typed event helpers
  (`trackPageView`, `trackViewContent`, `trackAddToCart`,
  `trackInitiateCheckout`, `trackPurchase`, generic `trackMetaEvent`).
  Each returns the `event_id` used, for later Conversions API dedup.
- `src/modules/meta-pixel/components/meta-pixel/index.tsx` — loads
  `fbevents.js`, inits the pixel, fires `PageView` on load and on every
  client-side route change.

## Install in the generated storefront

1. Copy `storefront/src/` into the storefront root (paths already match the
   starter's `@lib/*` and `@modules/*` aliases).
2. Mount the component once in `src/app/layout.tsx`:

   ```tsx
   import MetaPixel from "@modules/meta-pixel/components/meta-pixel"
   // ...
   <body>
     <MetaPixel />
     {children}
   </body>
   ```

3. Optional: set `NEXT_PUBLIC_META_PIXEL_ID` to override the default
   sheeraq888 ID. `NEXT_PUBLIC_*` values are baked in at build time; the
   Dockerfile builder stage and `compose.storefront.yaml` already pass it
   through with the sheeraq888 default.

## Wiring commerce events

Medusa v2 amounts are in major currency units (e.g. `49.99`), which is what
Meta expects for `value` — pass them as-is, do not divide by 100.

```tsx
import {
  trackViewContent,
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
} from "@lib/meta-pixel"

// Product page
trackViewContent({ id: product.id, name: product.title, value, currency })

// Add-to-cart handler
trackAddToCart({ id: variant.id, value: unitPrice, currency, quantity })

// Checkout page mount
trackInitiateCheckout({ value: cart.total, currency: cart.currency_code,
                        numItems, contentIds })

// Order confirmation page
trackPurchase({ orderId: order.id, value: order.total,
                currency: order.currency_code, numItems, contentIds })
```

`trackPurchase` uses a deterministic `event_id` (`purchase-<orderId>`), so a
confirmation-page refresh — or a matching server-side Conversions API event
sent later with the same ID — dedupes instead of double-counting.

## Verify

After deploying the real storefront: open the site, then check Events
Manager → sheeraq888 → Test Events (or the Meta Pixel Helper extension) for
`PageView`, and walk product → cart → checkout → confirmation for the
commerce events. Nothing can be verified live from this template repo alone.

## Consent note

No consent manager exists in the starter, so the pixel fires on load. If you
add one, gate the component (or call `fbq('consent', 'revoke')` before init
and `'grant'` on acceptance) — do not default consent to granted.
