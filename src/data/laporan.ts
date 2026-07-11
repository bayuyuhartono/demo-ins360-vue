import { dailyOrders, channelTotals, type Channel } from './orders'

/**
 * Revenue per day (30 days) — derived from order counts with a varying
 * average order value so the curve looks organic but stays consistent
 * with the order trend.
 */
export const dailyRevenue: { label: string; value: number }[] = dailyOrders.map((d, i) => ({
  label: d.label,
  value: d.value * (165000 + ((i * 37) % 50) * 1000),
}))

export const totalRevenue = dailyRevenue.reduce((sum, d) => sum + d.value, 0)
export const totalOrders = dailyOrders.reduce((sum, d) => sum + d.value, 0)
export const averageOrderValue = Math.round(totalRevenue / totalOrders / 1000) * 1000
export const itemsSold = Math.round(totalOrders * 1.9)

export interface ChannelPerformance {
  channel: Channel
  orders: number
  revenue: number
}

/** Channel AOV differs (B2B channels ship in bulk); scaled so the sum matches totalRevenue. */
const aovFactor: Record<Channel, number> = {
  Shopee: 0.95,
  Tokopedia: 1.0,
  'TikTok Shop': 0.88,
  Webstore: 2.6,
  Sales: 4.2,
  Konsinyasi: 1.25,
  'Authorized Dealer': 4.8,
}

const rawRevenue = channelTotals.map((c) => c.orders * aovFactor[c.channel])
const scale = totalRevenue / rawRevenue.reduce((a, b) => a + b, 0)

export const channelPerformance: ChannelPerformance[] = channelTotals.map((c, i) => ({
  channel: c.channel,
  orders: c.orders,
  revenue: Math.round((rawRevenue[i] * scale) / 100000) * 100000,
}))

export interface TopProduct {
  name: string
  sku: string
  sold: number
  revenue: number
}

/**
 * Engine 360 fulfillment funnel for today (11 Jul 2026) — pesanan masuk
 * matches the dashboard's "Pesanan hari ini".
 */
export const fulfillmentToday: { stage: string; value: number }[] = [
  { stage: 'Pesanan masuk', value: 248 },
  { stage: 'Resi dicetak', value: 236 },
  { stage: 'Barang diambil (picking)', value: 231 },
  { stage: 'Dikemas & scan IMEI', value: 227 },
  { stage: 'Diserahkan ke kurir', value: 219 },
]

/** Team Packing verification by Resi + IMEI in Engine 360, today. */
export const imeiScans = {
  scanned: 454,
  matched: 452,
  mismatched: 2,
}

export const topProducts: TopProduct[] = [
  { name: 'Insta360 X5 — Standard Bundle', sku: 'CAM-X5-STD', sold: 38, revenue: 284962000 },
  { name: 'Insta360 GO 3S', sku: 'CAM-GO3S', sold: 21, revenue: 111279000 },
  { name: 'Battery X5', sku: 'ACC-BATX5', sold: 154, revenue: 69146000 },
  { name: 'Selfie Stick 114cm', sku: 'ACC-SS114', sold: 268, revenue: 66732000 },
  { name: 'Tempered Film GO 3S', sku: 'ACC-TFGO3S', sold: 412, revenue: 36668000 },
  { name: 'Lens Guard X4', sku: 'ACC-LGX4', sold: 231, revenue: 29799000 },
]
