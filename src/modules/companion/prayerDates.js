/* JAKIM e-Solat writes month names in Malay ("11-Dis-2026"). The app matches days in English. */
const malay = {Mac: 'Mar', Mei: 'May', Ogos: 'Aug', Ogo: 'Aug', Okt: 'Oct', Dis: 'Dec'}

export const englishDate = value =>
  String(value).replace(/-([A-Za-z]+)-/, (match, month) => '-' + (malay[month] || month) + '-')

const hijriMonths = [
  'Muharram',
  'Safar',
  'Rabiulawal',
  'Rabiulakhir',
  'Jamadilawal',
  'Jamadilakhir',
  'Rajab',
  'Syaaban',
  'Ramadan',
  'Syawal',
  'Zulkaedah',
  'Zulhijjah'
]

/* JAKIM gives the Hijri date as "1448-07-01". Anything else returns nothing, so the caller can fall back. */
export function hijriText(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  const month = match && hijriMonths[Number(match[2]) - 1]
  return month ? Number(match[3]) + ' ' + month + ' ' + match[1] + ' AH' : ''
}
