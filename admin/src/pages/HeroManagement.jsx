import { useCallback, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import Nav from '../component/Nav'
import SideBar from '../component/SideBar'
import { authDataContext } from '../context/AuthContext'

const emptyForm = {
  title: '',
  subtitle: '',
  buttonText: 'Shop Now',
  buttonLink: '/collection',
  displayOrder: 0,
}

function ImagePreview({ file, fallback }) {
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (!file) {
      setPreview('')
      return undefined
    }
    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  return preview || fallback
    ? <img src={preview || fallback} alt="Hero slide preview" className="h-44 w-full rounded-xl bg-[#E8F0E3] object-contain" />
    : <div aria-label="No image selected" className="flex h-44 w-full items-center justify-center rounded-xl bg-[#E8F0E3] text-sm text-[#406F3A]">Image preview</div>
}

function HeroManagement() {
  const { serverUrl } = useContext(authDataContext)
  const [slides, setSlides] = useState([])
  const [newForm, setNewForm] = useState(emptyForm)
  const [newImage, setNewImage] = useState(null)
  const [newMobileImage, setNewMobileImage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [reordering, setReordering] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadSlides = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await axios.get(`${serverUrl}/api/hero/admin`, { withCredentials: true })
      if (!Array.isArray(response.data)) throw new Error('Invalid hero slide response.')
      setSlides(response.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to load hero slides.')
    } finally {
      setLoading(false)
    }
  }, [serverUrl])

  useEffect(() => {
    loadSlides()
  }, [loadSlides])

  const setSlideField = (id, field, value) => {
    setSlides((current) => current.map((slide) =>
      slide._id === id ? { ...slide, [field]: value } : slide
    ))
  }

  const submitSlide = async (event, slide) => {
    event.preventDefault()
    const formElement = event.currentTarget
    setSaving(true)
    setError('')
    setMessage('')
    const formData = new FormData()
    for (const field of ['title', 'subtitle', 'buttonText', 'buttonLink', 'displayOrder']) {
      formData.append(field, slide[field] ?? '')
    }
    if (slide.selectedImage) formData.append('image', slide.selectedImage)
    if (slide.selectedMobileImage) formData.append('mobileImage', slide.selectedMobileImage)
    if (slide.removeMobileImage) formData.append('removeMobileImage', 'true')

    try {
      const response = slide._id
        ? await axios.put(`${serverUrl}/api/hero/${slide._id}`, formData, { withCredentials: true })
        : await axios.post(`${serverUrl}/api/hero`, formData, { withCredentials: true })
      if (!response.data?.slide?._id) {
        throw new Error('The server did not confirm that the hero slide was saved.')
      }
      if (!slide._id) formElement.reset()
      setMessage(response.data.warning
        ? `${response.data.message} ${response.data.warning}`
        : response.data.message)
      if (!slide._id) {
        const nextOrder = slides.length
          ? Math.max(...slides.map((item) => Number(item.displayOrder) || 0)) + 1
          : 0
        setNewForm({ ...emptyForm, displayOrder: nextOrder })
        setNewImage(null)
        setNewMobileImage(null)
      }
      await loadSlides()
    } catch (requestError) {
      const responseMessage = requestError.response?.data?.message
      const message = typeof responseMessage === 'string' && responseMessage.trim()
        ? responseMessage
        : typeof requestError.response?.data === 'string' && requestError.response.data.trim()
          ? requestError.response.data
        : requestError.code === 'ERR_NETWORK'
          ? `Cannot reach the backend at ${serverUrl}. Check the backend URL, server availability, and CORS configuration.`
          : requestError.response
            ? `Saving the hero slide failed (HTTP ${requestError.response.status}).`
            : requestError.message || 'Unable to save the hero slide.'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const removeSlide = async (slide) => {
    if (!window.confirm('Delete this hero slide?')) return
    setDeletingId(slide._id)
    setError('')
    setMessage('')
    try {
      const response = await axios.delete(`${serverUrl}/api/hero/${slide._id}`, { withCredentials: true })
      setSlides((current) => current.filter((item) => item._id !== slide._id))
      setMessage(response.data.warning
        ? `${response.data.message} ${response.data.warning}`
        : response.data.message)
      await loadSlides()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete the hero slide.')
    } finally {
      setDeletingId(null)
    }
  }

  const saveOrder = async () => {
    setReordering(true)
    setError('')
    setMessage('')
    try {
      const response = await axios.put(
        `${serverUrl}/api/hero/reorder`,
        { slides: slides.map(({ _id, displayOrder }) => ({ id: _id, displayOrder: Number(displayOrder) })) },
        { withCredentials: true }
      )
      setSlides(response.data.slides)
      setMessage(response.data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update slide order.')
    } finally {
      setReordering(false)
    }
  }

  const renderFields = (slide, onChange) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">
        Title
        <input maxLength="120" value={slide.title || ''} onChange={(event) => onChange('title', event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#C8D8C1] bg-white px-3 py-2" />
      </label>
      <label className="text-sm font-medium">
        Subtitle
        <input maxLength="240" value={slide.subtitle || ''} onChange={(event) => onChange('subtitle', event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#C8D8C1] bg-white px-3 py-2" />
      </label>
      <label className="text-sm font-medium">
        Button text
        <input required maxLength="40" value={slide.buttonText ?? 'Shop Now'} onChange={(event) => onChange('buttonText', event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#C8D8C1] bg-white px-3 py-2" />
      </label>
      <label className="text-sm font-medium">
        Button link (site path or HTTPS URL)
        <input required maxLength="500" value={slide.buttonLink ?? '/collection'} onChange={(event) => onChange('buttonLink', event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#C8D8C1] bg-white px-3 py-2" />
      </label>
      <label className="text-sm font-medium">
        Display order
        <input required type="number" min="0" step="1" value={slide.displayOrder ?? 0}
          onChange={(event) => onChange('displayOrder', event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#C8D8C1] bg-white px-3 py-2" />
      </label>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#ACC8A2] via-[#BBCCAD] to-[#D0E4C2] text-[#1F3D2E]">
      <Nav />
      <SideBar />
      <main className="ml-0 min-h-screen px-5 pb-12 pt-[110px] md:ml-[220px] sm:px-8 lg:px-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Hero Section</h1>
            <p className="mt-2 text-[#2D4638]/80">Manage the banners displayed on your storefront.</p>
          </div>
          <button type="button" onClick={loadSlides} disabled={loading}
            className="rounded-full border border-[#1F4D3A] px-4 py-2 text-sm font-semibold hover:bg-white/50 disabled:opacity-60">
            Refresh
          </button>
        </div>

        {message && <p role="status" className="mb-4 rounded-lg bg-green-100 px-4 py-3 text-green-900">{message}</p>}
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-100 px-4 py-3 text-red-900">{error}</p>}

        <section className="mb-8 rounded-2xl border border-[#D7E8D2] bg-white/80 p-5 shadow-sm sm:p-7">
          <h2 className="mb-5 text-xl font-semibold">Add a slide</h2>
          <form onSubmit={(event) => submitSlide(event, { ...newForm, selectedImage: newImage, selectedMobileImage: newMobileImage })} className="grid gap-5 lg:grid-cols-[minmax(240px,360px)_1fr]">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <ImagePreview file={newImage} fallback="" />
                <label className="mt-3 block text-sm font-medium">
                  Desktop image (JPEG, PNG, or WebP; up to 10 MB)
                  <input required type="file" accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setNewImage(event.target.files?.[0] || null)}
                    className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E1F2D0] file:px-3 file:py-2" />
                </label>
              </div>
              <div>
                <ImagePreview file={newMobileImage} fallback="" />
                <label className="mt-3 block text-sm font-medium">
                  Mobile image (optional; use a composition suited to the mobile banner)
                  <input type="file" accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setNewMobileImage(event.target.files?.[0] || null)}
                    className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E1F2D0] file:px-3 file:py-2" />
                </label>
              </div>
            </div>
            <div>
              {renderFields(newForm, (field, value) => setNewForm((current) => ({ ...current, [field]: value })))}
              <button type="submit" disabled={saving}
                className="mt-5 rounded-full bg-[#1F4D3A] px-6 py-3 font-semibold text-white hover:bg-[#406F3A] disabled:opacity-60">
                {saving ? 'Saving…' : 'Add slide'}
              </button>
            </div>
          </form>
        </section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Current slides ({slides.length})</h2>
          <button type="button" onClick={saveOrder} disabled={reordering || loading || slides.length < 2}
            className="rounded-full bg-[#406F3A] px-5 py-2.5 font-semibold text-white hover:bg-[#31572D] disabled:opacity-60">
            {reordering ? 'Saving order…' : 'Save display order'}
          </button>
        </div>

        {loading ? <p className="py-8 text-center">Loading slides…</p> : slides.length === 0 ? (
          <p className="rounded-xl bg-white/70 p-6">No managed hero slides yet. Add a slide above to publish one.</p>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {slides.map((slide, index) => (
              <form key={slide._id} onSubmit={(event) => submitSlide(event, slide)}
                className="rounded-2xl border border-[#D7E8D2] bg-white/85 p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold">Slide {index + 1}</h3>
                  <button type="button" disabled={deletingId === slide._id} onClick={() => removeSlide(slide)}
                    className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60">
                    {deletingId === slide._id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <ImagePreview file={slide.selectedImage} fallback={slide.imageUrl} />
                    <label className="my-4 block text-sm font-medium">
                      Replace desktop image (optional)
                      <input type="file" accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setSlideField(slide._id, 'selectedImage', event.target.files?.[0] || null)}
                        className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E1F2D0] file:px-3 file:py-2" />
                    </label>
                  </div>
                  <div>
                    <ImagePreview file={slide.selectedMobileImage} fallback={slide.mobileImageUrl || slide.imageUrl} />
                    <label className="my-4 block text-sm font-medium">
                      Replace mobile image (optional)
                      <input type="file" accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setSlideField(slide._id, 'selectedMobileImage', event.target.files?.[0] || null)}
                        className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E1F2D0] file:px-3 file:py-2" />
                    </label>
                    {slide.mobileImageUrl && !slide.removeMobileImage && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={Boolean(slide.removeMobileImage)}
                          onChange={(event) => setSlideField(slide._id, 'removeMobileImage', event.target.checked)} />
                        Use the desktop image on mobile
                      </label>
                    )}
                  </div>
                </div>
                {renderFields(slide, (field, value) => setSlideField(slide._id, field, value))}
                <button type="submit" disabled={saving}
                  className="mt-5 rounded-full bg-[#1F4D3A] px-6 py-2.5 font-semibold text-white hover:bg-[#406F3A] disabled:opacity-60">
                  {saving ? 'Saving…' : 'Save slide'}
                </button>
              </form>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default HeroManagement
