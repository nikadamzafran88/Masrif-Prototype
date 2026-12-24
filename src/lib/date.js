/* Dates as YYYY-MM-DD in the device's own time zone. */
export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const addDays = (iso, days) => {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return isoDay(d)
}
export const fmt = iso =>
  new Date(iso + 'T00:00:00')
    .toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})
    .replace('Sept', 'Sep')
