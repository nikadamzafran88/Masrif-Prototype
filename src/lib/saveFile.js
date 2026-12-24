import {Capacitor} from '@capacitor/core'

export const isNativeApp = () => Capacitor.isNativePlatform()

export function dataUrlBytes(dataUrl) {
  return Uint8Array.from(atob(dataUrl.split(',')[1]), character => character.charCodeAt(0))
}

function toBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

// Browser: normal download. Android app: browser downloads do nothing, so the file
// is written to the app cache and the share sheet opens (save to Files/Drive, WhatsApp, ...).
export async function saveFile(data, filename, mime, {text} = {}) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  if (isNativeApp()) {
    const [{Filesystem, Directory}, {Share}] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share')
    ])
    const {uri} = await Filesystem.writeFile({path: filename, data: toBase64(bytes), directory: Directory.Cache})
    try {
      await Share.share({title: filename, text, url: uri, dialogTitle: 'Save or share'})
    } catch (error) {
      if (!/cancel/i.test(String(error?.message || error))) throw error
    }
    return
  }
  const url = URL.createObjectURL(new Blob([bytes], {type: mime}))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Open a link, phone number or email in the right outside app.
export function openOutside(href) {
  if (isNativeApp()) window.location.assign(href)
  else window.open(href, '_blank', 'noopener,noreferrer')
}
