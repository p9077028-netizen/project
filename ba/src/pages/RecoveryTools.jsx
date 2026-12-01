import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, Field } from '../components/ui'
import { daysBetween, todayISO } from '../lib/utils'
import { saveProfile } from '../services/api'

export function MoneySaved() {
  const { user, profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [start, setStart] = useState(profile?.recovery_start_date || todayISO())
  const [before, setBefore] = useState('')
  const [now, setNow] = useState('0')
  const [currency, setCurrency] = useState('INR')
  const [mode, setMode] = useState('date')
  const [reported, setReported] = useState('')
  const days = mode === 'date' ? daysBetween(start, todayISO()) : reported === '' ? NaN : Number(reported)
  const amount = days * (Number(before) - Number(now))
  const valid = before !== '' && now !== '' && Number(before) >= 0 && Number(now) >= 0 && Number.isSafeInteger(days) && days >= 0 && Number.isFinite(amount)
  return <div className="max-w-2xl">
    <PageHeader title="Money saved calculator" subtitle="Compare your average daily spending before and after a change." />
    <div className="card grid gap-4 sm:grid-cols-2">
      <Field label="Count days using"><select className="input" value={mode} onChange={e => setMode(e.target.value)}><option value="date">Time since start date</option><option value="reported">My drug-free days</option></select></Field>
      {mode === 'date' ? <Field label="Start date"><input className="input" type="date" max={todayISO()} value={start} onChange={e => setStart(e.target.value)} /></Field> : <Field label="Drug-free days"><input type="number" min="0" step="1" className="input" value={reported} onChange={e => setReported(e.target.value)} /></Field>}
      <Field label="Currency"><select className="input" value={currency} onChange={e => setCurrency(e.target.value)}>{['INR','USD','EUR','GBP','CAD','AUD'].map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Previous daily spending"><input className="input" type="number" min="0" step="0.01" value={before} onChange={e => setBefore(e.target.value)} /></Field>
      <Field label="Current daily spending"><input className="input" type="number" min="0" step="0.01" value={now} onChange={e => setNow(e.target.value)} /></Field>
      <div className="rounded-lg bg-forest-50 p-4 sm:col-span-2" aria-live="polite">{valid ? <>
        <p>{amount < 0 ? 'Estimated additional spending' : 'Estimated savings'} over {days} completed days</p>
        <strong className="text-3xl">{new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : undefined, { style: 'currency', currency, minimumFractionDigits: 0 }).format(Math.abs(amount))}</strong>
        <p>Next milestone: {(Math.floor(days / 30) + 1) * 30} days</p>
        <button type="button" className="btn-ghost mt-2" disabled={saving} onClick={async () => {
          setSaving(true)
          try {
            await saveProfile(user.id, { savings_daily_net: Number(before) - Number(now), savings_currency: currency })
            await refreshProfile(); toast.success('Daily spending difference saved to your dashboard')
          } catch (e) { toast.error(e.message) } finally { setSaving(false) }
        }}>Use this daily rate on my dashboard</button>
      </> : 'Enter valid spending amounts and a past or current start date, or a whole number of drug-free days.'}</div>
    </div>
  </div>
}

const practices = {
  'Gentle breathing': { duration: 60, interval: 5, cues: ['Breathe in gently, at your own pace.', 'Let your breath flow out comfortably.'] },
  'Body awareness': { duration: 120, interval: 30, cues: ['Notice your feet touching the ground.', 'Notice how your hands feel.', 'Let your shoulders rest.', 'Bring your attention back to the room.'] },
  'Listening practice': { duration: 90, interval: 30, cues: ['Listen for a sound close to you.', 'Notice a sound farther away.', 'Let the sounds come and go.'] },
}

function Practice({ name }) {
  const { duration, cues, interval } = practices[name]
  const [left, setLeft] = useState(duration)
  const [end, setEnd] = useState(null)
  useEffect(() => {
    if (!end) return
    function tick() {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(seconds)
      if (!seconds) setEnd(null)
    }
    tick()
    const timer = setInterval(tick, 200)
    return () => clearInterval(timer)
  }, [end])
  function toggle() {
    if (end) {
      setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
      setEnd(null)
    } else {
      setEnd(Date.now() + (left || duration) * 1000)
    }
  }
  const cue = cues[Math.floor((duration - left) / interval) % cues.length]
  return <section className="card space-y-4">
    <h2 className="text-xl font-bold">{name}</h2>
    <p className="text-3xl tabular-nums" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
    <p aria-live="polite">{end ? cue : left === 0 ? 'Session complete.' : left === duration ? 'Find a comfortable position to begin.' : 'Session paused.'}</p>
    <button className="btn-primary" onClick={toggle}>{end ? 'Pause' : !left ? 'Start again' : left === duration ? 'Start practice' : 'Resume'}</button>
    <button className="btn-ghost ml-2" onClick={() => { setEnd(null); setLeft(duration) }}>Reset</button>
  </section>
}

export function Mindfulness() {
  const [name, setName] = useState('Gentle breathing')
  return <div className="max-w-2xl space-y-4">
    <PageHeader title="Meditation and mindfulness centre" subtitle="Choose a short guided practice. You can pause whenever you like." />
    <Field label="Practice"><select className="input" value={name} onChange={e => setName(e.target.value)}>{Object.keys(practices).map(p => <option key={p}>{p}</option>)}</select></Field>
    <Practice key={name} name={name} />
  </div>
}

function SupportPlan({ profile }) {
  const { user, refreshProfile } = useAuth()
  const toast = useToast()
  const [reason, setReason] = useState(profile.personal_motivation || '')
  const [phone, setPhone] = useState(profile.trusted_phone || '')
  const [busy, setBusy] = useState(false)
  const number = (profile.trusted_phone || '').replace(/[^+0-9]/g, '')
  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await saveProfile(user.id, { personal_motivation: reason.trim(), trusted_phone: phone.trim() })
      await refreshProfile()
      toast.success('Support plan saved')
    } catch (error) { toast.error(error.message) } finally { setBusy(false) }
  }
  return <form className="card space-y-4" onSubmit={save}>
    <h2 className="font-bold">My support plan</h2>
    <Field label="What matters to me"><textarea className="input" placeholder={profile.recovery_goal || 'One reason I want to keep going'} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></Field>
    <Field label="Trusted contact number"><input className="input" type="tel" pattern="[+]?[0-9]( *[0-9]){4,14}" title="Enter 5 to 15 digits, with optional spaces and a leading +" value={phone} onChange={e => setPhone(e.target.value)} /></Field>
    <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save support plan'}</button>
    {number && <div className="flex flex-wrap gap-2"><a className="btn-ghost" href={'tel:' + number}>Call {profile.trusted_phone}</a><a className="btn-ghost" href={'sms:' + number}>Text contact</a></div>}
  </form>
}

export function CravingToolkit() {
  const { profile, user } = useAuth()
  return <div className="max-w-2xl space-y-4">
      <PageHeader title="Are you experiencing a craving?" subtitle="Choose immediate support or start a one-minute breathing exercise." />
      <div className="flex flex-wrap gap-2"><a className="btn-primary" href="tel:14446">Speak to a counsellor · 14446</a><Link className="btn-ghost" to="/emergency">Overdose emergency</Link></div>
      {profile?.id === user.id && (profile.personal_motivation || profile.recovery_goal) && <blockquote className="card"><strong>My reason for quitting</strong><p>{profile.personal_motivation || profile.recovery_goal}</p></blockquote>}
      {profile?.id === user.id && profile.trusted_phone && <a className="btn-ghost" href={'sms:' + profile.trusted_phone.replace(/[^+0-9]/g, '') + '?body=' + encodeURIComponent('I’m experiencing a craving. Could you call or stay with me for a little while?')}>Review SOS text to {profile.trusted_phone}</a>}
    <Practice name="Gentle breathing" />
    <details className="card"><summary className="cursor-pointer font-bold">Ground myself in the room</summary><ol className="mt-3 list-decimal space-y-2 pl-5"><li>Look for five things you can see.</li><li>Notice four things you can feel.</li><li>Listen for three sounds.</li><li>Notice two scents, or recall familiar ones.</li><li>Notice one taste, or take a sip of water.</li></ol></details>
    <details className="card"><summary className="cursor-pointer font-bold">Give my attention to something else</summary><ul className="mt-3 list-disc space-y-2 pl-5"><li>Play a familiar song and listen for one instrument.</li><li>Choose a colour and find five objects that match.</li><li>Pick a small surface and tidy it for a minute.</li></ul></details>
    {profile?.id === user.id && <SupportPlan key={user.id} profile={profile} />}
  </div>
}
