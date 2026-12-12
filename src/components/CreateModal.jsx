import { useEffect, useRef, useState } from 'react'
import { PiImageBroken, PiImageSquare, PiPlusBold, PiUploadSimple, PiX } from 'react-icons/pi'
import { toast } from 'react-toastify'
import { useApi } from '../hooks/useApi'
import { compressImage } from '../utils/compressImage'
import FieldError from './FieldError'

const types = [
  { value: 'post', label: 'Post', hint: 'Lentada qoladi' },
  { value: 'story', label: 'Storis', hint: "24 soatdan keyin yo'qoladi" },
]

const CAPTION_MAX = 2200
// photos in one post (carousel), the backend checks the same
const MAX_IMAGES = 10

// true only for http:// and https:// links (the backend checks the same)
function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value.trim())
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

// "Yaratish" window.
// Post: 1-10 photo links (carousel) + caption. Storis: photo from the device (gallery or camera).
// open: show or hide; type: which tab opens first;
// onCreated(type, item): called after the server saved it
function CreateModal({ open, type: initialType = 'post', onClose, onCreated }) {
  const api = useApi()
  const dialog = useRef(null)
  const fileInput = useRef(null)

  const [type, setType] = useState(initialType)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // post: the link being typed, and the photos already added
  // photos: [{ id, url, status: 'loading' | 'ok' | 'broken' }]
  const [link, setLink] = useState('')
  const [photos, setPhotos] = useState([])
  const [caption, setCaption] = useState('')
  const nextId = useRef(0)

  // storis: the photo after compressImage, as a data URL
  const [storyPhoto, setStoryPhoto] = useState('')
  const [processing, setProcessing] = useState(false)
  const [dragging, setDragging] = useState(false)

  // open / close the native <dialog> (Esc and focus trap come for free)
  useEffect(() => {
    const element = dialog.current
    if (open && !element.open) {
      setType(initialType)
      element.showModal()
    }
    if (!open && element.open) element.close()
  }, [open, initialType])

  const reset = () => {
    setLink('')
    setPhotos([])
    setCaption('')
    setError('')
    setStoryPhoto('')
    setDragging(false)
  }

  const close = () => {
    if (saving) return
    reset()
    onClose()
  }

  // checks the typed link; returns an error text or '' if it can be added
  const checkLink = (value, list) => {
    if (!value.trim()) return 'Rasm havolasini kiriting'
    if (!isHttpUrl(value)) return 'Havola http:// yoki https:// bilan boshlanishi kerak'
    if (list.some((photo) => photo.url === value.trim())) return "Bu rasm allaqachon qo'shilgan"
    if (list.length >= MAX_IMAGES) return `Ko'pi bilan ${MAX_IMAGES} ta rasm`
    return ''
  }

  // "Qo'shish" (or Enter in the field): the link becomes a photo of the post
  const addLink = () => {
    const problem = checkLink(link, photos)
    if (problem) return setError(problem)
    nextId.current += 1
    setPhotos([...photos, { id: nextId.current, url: link.trim(), status: 'loading' }])
    setLink('')
    setError('')
  }

  const setPhotoStatus = (id, status) => {
    setPhotos((list) => list.map((photo) => (photo.id === id ? { ...photo, status } : photo)))
  }

  const removePhoto = (id) => {
    setPhotos((list) => list.filter((photo) => photo.id !== id))
    setError('')
  }

  // a file from the picker or dropped on the box
  const pickFile = async (file) => {
    if (!file) return
    try {
      setError('')
      setProcessing(true)
      setStoryPhoto(await compressImage(file))
    } catch (error) {
      setError(error.message)
    } finally {
      setProcessing(false)
      // the same file can be chosen again after "Boshqa rasm"
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer.files[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // a link typed but not added with "Qo'shish" is added now
    let list = photos
    if (type === 'post' && link.trim()) {
      const problem = checkLink(link, photos)
      if (problem) return setError(problem)
      list = [...photos, { id: -1, url: link.trim(), status: 'ok' }]
    }

    if (type === 'post') {
      if (list.length === 0) return setError("Kamida bitta rasm havolasini qo'shing")
      if (list.some((photo) => photo.status === 'broken')) return setError("Ochilmagan rasmni olib tashlang")
    } else if (!storyPhoto) {
      return setError('Rasm tanlang')
    }

    try {
      setSaving(true)
      const data =
        type === 'post'
          ? await api('/posts', { method: 'POST', body: { images: list.map((photo) => photo.url), caption: caption.trim() } })
          : await api('/stories', { method: 'POST', body: { imageUrl: storyPhoto } })

      toast.success(type === 'post' ? 'Post joylandi' : 'Storis joylandi')
      onCreated(type, type === 'post' ? data.post : data.story)
      reset()
      onClose()
    } catch (error) {
      if (!error.silent) setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="create-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="modal-box max-w-lg p-0">
        <header className="flex items-center justify-between border-b border-base-300 px-5 py-4">
          <h2 id="create-title" className="text-lg font-semibold">
            Yangi {type === 'post' ? 'post' : 'storis'}
          </h2>
          <button type="button" className="btn btn-ghost btn-sm btn-circle text-xl" onClick={close} aria-label="Yopish">
            <PiX aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-5">
          {/* what to create */}
          <div role="radiogroup" aria-label="Nima joylaysiz" className="grid grid-cols-2 gap-2 rounded-field bg-base-200 p-1">
            {types.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={type === item.value}
                onClick={() => {
                  setType(item.value)
                  setError('')
                }}
                className={`rounded-[calc(var(--radius-field)-0.25rem)] px-3 py-2 text-left transition-colors ${
                  type === item.value ? 'bg-base-100 shadow-sm' : 'text-base-content/70 hover:text-base-content'
                }`}
              >
                <span className="block font-medium">{item.label}</span>
                <span className="block text-xs text-base-content/60">{item.hint}</span>
              </button>
            ))}
          </div>

          {type === 'post' ? (
            <>
              {/* added photos: the first one is the cover of the post */}
              {photos.length === 0 ? (
                <div className="mx-auto flex aspect-[4/5] w-full max-w-[11rem] flex-col items-center justify-center gap-2 rounded-box bg-base-200 p-4 text-center text-base-content/60">
                  <PiImageSquare className="text-4xl" aria-hidden="true" />
                  <p className="text-sm">Havolani qo'shing, rasm shu yerda ko'rinadi. {MAX_IMAGES} tagacha rasm</p>
                </div>
              ) : (
                <ul className="home-no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1" aria-label="Qo'shilgan rasmlar">
                  {photos.map((photo, index) => (
                    <li
                      key={photo.id}
                      className={`home-comment-enter relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-field bg-base-200 ${
                        photo.status === 'broken' ? 'ring-2 ring-error' : ''
                      }`}
                    >
                      {photo.status === 'loading' && <span className="absolute inset-0 animate-pulse bg-base-300" />}
                      {photo.status === 'broken' ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-2 text-center text-error">
                          <PiImageBroken className="text-2xl" aria-hidden="true" />
                          <span className="text-xs">Ochilmadi</span>
                        </div>
                      ) : (
                        <img
                          src={photo.url}
                          alt={`${index + 1}-rasm`}
                          onLoad={() => setPhotoStatus(photo.id, 'ok')}
                          onError={() => setPhotoStatus(photo.id, 'broken')}
                          className={`size-full object-cover transition-opacity duration-300 ${photo.status === 'ok' ? 'opacity-100' : 'opacity-0'}`}
                        />
                      )}
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[0.65rem] font-medium text-white">
                        {index === 0 ? 'Muqova' : index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        aria-label={`${index + 1}-rasmni olib tashlash`}
                        className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-xs text-white transition-colors hover:bg-black/80"
                      >
                        <PiX aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="create-image" className="text-sm font-medium">
                    Rasm havolasi
                  </label>
                  <span className="text-xs text-base-content/60">
                    {photos.length}/{MAX_IMAGES}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="create-image"
                    type="url"
                    inputMode="url"
                    placeholder="https://picsum.photos/800/1000"
                    aria-invalid={Boolean(error)}
                    disabled={photos.length >= MAX_IMAGES}
                    className={`input min-w-0 flex-1 ${error ? 'input-error' : ''}`}
                    value={link}
                    onChange={(e) => {
                      setLink(e.target.value)
                      setError('')
                    }}
                    onKeyDown={(e) => {
                      // Enter adds the photo instead of sending the whole form
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addLink()
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={addLink}
                    disabled={photos.length >= MAX_IMAGES}
                    className="btn btn-outline shrink-0"
                  >
                    <PiPlusBold aria-hidden="true" />
                    Qo'shish
                  </button>
                </div>
                <FieldError message={error} />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="create-caption" className="text-sm font-medium">
                    Izoh
                  </label>
                  <span className="text-xs text-base-content/60">
                    {caption.length}/{CAPTION_MAX}
                  </span>
                </div>
                <textarea
                  id="create-caption"
                  rows={3}
                  maxLength={CAPTION_MAX}
                  placeholder="Bu lahza haqida bir-ikki so'z"
                  className="textarea w-full resize-none"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3">
              {/* storis: photo from the device. The whole box is a label for the hidden file input,
                  so a tap opens the gallery / camera; on computers a photo can be dropped on it */}
              <label
                htmlFor="create-file"
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`relative aspect-[9/16] w-full max-w-[11rem] cursor-pointer overflow-hidden rounded-box transition-[box-shadow,background-color] ${
                  storyPhoto ? 'bg-black' : 'border-2 border-dashed bg-base-200 hover:bg-base-300/60'
                } ${dragging ? 'border-primary bg-primary/10 ring-4 ring-primary/30' : 'border-base-300'}`}
              >
                {storyPhoto ? (
                  <img src={storyPhoto} alt="Joylanadigan storis" className="size-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
                    {processing ? (
                      <span className="loading loading-spinner loading-md" />
                    ) : (
                      <span className="grid size-12 place-items-center rounded-full bg-primary text-2xl text-primary-content">
                        <PiUploadSimple aria-hidden="true" />
                      </span>
                    )}
                    <span className="text-sm font-medium">{processing ? 'Tayyorlanmoqda' : 'Rasm tanlang'}</span>
                    <span className="text-xs text-base-content/60">Galereyadan yoki kameradan. Kompyuterda rasmni shu yerga tashlang</span>
                  </span>
                )}
              </label>
              <input
                ref={fileInput}
                id="create-file"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => pickFile(e.target.files[0])}
              />

              {storyPhoto && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileInput.current.click()}>
                  <PiImageSquare aria-hidden="true" />
                  Boshqa rasm
                </button>
              )}
              <FieldError message={error} />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary w-full transition-transform active:scale-[0.98]"
            disabled={saving || processing}
          >
            {saving && <span className="loading loading-spinner loading-sm"></span>}
            {saving ? 'Joylanmoqda' : 'Joylash'}
          </button>
        </form>
      </div>

      {/* click outside the box closes the window */}
      <div className="modal-backdrop" onClick={close} aria-hidden="true" />
    </dialog>
  )
}

export default CreateModal
