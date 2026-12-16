
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Trees,
  LayoutDashboard,
  FileText,
  Clock3,
  CheckCircle2,
  Activity,
  LogOut,
  RefreshCw,
  MapPin,
  CalendarDays,
  AlertCircle,
  ShieldAlert,
  Map,
} from 'lucide-react'

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from 'react-leaflet'

import api from '../services/api'

const statusInfo = {
  new: { label: 'Yeni bildirildi', color: 'primary' },
  reviewing: { label: 'İnceleniyor', color: 'warning' },
  in_progress: { label: 'İşlem başlatıldı', color: 'info' },
  resolved: { label: 'Çözüldü', color: 'success' },
  rejected: { label: 'Reddedildi', color: 'danger' },
}

function formatDate(date) {
  if (!date) return 'Tarih bilgisi yok'

  return new Date(date).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function isValidLocation(report) {
  if (
    report.latitude === null ||
    report.latitude === undefined ||
    report.latitude === '' ||
    report.longitude === null ||
    report.longitude === undefined ||
    report.longitude === ''
  ) {
    return false
  }

  const lat = Number(report.latitude)
  const lng = Number(report.longitude)

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

function ReportsMap({ reports }) {
  const locatedReports = reports.filter(isValidLocation)

  return (
    <section className="admin-table-card mb-4">
      <div className="admin-table-heading">
        <div>
          <h3 className="d-flex align-items-center gap-2">
            <Map size={21} />
            Tüm Bildirimlerin Haritası
          </h3>
          <p>
            Konumu kayıtlı {locatedReports.length} bildirim haritada gösteriliyor.
          </p>
        </div>
      </div>

      {locatedReports.length === 0 ? (
        <div className="admin-empty">
          <MapPin size={38} />
          <h5>Haritada gösterilecek konum bulunamadı</h5>
          <p>Konum bilgisi bulunan bildirimler burada görünecek.</p>
        </div>
      ) : (
        <>
          <div
            style={{
              height: '430px',
              width: '100%',
              overflow: 'hidden',
              borderRadius: '12px',
            }}
          >
            <MapContainer
              center={[39, 35]}
              zoom={6}
              scrollWheelZoom={true}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {locatedReports.map((report) => {
                const status = statusInfo[report.status] || {
                  label: report.status || 'Bilinmiyor',
                }

                return (
                  <CircleMarker
                    key={report.id}
                    center={[
                      Number(report.latitude),
                      Number(report.longitude),
                    ]}
                    radius={9}
                    pathOptions={{
                      color: '#174d35',
                      fillColor:
                        report.status === 'resolved'
                          ? '#198754'
                          : report.status === 'rejected'
                            ? '#dc3545'
                            : '#e09b24',
                      fillOpacity: 0.9,
                    }}
                  >
                    <Popup>
                      <div style={{ minWidth: '180px' }}>
                        <strong>{report.title}</strong>

                        <p className="mb-1 mt-2">
                          <strong>Bildirim:</strong> #{report.id}
                        </p>

                        <p className="mb-1">
                          <strong>Adres:</strong> {report.address}
                        </p>

                        <p className="mb-2">
                          <strong>Durum:</strong> {status.label}
                        </p>

                        <Link
                          to={`/admin/bildirimler/${report.id}`}
                          className="btn btn-sm btn-success"
                        >
                          Bildirimi incele
                        </Link>
                      </div>
                    </Popup>
                  </CircleMarker>
                )
              })}
            </MapContainer>
          </div>

          <div className="d-flex flex-wrap gap-3 mt-3 small text-muted">
            <span>
              <span style={{ color: '#e09b24' }}>●</span> Aktif bildirim
            </span>
            <span>
              <span style={{ color: '#198754' }}>●</span> Çözüldü
            </span>
            <span>
              <span style={{ color: '#dc3545' }}>●</span> Reddedildi
            </span>
          </div>
        </>
      )}
    </section>
  )
}

export default function AdminDashboard() {
  const navigate = useNavigate()

  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchReports() {
    setLoading(true)
    setError('')

    const token = localStorage.getItem('access_token')
    const user = JSON.parse(localStorage.getItem('user') || '{}')

    if (!token || user.role !== 'admin') {
      navigate('/giris')
      setLoading(false)
      return
    }

    try {
      const response = await api.get('/api/admin/reports', {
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
        'Bildirimler yüklenemedi. Yetkini ve backend bağlantısını kontrol et.'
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

  const totalReports = reports.length
  const newReports = reports.filter((r) => r.status === 'new').length

  const activeReports = reports.filter(
    (r) => r.status === 'reviewing' || r.status === 'in_progress'
  ).length

  const resolvedReports = reports.filter(
    (r) => r.status === 'resolved'
  ).length

  const stats = [
    {
      title: 'Toplam bildirim',
      value: totalReports,
      icon: FileText,
      color: '#2563eb',
      background: '#eff6ff',
    },
    {
      title: 'Yeni bildirim',
      value: newReports,
      icon: Clock3,
      color: '#d97706',
      background: '#fffbeb',
    },
    {
      title: 'İşlemde',
      value: activeReports,
      icon: Activity,
      color: '#0891b2',
      background: '#ecfeff',
    },
    {
      title: 'Çözüldü',
      value: resolvedReports,
      icon: CheckCircle2,
      color: '#15803d',
      background: '#f0fdf4',
    },
  ]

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

        <Link to="/admin" className="admin-menu-item active">
          <LayoutDashboard size={19} />
          Genel bakış
        </Link>

        <Link to="/admin/bildirimler" className="admin-menu-item">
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
            <h1>Genel Bakış</h1>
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
              <h2>Hoş geldin, Yönetici!</h2>
              <p>
                Orman İhbar sistemindeki bildirimleri buradan yönetebilirsin.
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
              {typeof error === 'string' ? error : JSON.stringify(error)}
            </div>
          )}

          <div className="admin-stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <div className="admin-stat-card" key={stat.title}>
                  <div
                    className="admin-stat-icon"
                    style={{
                      color: stat.color,
                      background: stat.background,
                    }}
                  >
                    <Icon size={23} />
                  </div>

                  <div>
                    <p>{stat.title}</p>
                    <h3>{loading ? '...' : stat.value}</h3>
                  </div>
                </div>
              )
            })}
          </div>

          {!loading && <ReportsMap reports={reports} />}

          <section className="admin-table-card">
            <div className="admin-table-heading">
              <div>
                <h3>Son bildirimler</h3>
                <p>Sisteme gelen çevre kirliliği bildirimleri</p>
              </div>

              <Link
                to="/admin/bildirimler"
                className="admin-view-all"
              >
                Tümünü görüntüle
              </Link>
            </div>

            {loading ? (
              <div className="admin-empty">
                <div className="spinner-border text-success" />
                <p>Bildirimler yükleniyor...</p>
              </div>
            ) : reports.length === 0 && !error ? (
              <div className="admin-empty">
                <FileText size={38} />
                <h5>Henüz bildirim bulunmuyor</h5>
                <p>Vatandaşlardan gelen bildirimler burada görünecek.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table admin-table align-middle">
                  <thead>
                    <tr>
                      <th>Bildirim</th>
                      <th>Konum</th>
                      <th>Tarih</th>
                      <th>Durum</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reports.slice(0, 5).map((report) => {
                      const status = statusInfo[report.status] || {
                        label: report.status || 'Bilinmiyor',
                        color: 'secondary',
                      }

                      return (
                        <tr
                          key={report.id}
                          onClick={() =>
                            navigate(`/admin/bildirimler/${report.id}`)
                          }
                          style={{ cursor: 'pointer' }}
                          title="Bildirimin detaylarını görüntüle"
                        >
                          <td>
                            <strong>{report.title}</strong>
                            <small className="d-block text-muted">
                              #{report.id}
                            </small>
                          </td>

                          <td>
                            <span className="d-flex align-items-center gap-1">
                              <MapPin size={15} />
                              {report.address}
                            </span>
                          </td>

                          <td>
                            <span className="d-flex align-items-center gap-1">
                              <CalendarDays size={15} />
                              {formatDate(report.created_at)}
                            </span>
                          </td>

                          <td>
                            <span className={`badge text-bg-${status.color}`}>
                              {status.label}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  )
}
