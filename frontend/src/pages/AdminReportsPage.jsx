
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Trees,
  LayoutDashboard,
  FileText,
  ShieldAlert,
  LogOut,
  RefreshCw,
  MapPin,
  CalendarDays,
  UserRound,
  Save,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Filter,
  X,
} from 'lucide-react'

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

export default function AdminReportsPage() {
  const navigate = useNavigate()

  const [reports, setReports] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [savingId, setSavingId] = useState(null)

  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const token = localStorage.getItem('access_token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const headers = {
    Authorization: `Bearer ${token}`,
  }

  async function fetchReports() {
    if (!token || user.role !== 'admin') {
      navigate('/giris')
      return
    }

    setLoading(true)
    setError('')

    try {
      const [reportsResponse, categoriesResponse] = await Promise.all([
        api.get('/api/admin/reports', { headers }),
        api.get('/api/categories/', { headers }),
      ])

      const reportData = reportsResponse.data
      const categoryData = categoriesResponse.data

      setReports(
        Array.isArray(reportData)
          ? reportData
          : Array.isArray(reportData.items)
            ? reportData.items
            : []
      )

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : Array.isArray(categoryData.items)
            ? categoryData.items
            : []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirimler veya kategoriler yüklenemedi.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/giris')
  }

  function updateLocalReport(reportId, field, value) {
    setReports((previous) =>
      previous.map((report) =>
        report.id === reportId
          ? { ...report, [field]: value }
          : report
      )
    )
  }

  async function saveReport(report) {
    setSavingId(report.id)
    setError('')
    setMessage('')

    try {
      await api.patch(
        `/api/admin/reports/${report.id}/status`,
        {
          status: report.status,
          admin_note: report.admin_note || null,
        },
        { headers }
      )

      setMessage(`Bildirim #${report.id} başarıyla güncellendi.`)
      await fetchReports()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Bildirim güncellenemedi.'
      )
    } finally {
      setSavingId(null)
    }
  }

  function getCategoryName(report) {
    const category = categories.find(
      (item) => item.id === report.category_id
    )

    return category?.name || `Kategori #${report.category_id}`
  }

  const filteredReports = reports.filter((report) => {
    const matchesStatus =
      statusFilter === 'all' || report.status === statusFilter

    const matchesCategory =
      categoryFilter === 'all' ||
      String(report.category_id) === categoryFilter

    const reportDate = report.created_at
      ? new Date(report.created_at)
      : null

    const matchesStartDate =
      !startDate ||
      (reportDate && reportDate >= new Date(`${startDate}T00:00:00`))

    const matchesEndDate =
      !endDate ||
      (reportDate && reportDate <= new Date(`${endDate}T23:59:59`))

    return (
      matchesStatus &&
      matchesCategory &&
      matchesStartDate &&
      matchesEndDate
    )
  })

  function clearFilters() {
    setStatusFilter('all')
    setCategoryFilter('all')
    setStartDate('')
    setEndDate('')
  }

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    startDate !== '' ||
    endDate !== ''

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
          <LayoutDashboard size={19} />
          Genel bakış
        </Link>

        <Link
          to="/admin/bildirimler"
          className="admin-menu-item active"
        >
          <FileText size={19} />
          Tüm bildirimler
        </Link>

        <Link
          to="/admin/supheli-bildirimler"
          className="admin-menu-item"
        >
          <ShieldAlert size={19} />
          Şüpheli bildirimler
        </Link>

        <div className="admin-sidebar-bottom">
          <button
            type="button"
            className="admin-menu-item admin-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Çıkış yap
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">YÖNETİM PANELİ</span>
            <h1>Tüm Bildirimler</h1>
          </div>

          <div className="admin-user">
            <span className="admin-avatar">A</span>
            <div>
              <strong>Yönetici</strong>
              <small>Admin hesabı</small>
            </div>
          </div>
        </header>

        <section className="admin-content">
          <div className="admin-welcome">
            <div>
              <h2>Bildirim yönetimi</h2>
              <p>
                Vatandaşlardan gelen bildirimleri incele ve durumlarını güncelle.
              </p>
            </div>

            <button
              type="button"
              className="admin-refresh"
              onClick={fetchReports}
              disabled={loading}
            >
              <RefreshCw size={17} />
              Yenile
            </button>
          </div>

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

          <section className="admin-table-card mb-4">
            <div className="admin-table-heading">
              <div>
                <h3 className="d-flex align-items-center gap-2">
                  <Filter size={20} />
                  Bildirim filtreleri
                </h3>
                <p>İstediğin kriterlere göre bildirimleri listele.</p>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={clearFilters}
                >
                  <X size={15} />
                  Filtreleri temizle
                </button>
              )}
            </div>

            <div className="row g-3">
              <div className="col-md-6 col-lg-3">
                <label className="form-label fw-semibold">
                  Bildirim durumu
                </label>
                <select
                  className="form-select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">Tüm durumlar</option>
                  <option value="new">Yeni bildirildi</option>
                  <option value="reviewing">İnceleniyor</option>
                  <option value="in_progress">İşlem başlatıldı</option>
                  <option value="resolved">Çözüldü</option>
                  <option value="rejected">Reddedildi</option>
                </select>
              </div>

              <div className="col-md-6 col-lg-3">
                <label className="form-label fw-semibold">
                  Kategori
                </label>
                <select
                  className="form-select"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">Tüm kategoriler</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-6 col-lg-3">
                <label className="form-label fw-semibold">
                  Başlangıç tarihi
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>

              <div className="col-md-6 col-lg-3">
                <label className="form-label fw-semibold">
                  Bitiş tarihi
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="admin-table-card">
            <div className="admin-table-heading">
              <div>
                <h3>Gelen bildirimler</h3>
                <p>
                  Gösterilen {filteredReports.length} / {reports.length} bildirim
                </p>
              </div>
            </div>

            {loading ? (
              <div className="admin-empty">
                <div className="spinner-border text-success" />
                <p>Bildirimler yükleniyor...</p>
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="admin-empty">
                <FileText size={38} />
                <h5>Bildirim bulunamadı</h5>
                <p>Seçilen filtrelere uygun bildirim bulunmuyor.</p>
              </div>
            ) : (
              <div className="admin-report-list">
                {filteredReports.map((report) => {
                  const status = statusInfo[report.status] || {
                    label: report.status || 'Bilinmiyor',
                    color: 'secondary',
                  }

                  return (
                    <article
                      className="card border-0 shadow-sm rounded-4 mb-3"
                      key={report.id}
                    >
                      <div className="card-body p-4">
                        <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
                          <div className="flex-grow-1">
                            <div className="d-flex flex-wrap gap-2 mb-2">
                              <span className="badge bg-light text-dark">
                                Bildirim #{report.id}
                              </span>

                              <span className={`badge text-bg-${status.color}`}>
                                {status.label}
                              </span>

                              <span className="badge bg-light text-dark">
                                {getCategoryName(report)}
                              </span>
                            </div>

                            <h4 className="fw-bold">
                              {report.title}
                            </h4>

                            <p className="text-muted">
                              {report.description}
                            </p>

                            <div className="d-flex flex-wrap gap-3 text-muted small">
                              <span>
                                <UserRound size={15} />{' '}
                                {report.user_name || `Kullanıcı #${report.user_id}`}
                              </span>

                              <span>
                                <MapPin size={15} /> {report.address}
                              </span>

                              <span>
                                <CalendarDays size={15} />{' '}
                                {formatDate(report.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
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
                                    className="d-block"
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

                        <hr />

                        <div className="row g-3">
                          <div className="col-md-5">
                            <label className="form-label fw-semibold">
                              Bildirim durumu
                            </label>

                            <select
                              className="form-select"
                              value={report.status || 'new'}
                              onChange={(event) =>
                                updateLocalReport(
                                  report.id,
                                  'status',
                                  event.target.value
                                )
                              }
                            >
                              <option value="new">Yeni bildirildi</option>
                              <option value="reviewing">İnceleniyor</option>
                              <option value="in_progress">İşlem başlatıldı</option>
                              <option value="resolved">Çözüldü</option>
                              <option value="rejected">Reddedildi</option>
                            </select>
                          </div>

                          <div className="col-md-7">
                            <label className="form-label fw-semibold">
                              Yönetici notu
                            </label>

                            <textarea
                              className="form-control"
                              rows="2"
                              placeholder="Vatandaşa gösterilecek yönetici notunu yaz..."
                              value={report.admin_note || ''}
                              onChange={(event) =>
                                updateLocalReport(
                                  report.id,
                                  'admin_note',
                                  event.target.value
                                )
                              }
                            />
                          </div>
                        </div>

                        <div className="d-flex justify-content-end mt-3">
                          <button
                            type="button"
                            className="btn btn-forest"
                            disabled={savingId === report.id}
                            onClick={() => saveReport(report)}
                          >
                            <Save size={17} />
                            {savingId === report.id
                              ? 'Kaydediliyor...'
                              : 'Değişiklikleri kaydet'}
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  )
}
