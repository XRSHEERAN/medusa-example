/**
 * Meta Pixel helpers for the Medusa Next.js storefront.
 *
 * Pixel: sheeraq888 (686368660695203). Override per environment with
 * NEXT_PUBLIC_META_PIXEL_ID (baked in at build time by Next.js).
 *
 * Every helper returns the event_id used, so the same ID can be sent with a
 * server-side Conversions API event later for deduplication.
 */

export const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "686368660695203"

type Fbq = (...args: unknown[]) => void

declare global {
  interface Window {
    fbq?: Fbq
  }
}

export type MetaPixelEvent =
  | "PageView"
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "Purchase"
  | "CompleteRegistration"
  | "Lead"

export interface CommerceEventParams {
  content_ids?: string[]
  content_name?: string
  content_type?: string
  contents?: Array<{ id: string; quantity: number; item_price?: number }>
  currency?: string
  num_items?: number
  value?: number
  [key: string]: unknown
}

function newEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function trackMetaEvent(
  event: MetaPixelEvent,
  params: CommerceEventParams = {},
  options: { eventId?: string } = {}
): string | undefined {
  if (typeof window === "undefined" || !window.fbq) {
    return undefined
  }
  const eventId = options.eventId ?? newEventId()
  window.fbq("track", event, params, { eventID: eventId })
  return eventId
}

export function trackPageView(): string | undefined {
  return trackMetaEvent("PageView")
}

export function trackViewContent(params: {
  id: string
  name?: string
  value?: number
  currency?: string
}): string | undefined {
  return trackMetaEvent("ViewContent", {
    content_ids: [params.id],
    content_name: params.name,
    content_type: "product",
    currency: params.currency,
    value: params.value,
  })
}

export function trackAddToCart(params: {
  id: string
  name?: string
  value?: number
  currency?: string
  quantity?: number
}): string | undefined {
  const quantity = params.quantity ?? 1
  return trackMetaEvent("AddToCart", {
    content_ids: [params.id],
    content_name: params.name,
    content_type: "product",
    contents: [{ id: params.id, quantity, item_price: params.value }],
    currency: params.currency,
    num_items: quantity,
    value:
      params.value !== undefined ? params.value * quantity : undefined,
  })
}

export function trackInitiateCheckout(params: {
  value?: number
  currency?: string
  numItems?: number
  contentIds?: string[]
}): string | undefined {
  return trackMetaEvent("InitiateCheckout", {
    content_ids: params.contentIds,
    content_type: "product",
    currency: params.currency,
    num_items: params.numItems,
    value: params.value,
  })
}

export function trackPurchase(params: {
  orderId: string
  value: number
  currency: string
  numItems?: number
  contentIds?: string[]
}): string | undefined {
  // Deterministic event_id: refreshing the confirmation page (or sending the
  // same order via Conversions API later) dedupes against this event.
  return trackMetaEvent(
    "Purchase",
    {
      content_ids: params.contentIds,
      content_type: "product",
      currency: params.currency,
      num_items: params.numItems,
      value: params.value,
    },
    { eventId: `purchase-${params.orderId}` }
  )
}
