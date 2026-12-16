
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Trees,
  MapPin,
  CalendarDays,
  UserRound,
  Image as ImageIcon,
  Save,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Trash2,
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
  suspicious: { label: 'Şüpheli', color: 'danger' },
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

function ReportLocation({ report }) {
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
      <div className="alert alert-light border">
        Bu bildirim için geçerli konum bilgisi bulunmuyor.
      </div>
    )
  }

  return (
    <>
      <div
        className="rounded-3 overflow-hidden"
        style={{ height: '350px', position: 'relative', zIndex: 1 }}
      >
        <MapContainer
          center={[latitude, longitude]}
          zoom={14}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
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
            <Popup>{report.title}</Popup>
          </CircleMarker>
        </MapContainer>
      </div>

      <p className="text-muted small mt-2 mb-0">
        Enlem: {latitude.toFixed(6)} · Boylam: {longitude.toFixed(6)}
      </p>

      <a
        href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
        target="_blank"
        rel="noreferrer"
        className="btn btn-outline-success btn-sm mt-3"
      >
        Haritada büyük görüntüle
      </a>
    </>
  )
}

export default function AdminReportDetailPage() {
  const { reportId } = useParams()
  const navigate = useNavigate()

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [suspiciousReason, setSuspiciousReason] = useState('')

  const token = localStorage.getItem('access_token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const headers = {
    Authorization: `Bearer ${token}`,
  }

  async function fetchReport() {
    if (!token || user.role !== 'admin') {
      navigate('/giris')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await api.get('/api/admin/reports', {
        headers,
      })

      const data = response.data

      const allReports = Array.isArray(data)
        ? data
        : Array.isArray(data.items)
          ? data.items
          : []

      const selectedReport = allReports.find(
        (item) => String(item.id) === String(reportId)
      )

      if (!selectedReport) {
        setReport(null)
        setError('Bildirim bulunamadı.')
        return
      }

      setReport(selectedReport)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirim bilgileri yüklenemedi.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [reportId])

  function updateField(field, value) {
    setReport((previous) => ({
      ...previous,
      [field]: value,
    }))

    if (field === 'status' && value !== 'suspicious') {
      setSuspiciousReason('')
    }
  }

  async function saveChanges() {
    if (!report) return

    setError('')
    setMessage('')

    if (report.status === 'suspicious') {
      const reason = suspiciousReason.trim()

      if (reason.length < 5) {
        setError('Şüphe açıklaması en az 5 karakter olmalıdır.')
        return
      }

      if (reason.length > 1000) {
        setError('Şüphe açıklaması en fazla 1000 karakter olabilir.')
        return
      }
    }

    const confirmed = window.confirm(
      report.status === 'suspicious'
        ? 'Bu bildirimi şüpheli olarak incelemeye göndermek istiyor musun?'
        : 'Bildirim değişikliklerini kaydetmek istiyor musun?'
    )

    if (!confirmed) return

    setSaving(true)

    try {
      if (report.status === 'suspicious') {
        await api.post(
          `/api/admin/reports/${report.id}/suspicious`,
          {
            reason: suspiciousReason.trim(),
          },
          { headers }
        )

        setMessage(
          'Bildirim şüpheli olarak incelemeye gönderildi. Hesap henüz kısıtlanmadı.'
        )

        setSuspiciousReason('')
      } else {
        await api.patch(
          `/api/admin/reports/${report.id}/status`,
          {
            status: report.status,
            admin_note: report.admin_note || null,
          },
          { headers }
        )

        setMessage('Bildirim başarıyla güncellendi.')
      }

      await fetchReport()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Değişiklikler kaydedilemedi.'
      )
    } finally {
      setSaving(false)
    }
  }

  // İHBARI SİL
  async function deleteReport() {
    if (!report || deleting || saving) return

    const confirmed = window.confirm(
      `"${report.title}" başlıklı bildirimi kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`
    )

    if (!confirmed) return

    setDeleting(true)
    setError('')
    setMessage('')

    try {
      await api.delete(
        `/api/admin/reports/${report.id}`,
        { headers }
      )

      navigate('/admin/bildirimler', {
        replace: true,
        state: {
          message: 'Bildirim başarıyla silindi.',
        },
      })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirim silinemedi.'
      )
    } finally {
      setDeleting(false)
    }
  }

  const status = report
    ? statusInfo[report.status] || {
        label: report.status || 'Bilinmiyor',
        color: 'secondary',
      }
    : null

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand-icon">
            <Trees size={25} />
          </span>
          <span>Orman İhbar</span>
        </Link>

        <div className="admin-menu-label">YÖNETİM</div>

        <Link to="/admin" className="admin-menu-item">
          <Trees size={19} />
          Genel bakış
        </Link>

        <Link
          to="/admin/bildirimler"
          className="admin-menu-item active"
        >
          <ImageIcon size={19} />
          Tüm bildirimler
        </Link>

        <Link
          to="/admin/supheli-bildirimler"
          className="admin-menu-item"
        >
          <ShieldAlert size={19} />
          Şüpheli bildirimler
        </Link>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">
              YÖNETİM PANELİ
            </span>
            <h1>Bildirim Detayı</h1>
          </div>
        </header>

        <section className="admin-content">
          <Link
            to="/admin/bildirimler"
            className="btn btn-outline-success mb-4 d-inline-flex align-items-center gap-2"
          >
            <ArrowLeft size={17} />
            Tüm bildirimlere dön
          </Link>

          {error && (
            <div className="alert alert-danger">
              <AlertCircle size={18} className="me-2" />
              {typeof error === 'string'
                ? error
                : JSON.stringify(error)}
            </div>
          )}

          {message && (
            <div className="alert alert-success">
              <CheckCircle2 size={18} className="me-2" />
              {message}
            </div>
          )}

          {loading ? (
            <div className="admin-empty">
              <div className="spinner-border text-success" />
              <p>Bildirim detayları yükleniyor...</p>
            </div>
          ) : report ? (
            <>
              {/* BİLDİRİM BİLGİLERİ */}
              <section className="admin-table-card mb-4">
                <div className="p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span className="badge bg-light text-dark">
                      Bildirim #{report.id}
                    </span>

                    <span className={`badge text-bg-${status.color}`}>
                      {status.label}
                    </span>
                  </div>

                  <h2 className="fw-bold mb-3">
                    {report.title}
                  </h2>

                  <p
                    className="text-muted"
                    style={{ whiteSpace: 'pre-wrap' }}
                  >
                    {report.description}
                  </p>

                  <hr />

                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex align-items-center gap-2">
                      <UserRound size={19} />
                      Vatandaş #{report.user_id}
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <MapPin size={19} />
                      {report.address}
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <CalendarDays size={19} />
                      {formatDate(report.created_at)}
                    </div>

                    <div>
                      <strong>Kategori:</strong>{' '}
                      {report.category?.name ||
                        report.category_name ||
                        'Belirtilmemiş'}
                    </div>
                  </div>
                </div>
              </section>

              {/* FOTOĞRAFLAR */}
              <section className="admin-table-card mb-4">
                <div className="p-4">
                  <h3 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <ImageIcon size={21} />
                    Bildirim fotoğrafları
                  </h3>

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
                              alt={`Bildirim ${report.id}`}
                              style={{
                                width: '220px',
                                height: '170px',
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
                    <p className="text-muted mb-0">
                      Bu bildirime fotoğraf eklenmemiş.
                    </p>
                  )}
                </div>
              </section>

              {/* KONUM */}
              <section className="admin-table-card mb-4">
                <div className="p-4">
                  <h3 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <MapPin size={21} />
                    Olayın konumu
                  </h3>

                  <ReportLocation report={report} />
                </div>
              </section>

              {/* BİLDİRİM YÖNETİMİ */}
              <section className="admin-table-card mb-4">
                <div className="p-4">
                  <h3 className="fw-bold mb-4">
                    Bildirim yönetimi
                  </h3>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Bildirim durumu
                    </label>

                    <select
                      className="form-select"
                      value={report.status || 'new'}
                      onChange={(event) =>
                        updateField('status', event.target.value)
                      }
                    >
                      <option value="new">Yeni bildirildi</option>
                      <option value="reviewing">İnceleniyor</option>
                      <option value="in_progress">İşlem başlatıldı</option>
                      <option value="resolved">Çözüldü</option>
                      <option value="rejected">Reddedildi</option>
                      <option value="suspicious">Şüpheli</option>
                    </select>
                  </div>

                  {report.status === 'suspicious' && (
                    <div className="alert alert-warning">
                      <div className="d-flex align-items-center gap-2 fw-semibold mb-2">
                        <ShieldAlert size={19} />
                        Şüpheli bildirim açıklaması
                      </div>

                      <p className="small mb-3">
                        Bu bildirim şüpheli olarak incelemeye gönderilecek.
                        Yönetici incelemesi onaylanmadan kullanıcı hesabına
                        kısıtlama uygulanmayacaktır.
                      </p>

                      <label className="form-label fw-semibold">
                        Şüphe gerekçesi
                      </label>

                      <textarea
                        className="form-control"
                        rows="3"
                        maxLength={1000}
                        placeholder="Örneğin: Bildirim fotoğrafı ile belirtilen konum arasında tutarsızlık bulunuyor."
                        value={suspiciousReason}
                        onChange={(event) =>
                          setSuspiciousReason(event.target.value)
                        }
                      />

                      <small className="text-muted">
                        {suspiciousReason.length}/1000 karakter
                      </small>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Yönetici notu
                    </label>

                    <textarea
                      className="form-control"
                      rows="4"
                      placeholder="Vatandaşa gösterilecek yönetici notunu yaz..."
                      value={report.admin_note || ''}
                      onChange={(event) =>
                        updateField('admin_note', event.target.value)
                      }
                    />
                  </div>

                  {/* SİL VE KAYDET BUTONLARI */}
                  <div className="d-flex flex-wrap justify-content-between gap-3">

                    <button
                      type="button"
                      className="btn btn-outline-danger d-flex align-items-center gap-2"
                      onClick={deleteReport}
                      disabled={deleting || saving}
                    >
                      <Trash2 size={18} />
                      {deleting ? 'Siliniyor...' : 'Bildirimi Sil'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-forest d-flex align-items-center gap-2"
                      onClick={saveChanges}
                      disabled={
                        saving ||
                        deleting ||
                        (
                          report.status === 'suspicious' &&
                          suspiciousReason.trim().length < 5
                        )
                      }
                    >
                      <Save size={18} />
                      {saving
                        ? 'Kaydediliyor...'
                        : 'Değişiklikleri kaydet'}
                    </button>

                  </div>
                </div>
              </section>
            </>
          ) : null}
        </section>
      </main>
    </div>
  )
}
