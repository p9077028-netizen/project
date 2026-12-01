export function dailySuggestion({ craving, stress, mood }) {
  if (craving >= 7) return 'Try the one-minute breathing exercise or contact someone you trust.'
  if (stress >= 4 || (mood !== '' && mood != null && mood <= 2)) return 'Take a grounding break and consider a check-in with your buddy.'
  if ([craving, stress, mood].some(x => x !== '' && x != null)) return 'Continue your routine and record one thing you want to repeat tomorrow.'
  return ''
}

export function triggerPatterns(entries) {
  const rated = entries.filter(e => Number.isFinite(e.craving))
  const candidates = [
    { label: 'weekends', matches: e => [0,6].includes(new Date(e.check_in_date + 'T12:00:00').getDay()) },
    { label: 'high-stress days', matches: e => e.stress >= 4, eligible: e => Number.isFinite(e.stress) },
    ...[...new Set(rated.flatMap(e => e.triggers || []))].map(label => ({ label, matches: e => e.triggers?.includes(label) })),
  ]
  const average = rows => rows.reduce((sum,e) => sum + e.craving, 0) / rows.length
  return candidates.flatMap(({label, matches, eligible}) => {
    const rows = eligible ? rated.filter(eligible) : rated
    const withTrigger = rows.filter(matches)
    const others = rows.filter(e => !matches(e))
    if (withTrigger.length < 3 || others.length < 3) return []
    const mean = average(withTrigger)
    const difference = mean - average(others)
    return difference >= 2 ? [{ label, count: withTrigger.length, mean, difference }] : []
  }).sort((a,b) => b.difference - a.difference)
}
