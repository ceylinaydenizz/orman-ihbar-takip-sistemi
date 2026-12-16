
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  MapPin,
  Send,
  Trees,
  ImagePlus,
} from 'lucide-react'
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  useMapEvents,
} from 'react-leaflet'
import api from '../services/api'

const DEFAULT_CENTER = [38.4237, 27.1428]

function LocationPicker({ position, onSelect }) {
  useMapEvents({
    click(event) {
      onSelect([
        event.latlng.lat,
        event.latlng.lng,
      ])
    },
  })

  return position ? (
    <CircleMarker
      center={position}
      radius={9}
      pathOptions={{
        color: '#174d35',
        fillColor: '#2e8b57',
        fillOpacity: 0.9,
      }}
    />
  ) : null
}

export default function CreateReportPage() {
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [images, setImages] = useState([])
  const [position, setPosition] = useState(null)

  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    description: '',
    address: '',
    latitude: '',
    longitude: '',
  })

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await api.get('/api/categories/')
        setCategories(response.data)
      } catch (err) {
        setError('Kategoriler yüklenemedi. Backend bağlantısını kontrol et.')
      } finally {
        setLoadingCategories(false)
      }
    }

    fetchCategories()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    if (name === 'latitude' || name === 'longitude') {
      setFormData((previous) => {
        const updated = {
          ...previous,
          [name]: value,
        }

        const lat = Number(updated.latitude)
        const lng = Number(updated.longitude)

        if (
          updated.latitude !== '' &&
          updated.longitude !== '' &&
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180
        ) {
          setPosition([lat, lng])
        } else {
          setPosition(null)
        }

        return updated
      })
    }
  }

  function handleMapSelect(coords) {
    setPosition(coords)

    setFormData((previous) => ({
      ...previous,
      latitude: coords[0].toFixed(6),
      longitude: coords[1].toFixed(6),
    }))
  }

  function handleImageChange(event) {
    const selectedFiles = Array.from(event.target.files || [])
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (selectedFiles.some((file) => !allowedTypes.includes(file.type))) {
      setError('Yalnızca JPG, PNG ve WEBP fotoğrafları yükleyebilirsin.')
      event.target.value = ''
      return
    }

    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      setError('Her fotoğraf en fazla 5 MB olabilir.')
      event.target.value = ''
      return
    }

    setError('')
    setImages(selectedFiles)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Bildirim oluşturmak için önce giriş yapmalısın.')
      return
    }

    if (!formData.category_id) {
      setError('Lütfen bir atık kategorisi seç.')
      return
    }

    if (
      formData.latitude === '' ||
      formData.longitude === ''
    ) {
      setError('Lütfen haritadan olayın konumunu seç.')
      return
    }

    setSubmitting(true)

    try {
      const reportResponse = await api.post(
        '/api/reports/',
        {
          title: formData.title,
          category_id: Number(formData.category_id),
          description: formData.description,
          address: formData.address,
          latitude: Number(formData.latitude),
          longitude: Number(formData.longitude),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const reportId = reportResponse.data.id

      if (images.length > 0) {
        const imageData = new FormData()

        images.forEach((image) => {
          imageData.append('images', image)
        })

        await api.post(
          `/api/reports/${reportId}/images`,
          imageData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
      }

      setSuccess('Bildirimin başarıyla oluşturuldu!')

      setTimeout(() => {
        navigate('/panel')
      }, 1800)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirim oluşturulamadı. Bilgilerini kontrol edip tekrar dene.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="report-section">
      <div className="container py-5">
        <Link to="/panel" className="report-back">
          <ArrowLeft size={18} /> Vatandaş paneline dön
        </Link>

        <div className="report-card mx-auto mt-4">
          <div className="report-heading">
            <span className="report-heading-icon">
              <Trees size={27} />
            </span>

            <div>
              <h1>Yeni bildirim oluştur</h1>
              <p>Karşılaştığın çevre kirliliğini bizimle paylaş.</p>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success" role="alert">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="title" className="form-label">
                Bildirim başlığı
              </label>

              <input
                id="title"
                name="title"
                type="text"
                className="form-control report-input"
                placeholder="Örn. Ormanlık alana dökülen evsel atıklar"
                value={formData.title}
                onChange={handleChange}
                minLength={3}
                maxLength={150}
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="category_id" className="form-label">
                Atık kategorisi
              </label>

              <select
                id="category_id"
                name="category_id"
                className="form-select report-input"
                value={formData.category_id}
                onChange={handleChange}
                required
                disabled={loadingCategories}
              >
                <option value="">
                  {loadingCategories
                    ? 'Kategoriler yükleniyor...'
                    : 'Kategori seçiniz'}
                </option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label htmlFor="description" className="form-label">
                Açıklama
              </label>

              <textarea
                id="description"
                name="description"
                className="form-control report-input"
                rows="5"
                placeholder="Gözlemlediğin çevre kirliliğini ayrıntılı şekilde açıkla..."
                value={formData.description}
                onChange={handleChange}
                minLength={10}
                maxLength={2000}
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="address" className="form-label">
                Olayın gerçekleştiği adres
              </label>

              <div className="report-location-input">
                <MapPin size={19} />

                <input
                  id="address"
                  name="address"
                  type="text"
                  className="form-control report-input"
                  placeholder="İl, ilçe, mahalle veya açık adres"
                  value={formData.address}
                  onChange={handleChange}
                  minLength={5}
                  maxLength={300}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label">
                Haritadan konum seç
              </label>

              <p className="text-muted small">
                Olayın gerçekleştiği noktaya harita üzerinde tıkla.
                Yeşil işaretçi seçtiğin konumu gösterecek.
              </p>

              <div className="report-map">
                <MapContainer
                  center={DEFAULT_CENTER}
                  zoom={6}
                  scrollWheelZoom={true}
                  className="report-map-container"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <LocationPicker
                    position={position}
                    onSelect={handleMapSelect}
                  />
                </MapContainer>
              </div>

              <small className="text-muted d-block mt-2">
                Haritaya tıklayarak konumu belirleyebilirsin.
              </small>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label htmlFor="latitude" className="form-label">
                  Enlem (Latitude)
                </label>

                <input
                  id="latitude"
                  name="latitude"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  className="form-control report-input"
                  placeholder="Haritadan otomatik doldurulur"
                  value={formData.latitude}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="longitude" className="form-label">
                  Boylam (Longitude)
                </label>

                <input
                  id="longitude"
                  name="longitude"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  className="form-control report-input"
                  placeholder="Haritadan otomatik doldurulur"
                  value={formData.longitude}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="images" className="form-label">
                Fotoğraflar
              </label>

              <label htmlFor="images" className="report-upload">
                <ImagePlus size={27} />
                <span>Fotoğraf seçmek için tıkla</span>
                <small>JPG, PNG veya WEBP · Her fotoğraf en fazla 5 MB</small>
              </label>

              <input
                id="images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="d-none"
                onChange={handleImageChange}
              />

              {images.length > 0 && (
                <p className="report-file-info mt-2">
                  <Camera size={16} /> {images.length} fotoğraf seçildi.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-forest btn-lg w-100 justify-content-center"
              disabled={submitting || loadingCategories}
            >
              {submitting ? 'Bildirimin gönderiliyor...' : 'Bildirimi gönder'}
              {!submitting && <Send size={18} />}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
