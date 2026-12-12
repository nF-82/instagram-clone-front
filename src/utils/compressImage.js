// A photo from the phone can be 5-10 MB. Before sending it to the server we draw it
// on a canvas at story size (1080x1920 at most) and save it as JPEG.
// The result is a "data:image/jpeg;base64,..." string, usually 150-500 KB.

// the backend accepts up to 3 MB, keep a little room
const MAX_LENGTH = 2.8 * 1024 * 1024

export async function compressImage(file, { maxWidth = 1080, maxHeight = 1920 } = {}) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Faqat rasm faylini tanlang')
  }

  let bitmap
  try {
    // imageOrientation: phone photos keep their rotation (EXIF)
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // for example HEIC from an iPhone in a browser that cannot read it
    throw new Error("Bu rasmni ochib bo'lmadi, JPG yoki PNG tanlang")
  }

  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const context = canvas.getContext('2d')
  // white under transparent PNG parts (JPEG has no transparency)
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  // lower the quality step by step until the photo is small enough
  for (const quality of [0.85, 0.75, 0.6, 0.45]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrl.length <= MAX_LENGTH) return dataUrl
  }
  throw new Error('Rasm juda katta, boshqasini tanlang')
}
