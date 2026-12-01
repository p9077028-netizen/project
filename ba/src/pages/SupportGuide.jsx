import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, PageHeader, Field } from '../components/ui'
import { todayISO, fmtDate } from '../lib/utils'

export function Emergency() {
  return <main className="mx-auto max-w-2xl space-y-4 p-4"><PageHeader title="Suspected overdose" subtitle="Emergency help in India" />
    <a className="btn-danger" href="tel:112">Call 112 for an ambulance now</a>
    <p>If someone cannot wake up, is breathing slowly or irregularly, makes gurgling sounds, or has discoloured lips or nails, treat it as an emergency. Tell the operator your location and what you have observed.</p>
    <ol className="list-decimal space-y-3 pl-6"><li>Follow the operator’s instructions. If the person is not breathing normally, ask for CPR guidance.</li>
      <li>If an opioid overdose is possible and naloxone is available, give it according to its instructions.</li>
      <li>If they are unconscious but breathing normally, place them on their side. Stay with them until help arrives, even if they wake up.</li></ol>
    <div className="flex flex-wrap gap-3"><ExternalLink href="https://www.cdc.gov/stop-overdose/response/index.html">CDC overdose response guidance</ExternalLink><ExternalLink href="https://112.gov.in/">India emergency response</ExternalLink></div><Link className="link" to="/support">Recovery support</Link></main>
}

export default function SupportGuide() {
  const [date, setDate] = useState('')
  const [phone, setPhone] = useState('')
  const reminder = date ? 'Please remind me about my appointment on ' + fmtDate(date) + '.' : ''
  return <div className="mx-auto max-w-3xl space-y-5 p-4"><PageHeader title="Recovery support" subtitle="Treatment, family support and work opportunities in India." />
    <Link className="btn-danger" to="/emergency">Suspected overdose? Get emergency help</Link>
    <section className="card space-y-3"><h2 className="text-xl font-bold">Find affordable treatment</h2>
    <p>Call for a referral to a government facility near you. Ask which doctor is seeing patients, what the consultation and medicines cost, and whether you need an appointment.</p>
    <div className="flex flex-wrap gap-2"><a className="btn-primary" href="tel:14446">De-addiction counselling · 14446</a><a className="btn-ghost" href="tel:14416">Tele-MANAS · 14416</a></div>
    <p><strong>District Combined Hospital, Sector 39, Noida.</strong> Its outpatient addiction team includes a doctor, nurse and counsellor. The facility lists medicines as free. Confirm other charges and availability with the facility.</p>
    <a className="btn-ghost" href="tel:+918859424088">Call the Noida clinic about doctor availability</a>
    <div className="flex flex-wrap gap-3"><ExternalLink href="https://atf-scheme.in/institution.aspx?key=ATF68">Noida clinic details</ExternalLink><ExternalLink href="https://atf-scheme.in/">Find other government facilities</ExternalLink><ExternalLink href="https://ors.gov.in/">Check slots and book at participating hospitals</ExternalLink></div></section>
    <section className="card space-y-3"><h2 className="text-xl font-bold">For families</h2><p>Choose a quiet time and ask, “What kind of support would feel helpful today?” Listen before offering advice. Offer to call a clinic together or accompany them if they want company.</p>
    <p>If someone is hard to wake or breathing abnormally, <Link className="link" to="/emergency">open emergency help</Link>.</p>
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); window.location.href = 'sms:' + phone.replace(/ /g,'') + '?body=' + encodeURIComponent(reminder) }}>
    <h3 className="font-semibold">Share my appointment reminder</h3><Field label="Appointment date"><input type="date" required min={todayISO()} className="input" value={date} onChange={e => setDate(e.target.value)} /></Field>
    <Field label="Family member’s number"><input type="tel" required pattern="[+]?[0-9]( *[0-9]){4,14}" className="input" value={phone} onChange={e => setPhone(e.target.value)} /></Field>
    {reminder && <p>{reminder}</p>}<button className="btn-ghost">Review in my SMS app</button><p className="text-sm">You choose whether to send this message.</p></form></section>
    <section className="card space-y-3"><h2 className="text-xl font-bold">Skills and employment</h2>
    <p><ExternalLink href="https://ncs.gov.in/sidh-course">Browse training courses</ExternalLink> on National Career Service, including free options.</p>
    <p><ExternalLink href="https://ncs.gov.in/">Search current job openings and job fairs</ExternalLink> by location and role.</p>
    <p><ExternalLink href="https://www.pratham.org/programs/education/vocational-training/">Explore Pratham’s youth skilling programme</ExternalLink> for hands-on training and placement support.</p></section></div>
}
