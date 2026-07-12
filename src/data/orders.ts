import { computed, reactive } from 'vue'
import { fmtN, locale } from '../i18n'

export type OrderStatus =
  | 'Baru'
  | 'Siap Kirim'
  | 'Dikirim'
  | 'Selesai'
  | 'Dibatalkan'

export type Channel =
  | 'Shopee'
  | 'Tokopedia'
  | 'TikTok Shop'
  | 'Webstore'
  | 'Sales'
  | 'Konsinyasi'
  | 'Authorized Dealer'

export interface OrderItem {
  name: string
  qty: number
  price: number
  /** Serial numbers for camera units — Engine 360 verifies picking/packing by Resi + IMEI. */
  imei?: string[]
}

export type PackingSkipReason = 'Kamera Rusak' | 'Barang Nilai Rendah' | 'Lainnya'

/** Proof-of-packing evidence attached by the Packing team before an order ships. */
export interface PackingRecord {
  recordedAt: string
  durationSec: number
  verified: boolean
  skipped: boolean
  skipReason?: PackingSkipReason
}

export interface Order {
  id: string
  channel: Channel
  store: string
  customer: string
  phone: string
  address: string
  courier: string
  awb?: string
  /** Purchase Order number — B2B orders (Sales / Konsinyasi / Authorized Dealer) enter Engine 360 via PO. */
  po?: string
  payment: string
  status: OrderStatus
  date: string
  products: OrderItem[]
  items: number
  total: number
  packing?: PackingRecord
}

export const channelInitials: Record<Channel, string> = {
  Shopee: 'S',
  Tokopedia: 'T',
  'TikTok Shop': 'TT',
  Webstore: 'W',
  Sales: 'SL',
  Konsinyasi: 'KS',
  'Authorized Dealer': 'AD',
}

export const channelTypes: Record<Channel, string> = {
  Shopee: 'Marketplace',
  Tokopedia: 'Marketplace',
  'TikTok Shop': 'Marketplace',
  Webstore: 'Online Store',
  Sales: 'Direct Sales B2B',
  Konsinyasi: 'Mitra Konsinyasi',
  'Authorized Dealer': 'Dealer Resmi',
}

type OrderSeed = Omit<Order, 'items' | 'total'>

const seeds: OrderSeed[] = [
  {
    id: 'INV/20260711/001', channel: 'Shopee', store: 'Insta Official', customer: 'Rini Kuntari',
    phone: '+62 812-3456-7801', address: 'Jl. Kemang Raya No. 12, Jakarta Selatan',
    courier: 'SPX Express', payment: 'ShopeePay', status: 'Baru', date: '11 Jul 2026, 09:41',
    products: [
      { name: 'Selfie Stick 114cm', qty: 1, price: 249000 },
      { name: 'Lens Guard X4', qty: 1, price: 129000 },
      { name: 'Tempered Film GO 3S', qty: 1, price: 89000 },
    ],
  },
  {
    id: 'INV/20260711/002', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Budi Santoso',
    phone: '+62 813-2201-4455', address: 'Jl. Tebet Barat Dalam No. 8, Jakarta Selatan',
    courier: 'GoSend', payment: 'GoPay', status: 'Baru', date: '11 Jul 2026, 09:18',
    products: [{ name: 'Lens Guard X4', qty: 1, price: 129000 }],
  },
  {
    id: 'INV/20260711/003', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Sari Dewi',
    phone: '+62 857-9910-2233', address: 'Jl. Margonda Raya No. 45, Depok',
    courier: 'J&T Express', payment: 'Saldo TikTok Shop', status: 'Baru', date: '11 Jul 2026, 08:55',
    products: [
      { name: 'Carrying Case Mini', qty: 1, price: 189000 },
      { name: 'Tempered Film GO 3S', qty: 1, price: 89000 },
    ],
  },
  {
    id: 'INV/20260711/005', channel: 'Webstore', store: 'insta.co.id', customer: 'Kartika Sari',
    phone: '+62 811-8899-0011', address: 'Jl. Dago Asri II No. 3, Bandung',
    courier: 'JNE REG', payment: 'QRIS', status: 'Baru', date: '11 Jul 2026, 08:31',
    products: [
      { name: 'Insta360 X5 — Standard Bundle', qty: 1, price: 7499000, imei: ['356901224418823'] },
    ],
  },
  {
    id: 'INV/20260711/006', channel: 'Shopee', store: 'Insta Store SBY', customer: 'Lukman Hakim',
    phone: '+62 812-5566-7788', address: 'Jl. Raya Darmo No. 101, Surabaya',
    courier: 'SPX Express', payment: 'ShopeePay', status: 'Baru', date: '11 Jul 2026, 07:58',
    products: [{ name: 'Battery X5', qty: 2, price: 449000 }],
  },
  {
    id: 'INV/20260711/007', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Mega Lestari',
    phone: '+62 856-1122-3344', address: 'Jl. Kelapa Gading Boulevard No. 20, Jakarta Utara',
    courier: 'SiCepat REG', payment: 'GoPay', status: 'Baru', date: '11 Jul 2026, 07:12',
    products: [{ name: 'Magnetic Pendant', qty: 1, price: 279000 }],
  },
  {
    id: 'INV/20260711/008', channel: 'Sales', store: 'Tim Sales B2B', customer: 'PT Media Kreasi Nusantara',
    phone: '+62 21-5290-1188', address: 'Menara Sentraya Lt. 12, Jl. Iskandarsyah Raya, Jakarta Selatan',
    courier: 'Ekspedisi Cargo', po: 'PO/2026/07/0421', payment: 'Term 30 Hari', status: 'Baru', date: '11 Jul 2026, 06:40',
    products: [
      { name: 'Insta360 X5 — Standard Bundle', qty: 2, price: 7499000, imei: ['356901224419107', '356901224419111'] },
      { name: 'Selfie Stick 114cm', qty: 5, price: 249000 },
    ],
  },
  {
    id: 'INV/20260711/004', channel: 'Shopee', store: 'Insta Official', customer: 'Ahmad Fauzi',
    phone: '+62 812-9988-7766', address: 'Jl. Cihampelas No. 160, Bandung',
    courier: 'SPX Express', payment: 'ShopeePay', status: 'Siap Kirim', date: '11 Jul 2026, 08:02',
    products: [
      { name: 'Lens Guard X4', qty: 2, price: 129000 },
      { name: 'Tempered Film GO 3S', qty: 2, price: 89000 },
      { name: 'Carrying Case Mini', qty: 1, price: 189000 },
    ],
  },
  {
    id: 'INV/20260710/099', channel: 'Konsinyasi', store: 'Mitra Konsinyasi', customer: 'Toko Kamera Sejahtera',
    phone: '+62 22-4203-7766', address: 'Jl. ABC No. 58, Bandung',
    courier: 'Kurir Internal', po: 'PO/2026/07/0398', payment: 'Konsinyasi', status: 'Siap Kirim', date: '10 Jul 2026, 22:47',
    packing: { recordedAt: '11 Jul 2026, 07:40', durationSec: 61, verified: true, skipped: false },
    products: [
      { name: 'Insta360 GO 3S', qty: 1, price: 5299000, imei: ['352114559012388'] },
      { name: 'Tempered Film GO 3S', qty: 6, price: 89000 },
      { name: 'Carrying Case Mini', qty: 3, price: 189000 },
    ],
  },
  {
    id: 'INV/20260710/098', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Nanda Pratama',
    phone: '+62 838-4455-6677', address: 'Jl. Pahlawan No. 7, Semarang',
    courier: 'J&T Express', payment: 'COD', status: 'Siap Kirim', date: '10 Jul 2026, 22:05',
    packing: { recordedAt: '11 Jul 2026, 07:15', durationSec: 0, verified: true, skipped: true, skipReason: 'Barang Nilai Rendah' },
    products: [
      { name: 'Bike Handlebar Mount', qty: 1, price: 259000 },
      { name: 'Chest Strap Mount', qty: 1, price: 219000 },
    ],
  },
  {
    id: 'INV/20260710/097', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Maya Kusuma',
    phone: '+62 821-3344-5566', address: 'Jl. Basuki Rahmat No. 88, Surabaya',
    courier: 'J&T Express', payment: 'COD', status: 'Siap Kirim', date: '10 Jul 2026, 21:34',
    products: [
      { name: 'Invisible Selfie Stick 85cm', qty: 1, price: 199000 },
      { name: 'Tempered Film GO 3S', qty: 1, price: 89000 },
    ],
  },
  {
    id: 'INV/20260710/096', channel: 'Webstore', store: 'insta.co.id', customer: 'Dian Pertiwi',
    phone: '+62 811-2233-9900', address: 'Jl. Gejayan No. 15, Yogyakarta',
    courier: 'JNE REG', payment: 'Transfer Bank', status: 'Siap Kirim', date: '10 Jul 2026, 20:11',
    products: [
      { name: 'ND Filter Set X5', qty: 1, price: 349000 },
      { name: 'Battery X5', qty: 1, price: 449000 },
      { name: 'Tempered Film GO 3S', qty: 1, price: 89000 },
      { name: 'Carrying Case Mini', qty: 1, price: 189000 },
    ],
  },
  {
    id: 'INV/20260710/095', channel: 'Shopee', store: 'Insta Official', customer: 'Oki Setiawan',
    phone: '+62 812-7788-9900', address: 'Jl. Veteran No. 30, Malang',
    courier: 'SPX Express', payment: 'ShopeePay', status: 'Siap Kirim', date: '10 Jul 2026, 18:40',
    products: [{ name: 'ND Filter Set X5', qty: 1, price: 349000 }],
  },
  {
    id: 'INV/20260710/094', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Eko Prasetyo',
    phone: '+62 857-6677-8899', address: 'Jl. Fatmawati No. 50, Jakarta Selatan',
    courier: 'SiCepat REG', awb: 'SC000812736451', payment: 'GoPay', status: 'Dikirim', date: '10 Jul 2026, 16:45',
    products: [{ name: 'Tempered Film GO 3S', qty: 1, price: 89000 }],
    packing: { recordedAt: '10 Jul 2026, 16:50', durationSec: 47, verified: true, skipped: false },
  },
  {
    id: 'INV/20260710/093', channel: 'Authorized Dealer', store: 'Dealer Resmi', customer: 'CV Optima Gadget',
    phone: '+62 31-8420-5511', address: 'Ruko Mangga Dua Blok C-7, Surabaya',
    courier: 'Ekspedisi Cargo', awb: 'CARGO-88123', po: 'PO/2026/07/0402', payment: 'Transfer Bank', status: 'Dikirim', date: '10 Jul 2026, 15:52',
    products: [
      {
        name: 'Insta360 X5 — Standard Bundle', qty: 3, price: 7499000,
        imei: ['356901224417502', '356901224417516', '356901224417530'],
      },
      { name: 'Battery X5', qty: 6, price: 449000 },
    ],
    packing: { recordedAt: '10 Jul 2026, 16:05', durationSec: 132, verified: true, skipped: false },
  },
  {
    id: 'INV/20260710/091', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Fitri Handayani',
    phone: '+62 813-9900-1122', address: 'Jl. Diponegoro No. 21, Denpasar',
    courier: 'AnterAja', awb: '10009913377', payment: 'GoPay', status: 'Dikirim', date: '10 Jul 2026, 14:20',
    products: [
      { name: 'Chest Strap Mount', qty: 1, price: 219000 },
      { name: 'Bike Handlebar Mount', qty: 1, price: 259000 },
    ],
  },
  {
    id: 'INV/20260710/090', channel: 'Webstore', store: 'insta.co.id', customer: 'Putri Ayu',
    phone: '+62 822-1100-2233', address: 'Jl. Ahmad Yani No. 5, Balikpapan',
    courier: 'JNE YES', awb: 'JNE0298811223', payment: 'Kartu Kredit', status: 'Dikirim', date: '10 Jul 2026, 12:33',
    products: [{ name: 'Insta360 GO 3S', qty: 1, price: 5299000, imei: ['352114559011940'] }],
    packing: { recordedAt: '10 Jul 2026, 12:40', durationSec: 0, verified: true, skipped: true, skipReason: 'Kamera Rusak' },
  },
  {
    id: 'INV/20260710/089', channel: 'Shopee', store: 'Insta Store SBY', customer: 'Galih Nugroho',
    phone: '+62 812-4455-1122', address: 'Jl. Pemuda No. 118, Surabaya',
    courier: 'SPX Express', awb: 'SPXID0448123399', payment: 'ShopeePay', status: 'Dikirim', date: '10 Jul 2026, 11:08',
    products: [
      { name: 'Selfie Stick 114cm', qty: 1, price: 249000 },
      { name: 'Lens Guard X4', qty: 1, price: 129000 },
      { name: 'Tempered Film GO 3S', qty: 1, price: 89000 },
    ],
  },
  {
    id: 'INV/20260709/086', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Rizky Febrian',
    phone: '+62 856-7788-1100', address: 'Jl. Antasari No. 9, Banjarmasin',
    courier: 'AnterAja', awb: '10009912736', payment: 'GoPay', status: 'Dikirim', date: '9 Jul 2026, 21:19',
    products: [{ name: 'Fast Charge Hub X5', qty: 1, price: 599000 }],
  },
  {
    id: 'INV/20260709/084', channel: 'Webstore', store: 'insta.co.id', customer: 'Siti Nurhaliza',
    phone: '+62 811-5544-3322', address: 'Jl. Gatot Subroto No. 71, Medan',
    courier: 'JNE REG', awb: 'JNE0192837465', payment: 'Transfer Bank', status: 'Dikirim', date: '9 Jul 2026, 20:03',
    products: [
      { name: 'Invisible Selfie Stick 85cm', qty: 1, price: 199000 },
      { name: 'Carrying Case Mini', qty: 1, price: 189000 },
    ],
  },
  {
    id: 'INV/20260709/082', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Hana Safitri',
    phone: '+62 838-2233-4455', address: 'Jl. Riau No. 27, Pekanbaru',
    courier: 'J&T Express', awb: 'JT8890012345', payment: 'Saldo TikTok Shop', status: 'Selesai', date: '9 Jul 2026, 19:52',
    products: [{ name: 'Invisible Selfie Stick 85cm', qty: 1, price: 199000 }],
  },
  {
    id: 'INV/20260709/078', channel: 'Tokopedia', store: 'Insta Store JKT', customer: 'Irfan Hakim',
    phone: '+62 857-3344-2211', address: 'Jl. Sudirman No. 200, Jakarta Pusat',
    courier: 'AnterAja', awb: '10009911284', payment: 'GoPay', status: 'Selesai', date: '9 Jul 2026, 15:27',
    products: [
      { name: 'Lens Guard X4', qty: 1, price: 129000 },
      { name: 'Chest Strap Mount', qty: 1, price: 219000 },
    ],
  },
  {
    id: 'INV/20260709/071', channel: 'Shopee', store: 'Insta Store SBY', customer: 'Taufik Hidayat',
    phone: '+62 812-6677-5544', address: 'Jl. Ijen No. 14, Malang',
    courier: 'SPX Express', awb: 'SPXID0447981265', payment: 'COD', status: 'Selesai', date: '9 Jul 2026, 08:22',
    products: [{ name: 'Tempered Film GO 3S', qty: 2, price: 89000 }],
  },
  {
    id: 'INV/20260708/065', channel: 'Shopee', store: 'Insta Official', customer: 'Umi Kalsum',
    phone: '+62 813-1122-6677', address: 'Jl. Slamet Riyadi No. 33, Surakarta',
    courier: 'SPX Express', awb: 'SPXID0446120987', payment: 'ShopeePay', status: 'Selesai', date: '8 Jul 2026, 16:48',
    products: [{ name: 'Battery X5', qty: 1, price: 449000 }],
  },
  {
    id: 'INV/20260708/061', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Vino Bastian',
    phone: '+62 838-9900-8877', address: 'Jl. Teuku Umar No. 2, Denpasar',
    courier: 'J&T Express', awb: 'JT8889904521', payment: 'Saldo TikTok Shop', status: 'Selesai', date: '8 Jul 2026, 11:37',
    products: [{ name: 'Selfie Stick 114cm', qty: 1, price: 249000 }],
  },
  {
    id: 'INV/20260709/074', channel: 'Shopee', store: 'Insta Store SBY', customer: 'Joko Widodo',
    phone: '+62 821-8877-6655', address: 'Jl. Solo No. 19, Yogyakarta',
    courier: 'SPX Express', payment: 'COD', status: 'Dibatalkan', date: '9 Jul 2026, 10:14',
    products: [{ name: 'Lens Guard X4', qty: 1, price: 129000 }],
  },
  {
    id: 'INV/20260708/058', channel: 'TikTok Shop', store: 'Insta Official', customer: 'Wulan Guritno',
    phone: '+62 822-5566-4433', address: 'Jl. Pandanaran No. 40, Semarang',
    courier: 'J&T Express', payment: 'COD', status: 'Dibatalkan', date: '8 Jul 2026, 09:15',
    products: [{ name: 'Lens Guard X4', qty: 1, price: 129000 }],
  },
]

export const orders: Order[] = reactive(
  seeds.map((s) => ({
    ...s,
    items: s.products.reduce((sum, p) => sum + p.qty, 0),
    total: s.products.reduce((sum, p) => sum + p.qty * p.price, 0),
  })),
)

/** Orders waiting for action (Baru + Siap Kirim) — drives the sidebar badge. */
export const needsAction = computed(
  () => orders.filter((o) => o.status === 'Baru' || o.status === 'Siap Kirim').length,
)

/** Orders per day, most recent last (today = 11 Jul 2026). */
export const dailyOrders: { label: string; value: number }[] = [
  { label: '12 Jun', value: 132 },
  { label: '13 Jun', value: 141 },
  { label: '14 Jun', value: 128 },
  { label: '15 Jun', value: 156 },
  { label: '16 Jun', value: 149 },
  { label: '17 Jun', value: 137 },
  { label: '18 Jun', value: 162 },
  { label: '19 Jun', value: 158 },
  { label: '20 Jun', value: 171 },
  { label: '21 Jun', value: 164 },
  { label: '22 Jun', value: 152 },
  { label: '23 Jun', value: 178 },
  { label: '24 Jun', value: 183 },
  { label: '25 Jun', value: 169 },
  { label: '26 Jun', value: 191 },
  { label: '27 Jun', value: 205 },
  { label: '28 Jun', value: 187 },
  { label: '29 Jun', value: 174 },
  { label: '30 Jun', value: 196 },
  { label: '1 Jul', value: 212 },
  { label: '2 Jul', value: 198 },
  { label: '3 Jul', value: 184 },
  { label: '4 Jul', value: 217 },
  { label: '5 Jul', value: 231 },
  { label: '6 Jul', value: 208 },
  { label: '7 Jul', value: 195 },
  { label: '8 Jul', value: 224 },
  { label: '9 Jul', value: 241 },
  { label: '10 Jul', value: 236 },
  { label: '11 Jul', value: 248 },
]

/** Orders per channel, last 30 days — sums to the dailyOrders total (5.527). */
export const channelTotals: { channel: Channel; orders: number }[] = [
  { channel: 'Shopee', orders: 1743 },
  { channel: 'Tokopedia', orders: 1391 },
  { channel: 'TikTok Shop', orders: 1102 },
  { channel: 'Sales', orders: 512 },
  { channel: 'Authorized Dealer', orders: 372 },
  { channel: 'Konsinyasi', orders: 261 },
  { channel: 'Webstore', orders: 146 },
]

export function formatRupiah(n: number): string {
  return 'Rp' + fmtN(n)
}

/** Compact rupiah with locale-specific magnitude suffixes: 'jt'/'M' (id), 'M'/'B' (en). */
export function formatCompactRupiah(n: number): string {
  const idn = locale.value === 'id'
  if (n >= 1_000_000_000) {
    const v = fmtN(n / 1_000_000_000, { maximumFractionDigits: 2 })
    return idn ? `Rp${v} M` : `Rp${v}B`
  }
  if (n >= 1_000_000) {
    const v = fmtN(n / 1_000_000, { maximumFractionDigits: 1 })
    return idn ? `Rp${v} jt` : `Rp${v}M`
  }
  return formatRupiah(n)
}
