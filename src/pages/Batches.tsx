import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { Batch } from '../lib/types'

export function Batches() {
  const { session } = useAuth()
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)

  async function loadBatches() {
    setLoading(true)
    const { data, error } = await supabase
      .from('batches')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setBatches(data ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBatches()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !session) return

    setCreating(true)
    setError(null)
    const { error } = await supabase
      .from('batches')
      .insert({ name: name.trim(), user_id: session.user.id })

    if (error) {
      setError(error.message)
    } else {
      setName('')
      await loadBatches()
    }
    setCreating(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this batch and all its items? This cannot be undone.')) return
    const { error } = await supabase.from('batches').delete().eq('id', id)
    if (error) {
      setError(error.message)
    } else {
      setBatches((prev) => prev.filter((b) => b.id !== id))
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold text-white">Batches</h1>

      <form onSubmit={handleCreate} className="mb-6 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New batch name, e.g. Warehouse A"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={creating || !name.trim()}
          className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          Create
        </button>
      </form>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : batches.length === 0 ? (
        <p className="text-slate-400">No batches yet. Create one above to get started.</p>
      ) : (
        <ul className="space-y-2">
          {batches.map((batch) => (
            <li
              key={batch.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-4 py-3"
            >
              <Link to={`/batches/${batch.id}`} className="flex-1 text-white hover:text-emerald-400">
                {batch.name}
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(batch.id)}
                className="ml-4 text-sm text-slate-500 hover:text-red-400"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
