import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { PageHeader, Spinner, ErrorBox, Field } from '../components/ui'

async function rows(query) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

function Conversation({ thread, uid, onEnd }) {
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, refresh] = useState(0)
  useEffect(() => {
    let active = true
    let timer
    async function poll() {
      try {
        const data = await rows(supabase.from('buddy_messages').select('*').eq('thread_id', thread.id).order('created_at', { ascending: false }).limit(100))
        if (active) { setMessages(data.reverse()); setError('') }
      } catch (e) { if (active) setError(e.message) }
      if (active) timer = setTimeout(poll, 5000)
    }
    poll()
    return () => { active = false; clearTimeout(timer) }
  }, [thread.id, revision])
  async function send(e) {
    e.preventDefault()
    if (!draft.trim() || busy) return
    setBusy(true)
    try {
      await rows(supabase.from('buddy_messages').insert({ thread_id: thread.id, body: draft.trim() }))
      setDraft(''); refresh(n => n + 1)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <section className="card space-y-3"><h2 className="text-xl font-bold">Private conversation</h2>
    <ul className="max-h-80 space-y-2 overflow-auto">{messages.map(m => <li key={m.id} className="rounded bg-sand p-2"><strong>{m.author_id === uid ? 'You' : uid === thread.mentor_id ? 'Member' : 'Mentor'}</strong> <small>{new Date(m.created_at).toLocaleString()}</small><p className="whitespace-pre-wrap break-words">{m.body}</p></li>)}</ul>
    <form onSubmit={send}><Field label="Your message"><textarea className="input" value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} /></Field>
    <div className="flex flex-wrap gap-2"><button type="button" className="btn-ghost" onClick={() => setDraft('My daily check-in: Today I feel … One thing I would like support with is …')}>Draft daily check-in</button>
    <button className="btn-primary" disabled={busy || !draft.trim()}>Send message</button></div></form>
    {error && <p role="alert">{error}</p>}
    <button className="link" onClick={async () => { if (!window.confirm('End this conversation and delete its messages for both people?')) return
      try { await rows(supabase.from('buddy_threads').delete().eq('id', thread.id)); onEnd() } catch (e) { setError(e.message) }
    }}>End conversation</button>
  </section>
}

export default function Buddies() {
  const { user } = useAuth()
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const state = useAsync(() => Promise.all([rows(supabase.from('recovery_mentors').select('*')), rows(supabase.from('buddy_threads').select('*'))]), [user.id])
  if (state.loading) return <Spinner />
  if (state.error) return <ErrorBox message={state.error} onRetry={state.reload} />
  const [mentors, threads] = state.data
  const thread = threads.find(t => t.id === selected)
  async function connect(id) {
    setBusy(true); setError('')
    try {
      const t = await rows(supabase.from('buddy_threads').insert({ mentor_id: id }).select().single())
      setSelected(t.id); await state.reload()
    } catch(e) { setError(e.message); await state.reload() } finally { setBusy(false) }
  }
  return <div className="max-w-2xl space-y-4"><PageHeader title="Recovery buddies" subtitle="Exchange private messages with a verified peer mentor. Replies may take time." />
    {threads.map(t => <button key={t.id} className="btn-ghost" onClick={() => setSelected(t.id)}>{user.id === t.mentor_id ? 'Member ' + t.member_id.slice(0,8) : mentors.find(m => m.id === t.mentor_id)?.display_name}</button>)}
    {thread && <Conversation key={thread.id} thread={thread} uid={user.id} onEnd={() => { setSelected(null); state.reload() }} />}
    <h2 className="font-bold">Mentor directory</h2>{!mentors.length && <p>No verified mentors are listed yet. For counselling in India, <a className="link" href="tel:14446">call 14446</a>.</p>}
    {mentors.filter(m => m.id !== user.id).map(m => <section key={m.id} className="card"><h3>{m.display_name}</h3><p>{m.introduction}</p>
      <button className="btn-ghost" disabled={busy} onClick={() => { const existing = threads.find(t => t.mentor_id === m.id && t.member_id === user.id); if (existing) setSelected(existing.id); else connect(m.id) }}>Open private chat</button></section>)}
    {error && <p role="alert">{error}</p>}</div>
}
