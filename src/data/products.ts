import { computed, reactive } from 'vue'
import type { Channel } from './orders'

export type ProductStatus = 'Aktif' | 'Nonaktif' | 'Draf'
export type ProductCategory = 'Kamera' | 'Aksesori' | 'Proteksi' | 'Daya' | 'Mounting'

export interface WarehouseStock {
  stock: number
  allocated: number
}

export interface Product {
  sku: string
  name: string
  /** Short code shown in the thumbnail chip. */
  thumb: string
  category: ProductCategory
  price: number
  status: ProductStatus
  /** Below this total stock the product counts as "Menipis". */
  minStock: number
  channels: Channel[]
  /** `rej` (Gudang Reject) holds QC rejects from penerimaan — never sellable. */
  warehouses: { jkt: WarehouseStock; sby: WarehouseStock; rej?: WarehouseStock }
}

export const warehouseNames = {
  jkt: 'Gudang Shenlong',
  sby: 'Gudang Surabaya',
  rej: 'Gudang Reject',
} as const
export type WarehouseKey = keyof typeof warehouseNames

const ALL: Channel[] = ['Shopee', 'Tokopedia', 'TikTok Shop', 'Webstore']
const B2B: Channel[] = ['Sales', 'Konsinyasi', 'Authorized Dealer']

export const products: Product[] = reactive([
  {
    sku: 'CAM-X5-STD', name: 'Insta360 X5 — Standard Bundle', thumb: 'X5', category: 'Kamera',
    price: 7499000, status: 'Aktif', minStock: 5, channels: [...ALL, ...B2B],
    warehouses: { jkt: { stock: 12, allocated: 3 }, sby: { stock: 6, allocated: 1 }, rej: { stock: 3, allocated: 0 } },
  },
  {
    sku: 'CAM-GO3S', name: 'Insta360 GO 3S', thumb: 'GO', category: 'Kamera',
    price: 5299000, status: 'Aktif', minStock: 5,
    channels: ['Shopee', 'Tokopedia', 'TikTok Shop', 'Webstore', ...B2B],
    warehouses: { jkt: { stock: 8, allocated: 1 }, sby: { stock: 4, allocated: 0 }, rej: { stock: 3, allocated: 0 } },
  },
  {
    sku: 'CAM-ACE2', name: 'Insta360 Ace Pro 2', thumb: 'AP', category: 'Kamera',
    price: 6199000, status: 'Draf', minStock: 5, channels: [],
    warehouses: { jkt: { stock: 15, allocated: 0 }, sby: { stock: 0, allocated: 0 }, rej: { stock: 1, allocated: 0 } },
  },
  {
    sku: 'ACC-SS114', name: 'Selfie Stick 114cm', thumb: 'SS', category: 'Aksesori',
    price: 249000, status: 'Aktif', minStock: 20, channels: [...ALL, 'Sales', 'Konsinyasi'],
    warehouses: { jkt: { stock: 86, allocated: 12 }, sby: { stock: 44, allocated: 6 }, rej: { stock: 2, allocated: 0 } },
  },
  {
    sku: 'ACC-SS85', name: 'Invisible Selfie Stick 85cm', thumb: 'IS', category: 'Aksesori',
    price: 199000, status: 'Aktif', minStock: 20,
    channels: ['Shopee', 'Tokopedia', 'TikTok Shop', 'Webstore'],
    warehouses: { jkt: { stock: 64, allocated: 8 }, sby: { stock: 31, allocated: 2 } },
  },
  {
    sku: 'ACC-LGX4', name: 'Lens Guard X4', thumb: 'LG', category: 'Proteksi',
    price: 129000, status: 'Aktif', minStock: 25, channels: ALL,
    warehouses: { jkt: { stock: 9, allocated: 4 }, sby: { stock: 5, allocated: 1 } },
  },
  {
    sku: 'ACC-LGX5', name: 'Sticky Lens Guard X5', thumb: 'LG', category: 'Proteksi',
    price: 159000, status: 'Aktif', minStock: 25,
    channels: ['Shopee', 'Tokopedia', 'Webstore'],
    warehouses: { jkt: { stock: 120, allocated: 10 }, sby: { stock: 58, allocated: 3 }, rej: { stock: 3, allocated: 0 } },
  },
  {
    sku: 'ACC-TFGO3S', name: 'Tempered Film GO 3S', thumb: 'TF', category: 'Proteksi',
    price: 89000, status: 'Aktif', minStock: 30, channels: ALL,
    warehouses: { jkt: { stock: 210, allocated: 22 }, sby: { stock: 96, allocated: 8 } },
  },
  {
    sku: 'ACC-BATX5', name: 'Battery X5', thumb: 'BT', category: 'Daya',
    price: 449000, status: 'Aktif', minStock: 15, channels: [...ALL, 'Sales', 'Authorized Dealer'],
    warehouses: { jkt: { stock: 42, allocated: 6 }, sby: { stock: 18, allocated: 2 } },
  },
  {
    sku: 'ACC-FCHX5', name: 'Fast Charge Hub X5', thumb: 'FC', category: 'Daya',
    price: 599000, status: 'Aktif', minStock: 10,
    channels: ['Shopee', 'Tokopedia', 'Webstore'],
    warehouses: { jkt: { stock: 0, allocated: 0 }, sby: { stock: 0, allocated: 0 } },
  },
  {
    sku: 'ACC-CCM', name: 'Carrying Case Mini', thumb: 'CC', category: 'Aksesori',
    price: 189000, status: 'Aktif', minStock: 15, channels: ALL,
    warehouses: { jkt: { stock: 38, allocated: 5 }, sby: { stock: 12, allocated: 1 }, rej: { stock: 1, allocated: 0 } },
  },
  {
    sku: 'ACC-NDX5', name: 'ND Filter Set X5', thumb: 'ND', category: 'Aksesori',
    price: 349000, status: 'Aktif', minStock: 10,
    channels: ['Shopee', 'Tokopedia', 'Webstore'],
    warehouses: { jkt: { stock: 7, allocated: 2 }, sby: { stock: 2, allocated: 0 } },
  },
  {
    sku: 'ACC-CSM', name: 'Chest Strap Mount', thumb: 'CS', category: 'Mounting',
    price: 219000, status: 'Aktif', minStock: 15,
    channels: ['Shopee', 'Tokopedia', 'TikTok Shop'],
    warehouses: { jkt: { stock: 27, allocated: 3 }, sby: { stock: 9, allocated: 1 } },
  },
  {
    sku: 'ACC-BHM', name: 'Bike Handlebar Mount', thumb: 'BM', category: 'Mounting',
    price: 259000, status: 'Aktif', minStock: 15,
    channels: ['Shopee', 'Tokopedia', 'TikTok Shop'],
    warehouses: { jkt: { stock: 33, allocated: 2 }, sby: { stock: 14, allocated: 0 } },
  },
  {
    sku: 'ACC-MP', name: 'Magnetic Pendant', thumb: 'MP', category: 'Mounting',
    price: 279000, status: 'Nonaktif', minStock: 10, channels: ['Tokopedia'],
    warehouses: { jkt: { stock: 3, allocated: 1 }, sby: { stock: 0, allocated: 0 } },
  },
])

export type StockState = 'Aman' | 'Menipis' | 'Habis'

/** Sellable stock only — Gudang Reject is excluded. */
export function totalStock(p: Product): number {
  return p.warehouses.jkt.stock + p.warehouses.sby.stock
}

export function rejectStock(p: Product): number {
  return p.warehouses.rej?.stock ?? 0
}

export function totalAllocated(p: Product): number {
  return p.warehouses.jkt.allocated + p.warehouses.sby.allocated
}

export function available(p: Product): number {
  return totalStock(p) - totalAllocated(p)
}

export function stockState(p: Product): StockState {
  const total = totalStock(p)
  if (total === 0) return 'Habis'
  if (total <= p.minStock) return 'Menipis'
  return 'Aman'
}

/** Total inventory value (price × stock on hand, all warehouses). */
export const inventoryValue = computed(() =>
  products.reduce((sum, p) => sum + p.price * totalStock(p), 0),
)

export function skuExists(sku: string): boolean {
  const q = sku.trim().toLowerCase()
  return products.some((p) => p.sku.toLowerCase() === q)
}

/** Creates a new product from the Add Product screen and inserts it at the top of the catalog. */
export function createProduct(input: {
  name: string
  sku: string
  thumb: string
  category: ProductCategory
  price: number
  minStock: number
  status: ProductStatus
  channels: Channel[]
  jktStock: number
  sbyStock: number
}): Product {
  const product: Product = {
    sku: input.sku.trim(),
    name: input.name.trim(),
    thumb: input.thumb.trim().toUpperCase().slice(0, 3),
    category: input.category,
    price: input.price,
    status: input.status,
    minStock: input.minStock,
    channels: [...input.channels],
    warehouses: {
      jkt: { stock: input.jktStock, allocated: 0 },
      sby: { stock: input.sbyStock, allocated: 0 },
    },
  }
  products.unshift(product)
  return product
}
