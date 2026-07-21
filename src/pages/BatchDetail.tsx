import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BarcodeScanner } from '../components/BarcodeScanner'
import type { Batch, BatchItem, StockMovement } from '../lib/types'

export function BatchDetail() {
  const { id } = useParams<{ id: string }>()
  const [batch, setBatch] = useState<Batch | null>(null)
  const [items, setItems] = useState<BatchItem[]>([])
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [barcode, setBarcode] = useState('')
  const [productName, setProductName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [justScanned, setJustScanned] = useState(false)

  async function loadBatch() {
    if (!id) return
    const [{ data: batchData, error: batchError }, { data: itemData, error: itemError }] =
      await Promise.all([
        supabase.from('batches').select('*').eq('id', id).single(),
        supabase
          .from('batch_items')
          .select('*')
          .eq('batch_id', id)
          .order('product_name', { ascending: true }),
      ])

    if (batchError) setError(batchError.message)
    else setBatch(batchData)

    if (itemError) setError(itemError.message)
    else setItems(itemData ?? [])

    const { data: movementData } = await supabase
      .from('stock_movements')
      .select('*')
      .in('batch_item_id', (itemData ?? []).map((i) => i.id))
      .order('created_at', { ascending: false })
      .limit(20)
    setMovements(movementData ?? [])

    setLoading(false)
  }

  useEffect(() => {
    loadBatch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function adjustStock(delta: number) {
    if (!id || !barcode.trim() || submitting) return
    setSubmitting(true)
    setError(null)
    setMessage(null)

    const { data, error } = await supabase.rpc('adjust_stock', {
      p_batch_id: id,
      p_barcode: barcode.trim(),
      p_product_name: productName.trim() || null,
      p_delta: delta * quantity,
    })

    if (error) {
      setError(error.message)
    } else {
      setMessage(
        `${delta > 0 ? 'Added' : 'Removed'} ${quantity} × ${barcode.trim()} — now ${data.quantity} in stock`,
      )
      setBarcode('')
      setProductName('')
      setQuantity(1)
      await loadBatch()
    }
    setSubmitting(false)
  }

  function handleScanned(code: string) {
    setBarcode(code)
    setScannerOpen(false)
    setJustScanned(true)
    window.setTimeout(() => setJustScanned(false), 3000)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
  }

  if (loading) return <p className="text-slate-400">Loading…</p>
  if (!batch) return <p className="text-red-400">{error ?? 'Batch not found'}</p>

  return (
    <div>
      <Link to="/" className="mb-4 inline-block text-sm text-slate-400 hover:text-slate-200">
        ← Batches
      </Link>
      <h1 className="mb-6 text-xl font-semibold text-white">{batch.name}</h1>

      <form onSubmit={handleSubmit} className="mb-6 space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              value={barcode}
              onChange={(e) => {
                setBarcode(e.target.value)
                setJustScanned(false)
              }}
              placeholder="Barcode"
              className={`w-full rounded-lg border bg-slate-950 px-3 py-2 pr-24 text-white outline-none transition-colors focus:border-emerald-500 ${
                justScanned ? 'border-emerald-500' : 'border-slate-700'
              }`}
            />
            {justScanned && (
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-emerald-400">
                ✓ Scanned
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
          >
            📷 Scan
          </button>
        </div>

        {scannerOpen && (
          <BarcodeScanner onDetected={handleScanned} onClose={() => setScannerOpen(false)} />
        )}

        <input
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          placeholder="Product name (only needed for new items)"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
        />

        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400" htmlFor="quantity">
            Qty
          </label>
          <input
            id="quantity"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => adjustStock(1)}
            disabled={submitting || !barcode.trim()}
            className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Add stock
          </button>
          <button
            type="button"
            onClick={() => adjustStock(-1)}
            disabled={submitting || !barcode.trim()}
            className="flex-1 rounded-lg bg-red-700 px-3 py-2 font-medium text-white hover:bg-red-600 disabled:opacity-50"
          >
            Remove stock
          </button>
        </div>

        {message && <p className="text-sm text-emerald-400">{message}</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </form>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Items ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="mb-6 text-slate-400">No items yet — scan a barcode above to add stock.</p>
      ) : (
        <div className="mb-6 overflow-hidden rounded-xl border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-400">
              <tr>
                <th className="px-3 py-2">Barcode</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-right">Qty</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-slate-800">
                  <td className="px-3 py-2 font-mono text-slate-300">{item.barcode}</td>
                  <td className="px-3 py-2 text-slate-200">{item.product_name ?? '—'}</td>
                  <td className="px-3 py-2 text-right font-semibold text-white">{item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Recent activity
      </h2>
      {movements.length === 0 ? (
        <p className="text-slate-400">No stock movements yet.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {movements.map((m) => (
            <li key={m.id} className="flex justify-between text-slate-400">
              <span className="font-mono">{m.barcode}</span>
              <span className={m.change > 0 ? 'text-emerald-400' : 'text-red-400'}>
                {m.change > 0 ? '+' : ''}
                {m.change}
              </span>
              <span>{new Date(m.created_at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
