
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  FileText,
  Plus,
  RefreshCw,
  Trees,
  ShieldAlert,
  CalendarClock,
  Image as ImageIcon,
} from 'lucide-react'

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from 'react-leaflet'

import api from '../services/api'

const API_BASE_URL = 'http://127.0.0.1:8000'

const statusInfo = {
  new: { label: 'Yeni bildirildi', color: 'primary' },
  reviewing: { label: 'İnceleniyor', color: 'warning' },
  in_progress: { label: 'İşlem başlatıldı', color: 'info' },
  resolved: { label: 'Çözüldü', color: 'success' },
  rejected: { label: 'Reddedildi', color: 'danger' },
}

function formatDate(date) {
  if (!date) return 'Tarih bilgisi yok'

  return new Date(date).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getImageUrl(image) {
  if (!image?.image_url) return null

  if (image.image_url.startsWith('http')) {
    return image.image_url
  }

  return `${API_BASE_URL}${image.image_url}`
}

function ReportMap({ report }) {
  const latitude = Number(report.latitude)
  const longitude = Number(report.longitude)

  const validCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180

  if (!validCoordinates) {
    return (
      <p className="text-muted small mb-0">
        Bu bildirim için konum bilgisi bulunmuyor.
      </p>
    )
  }

  return (
    <MapContainer
      center={[latitude, longitude]}
      zoom={14}
      scrollWheelZoom={false}
      style={{
        height: '260px',
        width: '100%',
        borderRadius: '12px',
        zIndex: 1,
      }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <CircleMarker
        center={[latitude, longitude]}
        radius={10}
        pathOptions={{
          color: '#174d35',
          fillColor: '#2e8b57',
          fillOpacity: 0.9,
        }}
      >
        <Popup>
          {report.title}
        </Popup>
      </CircleMarker>
    </MapContainer>
  )
}

export default function MyReportsPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [restriction, setRestriction] = useState(null)
  const [restrictionLoading, setRestrictionLoading] = useState(true)
  const [restrictionError, setRestrictionError] = useState('')

  async function fetchReports() {
    setLoading(true)
    setError('')

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Bildirimlerini görmek için giriş yapmalısın.')
      setLoading(false)
      setRestrictionLoading(false)
      return
    }

    try {
      const response = await api.get('/api/reports/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = response.data

      setReports(
        Array.isArray(data)
          ? data
          : Array.isArray(data.items)
            ? data.items
            : []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirimler yüklenemedi. Lütfen tekrar dene.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function fetchRestriction() {
    const token = localStorage.getItem('access_token')

    if (!token) {
      setRestrictionLoading(false)
      return
    }

    setRestrictionLoading(true)
    setRestrictionError('')

    try {
      const response = await api.get(
        '/api/reports/restriction-status',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      setRestriction(response.data)
    } catch (err) {
      setRestrictionError(
        'Hesap kısıtlama bilgisi alınamadı. Güvenlik nedeniyle yeni bildirim oluşturma seçeneği gösterilmiyor.'
      )
    } finally {
      setRestrictionLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
    fetchRestriction()
  }, [])

  const isRestricted = restriction?.active === true

  const canCreateReport =
    !restrictionLoading &&
    !restrictionError &&
    restriction?.active === false

  return (
    <main className="report-section">
      <div className="container py-5">

        <Link to="/panel" className="report-back">
          <ArrowLeft size={18} />
          Vatandaş paneline dön
        </Link>

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mt-4 mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <Trees size={25} color="#276749" />
              <span className="text-muted small fw-semibold">
                VATANDAŞ PANELİ
              </span>
            </div>

            <h1 className="fw-bold mb-2">Bildirimlerim</h1>

            <p className="text-muted mb-0">
              Oluşturduğun çevre kirliliği bildirimlerini buradan takip edebilirsin.
            </p>
          </div>

          {canCreateReport && (
            <Link
              to="/bildirim-olustur"
              className="btn btn-forest d-inline-flex align-items-center gap-2"
            >
              <Plus size={18} />
              Yeni bildirim
            </Link>
          )}
        </div>

        {isRestricted && (
          <div className="alert alert-warning d-flex gap-3 align-items-start mb-4">
            <ShieldAlert size={25} className="flex-shrink-0" />

            <div>
              <h5 className="fw-bold">
                Geçici hesap kısıtlaması
              </h5>

              <p className="mb-2">
                Yeni bildirim oluşturma yetkin geçici olarak kısıtlanmıştır.
                Mevcut bildirimlerini görüntülemeye devam edebilirsin.
              </p>

              <p className="mb-2">
                <strong>Kısıtlama gerekçesi:</strong>{' '}
                {restriction.reason || 'Gerekçe belirtilmemiş.'}
              </p>

              <div className="d-flex align-items-center gap-2">
                <CalendarClock size={17} />
                <span>
                  <strong>Bitiş tarihi:</strong>{' '}
                  {formatDate(restriction.ends_at)}
                </span>
              </div>
            </div>
          </div>
        )}

        {!restrictionLoading && restrictionError && (
          <div className="alert alert-warning">
            <ShieldAlert size={18} className="me-2" />
            {restrictionError}
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            {typeof error === 'string' ? error : JSON.stringify(error)}
          </div>
        )}

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" />
            <p className="text-muted mt-3">
              Bildirimlerin yükleniyor...
            </p>
          </div>
        ) : !error && reports.length === 0 ? (
          <div className="bg-white rounded-4 shadow-sm text-center p-5">
            <FileText size={48} color="#8a9b8e" />

            <h4 className="fw-bold mt-3">
              Henüz bildirimin bulunmuyor
            </h4>

            <p className="text-muted">
              Ormanlarda karşılaştığın çevre kirliliğini bize bildirebilirsin.
            </p>

            {canCreateReport && (
              <Link
                to="/bildirim-olustur"
                className="btn btn-forest mt-2"
              >
                İlk bildirimini oluştur
              </Link>
            )}

            {isRestricted && (
              <p className="text-muted mt-3 mb-0">
                Aktif kısıtlaman nedeniyle şu anda yeni bildirim oluşturamazsın.
              </p>
            )}
          </div>
        ) : (
          !error && (
            <>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="text-muted">
                  Toplam <strong>{reports.length}</strong> bildirim
                </span>

                <button
                  type="button"
                  className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
                  onClick={fetchReports}
                  disabled={loading}
                >
                  <RefreshCw size={15} />
                  Yenile
                </button>
              </div>

              <div className="row g-3">
                {reports.map((report) => {
                  const status = statusInfo[report.status] || {
                    label: report.status || 'Durum bilinmiyor',
                    color: 'secondary',
                  }

                  return (
                    <div className="col-12" key={report.id}>
                      <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-body p-4">

                          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                            <span className="badge bg-light text-dark">
                              Bildirim #{report.id}
                            </span>

                            <span className={`badge text-bg-${status.color}`}>
                              {status.label}
                            </span>
                          </div>

                          <h5 className="fw-bold mb-2">
                            {report.title}
                          </h5>

                          <p className="text-muted mb-3">
                            {report.description}
                          </p>

                          <div className="d-flex flex-wrap gap-3 text-muted small">
                            <span className="d-flex align-items-center gap-1">
                              <FileText size={15} />
                              {report.category?.name ||
                                report.category_name ||
                                'Atık kategorisi'}
                            </span>

                            <span className="d-flex align-items-center gap-1">
                              <CalendarDays size={15} />
                              {formatDate(report.created_at)}
                            </span>

                            <span className="d-flex align-items-center gap-1">
                              <MapPin size={15} />
                              {report.address}
                            </span>
                          </div>

                          {report.admin_note && (
                            <div className="alert alert-light border mt-3 mb-0">
                              <strong>Yönetici notu:</strong>
                              <p className="mb-0 mt-1">
                                {report.admin_note}
                              </p>
                            </div>
                          )}

                          <hr className="my-4" />

                          <div className="mb-4">
                            <h6 className="fw-bold d-flex align-items-center gap-2 mb-3">
                              <ImageIcon size={18} />
                              Bildirim fotoğrafları
                            </h6>

                            {report.images?.length > 0 ? (
                              <div className="d-flex flex-wrap gap-3">
                                {report.images.map((image) => {
                                  const imageUrl = getImageUrl(image)

                                  return imageUrl ? (
                                    <a
                                      key={image.id}
                                      href={imageUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <img
                                        src={imageUrl}
                                        alt={`Bildirim ${report.id} fotoğrafı`}
                                        style={{
                                          width: '180px',
                                          height: '140px',
                                          objectFit: 'cover',
                                          borderRadius: '12px',
                                          border: '1px solid #dee2e6',
                                        }}
                                      />
                                    </a>
                                  ) : null
                                })}
                              </div>
                            ) : (
                              <p className="text-muted small mb-0">
                                Bu bildirime henüz fotoğraf eklenmemiş.
                              </p>
                            )}
                          </div>

                          <div className="mb-2">
                            <h6 className="fw-bold d-flex align-items-center gap-2 mb-3">
                              <MapPin size={18} />
                              Olayın konumu
                            </h6>

                            <ReportMap report={report} />
                          </div>

                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )
        )}
      </div>
    </main>
  )
}
