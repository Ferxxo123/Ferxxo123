export interface Batch {
  id: string
  user_id: string
  name: string
  notes: string | null
  created_at: string
}

export interface BatchItem {
  id: string
  batch_id: string
  user_id: string
  barcode: string
  product_name: string | null
  quantity: number
  updated_at: string
}

export interface StockMovement {
  id: string
  batch_item_id: string
  user_id: string
  barcode: string
  change: number
  created_at: string
}
