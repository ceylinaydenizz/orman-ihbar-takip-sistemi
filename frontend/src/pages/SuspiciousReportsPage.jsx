
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Trees,
  LayoutDashboard,
  FileText,
  ShieldAlert,
  LogOut,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  Unlock,
  AlertCircle,
  CalendarDays,
  UserRound,
} from 'lucide-react'

import api from '../services/api'

function formatDate(date) {
  if (!date) return 'Tarih yok'

  return new Date(date).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function SuspiciousReportsPage() {
  const navigate = useNavigate()

  const [items, setItems] = useState([])
  const [restrictions, setRestrictions] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [processingId, setProcessingId] = useState(null)

  const [durationDays, setDurationDays] = useState({})
  const [restrictionReasons, setRestrictionReasons] = useState({})
  const [reviewNotes, setReviewNotes] = useState({})

  const token = localStorage.getItem('access_token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const headers = {
    Authorization: `Bearer ${token}`,
  }

  async function fetchData() {
    setLoading(true)
    setError('')

    try {
      const [suspiciousResponse, restrictionsResponse] =
        await Promise.all([
          api.get('/api/admin/suspicious-reports?status=all', {
            headers,
          }),
          api.get('/api/admin/restrictions', {
            headers,
          }),
        ])

      setItems(
        Array.isArray(suspiciousResponse.data)
          ? suspiciousResponse.data
          : []
      )

      setRestrictions(
        Array.isArray(restrictionsResponse.data)
          ? restrictionsResponse.data
          : []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Veriler yüklenemedi. Admin yetkini ve backend bağlantısını kontrol et.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!token || user.role !== 'admin') {
      navigate('/giris')
      return
    }

    fetchData()
  }, [])

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/giris')
  }

  // Şüpheli ihbar inceleme sonucunu kaydet
  async function reviewItem(itemId, status) {
    const note = (reviewNotes[itemId] || '').trim()

    if (note.length > 2000) {
      setError('İnceleme notu en fazla 2000 karakter olabilir.')
      return
    }

    if (status === 'dismissed' && !note) {
      setError(
        'Şüpheli olmadığına karar verirken inceleme gerekçesini yazmalısın.'
      )
      return
    }

    const confirmed = window.confirm(
      status === 'confirmed'
        ? 'Bu bildirimi inceleme sonucunda doğrulanmış olarak işaretlemek istiyor musun?'
        : 'Bu incelemeyi reddederek kapatmak istiyor musun?'
    )

    if (!confirmed) return

    setProcessingId(itemId)
    setError('')
    setMessage('')

    try {
      await api.patch(
        `/api/admin/suspicious-reports/${itemId}/review`,
        {
          status,
          admin_note: note || null,
        },
        { headers }
      )

      setMessage('İnceleme sonucu başarıyla kaydedildi.')

      setReviewNotes((previous) => ({
        ...previous,
        [itemId]: '',
      }))

      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'İnceleme sonucu kaydedilemedi.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  // Kullanıcıya ayrı bir işlem olarak geçici kısıtlama uygula
  async function createRestriction(item) {
    const duration = Number(durationDays[item.id] || 2)
    const reason = restrictionReasons[item.id]?.trim()

    if (!Number.isInteger(duration) || duration < 1 || duration > 30) {
      setError('Kısıtlama süresi 1 ile 30 gün arasında olmalıdır.')
      return
    }

    if (!reason || reason.length < 5) {
      setError(
        'Kısıtlama gerekçesini en az 5 karakter olacak şekilde yaz.'
      )
      return
    }

    if (reason.length > 1000) {
      setError('Kısıtlama gerekçesi en fazla 1000 karakter olabilir.')
      return
    }

    const confirmed = window.confirm(
      `${item.user_id} numaralı kullanıcıya ${duration} gün kısıtlama uygulamak istiyor musun?`
    )

    if (!confirmed) return

    setProcessingId(item.id)
    setError('')
    setMessage('')

    try {
      await api.post(
        `/api/admin/users/${item.user_id}/restrictions`,
        {
          reason,
          duration_days: duration,
        },
        { headers }
      )

      setMessage('Geçici kısıtlama başarıyla uygulandı.')

      setRestrictionReasons((previous) => ({
        ...previous,
        [item.id]: '',
      }))

      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Kısıtlama uygulanamadı.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  // Aktif kullanıcı kısıtlamasını kaldır
  async function liftRestriction(restrictionId) {
    const confirmed = window.confirm(
      'Bu kullanıcının geçici kısıtlamasını kaldırmak istiyor musun?'
    )

    if (!confirmed) return

    setProcessingId(restrictionId)
    setError('')
    setMessage('')

    try {
      await api.patch(
        `/api/admin/restrictions/${restrictionId}/lift`,
        {},
        { headers }
      )

      setMessage('Kullanıcı kısıtlaması kaldırıldı.')
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Kısıtlama kaldırılamadı.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  const pendingItems = items.filter(
    (item) => item.status === 'pending'
  )

  const confirmedItems = items.filter(
    (item) => item.status === 'confirmed'
  )

  const dismissedItems = items.filter(
    (item) => item.status === 'dismissed'
  )

  const activeRestrictions = restrictions.filter(
    (item) => item.is_active
  )

  const inactiveRestrictions = restrictions.filter(
    (item) => !item.is_active
  )

  // Kullanıcı ID'lerini aynı veri tipine dönüştürerek karşılaştır
  function hasActiveRestriction(userId) {
    return activeRestrictions.some(
      (restriction) =>
        String(restriction.user_id) === String(userId)
    )
  }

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

        <Link to="/admin/bildirimler" className="admin-menu-item">
          <FileText size={19} />
          Tüm bildirimler
        </Link>

        <Link
          to="/admin/supheli-bildirimler"
          className="admin-menu-item active"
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
            <span className="admin-topbar-label">
              YÖNETİM PANELİ
            </span>
            <h1>Şüpheli Bildirimler</h1>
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
              <h2>İnceleme merkezi</h2>
              <p>
                Şüpheli olarak işaretlenen bildirimleri değerlendir
                ve gerekli işlemleri uygula.
              </p>
            </div>

            <button
              className="admin-refresh"
              type="button"
              onClick={fetchData}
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

          {/* İSTATİSTİKLER */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <div
                className="admin-stat-icon"
                style={{ color: '#d97706', background: '#fffbeb' }}
              >
                <Clock size={23} />
              </div>
              <div>
                <p>Bekleyen inceleme</p>
                <h3>{loading ? '...' : pendingItems.length}</h3>
              </div>
            </div>

            <div className="admin-stat-card">
              <div
                className="admin-stat-icon"
                style={{ color: '#15803d', background: '#f0fdf4' }}
              >
                <CheckCircle2 size={23} />
              </div>
              <div>
                <p>Doğrulanan inceleme</p>
                <h3>{loading ? '...' : confirmedItems.length}</h3>
              </div>
            </div>

            <div className="admin-stat-card">
              <div
                className="admin-stat-icon"
                style={{ color: '#64748b', background: '#f1f5f9' }}
              >
                <XCircle size={23} />
              </div>
              <div>
                <p>Reddedilen inceleme</p>
                <h3>{loading ? '...' : dismissedItems.length}</h3>
              </div>
            </div>

            <div className="admin-stat-card">
              <div
                className="admin-stat-icon"
                style={{ color: '#dc2626', background: '#fef2f2' }}
              >
                <Ban size={23} />
              </div>
              <div>
                <p>Aktif kısıtlama</p>
                <h3>{loading ? '...' : activeRestrictions.length}</h3>
              </div>
            </div>
          </div>

          {/* ŞÜPHELİ İHBAR KAYITLARI */}
          <section className="admin-table-card suspicious-section">
            <div className="admin-table-heading">
              <div>
                <h3>İnceleme kayıtları</h3>
                <p>
                  Bekleyen ve sonuçlandırılmış şüpheli bildirimler
                </p>
              </div>
            </div>

            {loading ? (
              <div className="admin-empty">
                <div className="spinner-border text-success" />
                <p>Kayıtlar yükleniyor...</p>
              </div>
            ) : items.length === 0 ? (
              <div className="admin-empty">
                <ShieldAlert size={38} />
                <h5>Henüz inceleme kaydı yok</h5>
                <p>
                  Şüpheli olarak işaretlenen bildirimler burada görünecek.
                </p>
              </div>
            ) : (
              <div className="suspicious-list">
                {items.map((item) => (
                  <article className="suspicious-card" key={item.id}>
                    <div className="suspicious-card-top">
                      <div>
                        <span className="suspicious-reference">
                          İnceleme #{item.id} · Bildirim #{item.report_id}
                        </span>
                        <h4>{item.reason}</h4>
                      </div>

                      <span
                        className={`badge ${
                          item.status === 'pending'
                            ? 'text-bg-warning'
                            : item.status === 'confirmed'
                              ? 'text-bg-success'
                              : 'text-bg-secondary'
                        }`}
                      >
                        {item.status === 'pending'
                          ? 'İnceleme bekliyor'
                          : item.status === 'confirmed'
                            ? 'Doğrulandı'
                            : 'İnceleme reddedildi'}
                      </span>
                    </div>

                    <div className="suspicious-meta">
                      <span>
                        <UserRound size={15} />
                        Kullanıcı #{item.user_id}
                      </span>

                      <span>
                        <CalendarDays size={15} />
                        {formatDate(item.created_at)}
                      </span>
                    </div>

                    {item.admin_note && (
                      <div className="suspicious-admin-note">
                        <strong>İnceleme notu:</strong> {item.admin_note}
                      </div>
                    )}

                    {/* BEKLEYEN İNCELEME */}
                    {item.status === 'pending' && (
                      <div className="suspicious-actions">
                        <label className="form-label fw-semibold">
                          İnceleme sonucu ve yönetici notu
                        </label>

                        <textarea
                          className="form-control mb-3"
                          rows="3"
                          maxLength={2000}
                          placeholder="İnceleme sonucunu ve kararının gerekçesini yaz..."
                          value={reviewNotes[item.id] || ''}
                          onChange={(event) =>
                            setReviewNotes((previous) => ({
                              ...previous,
                              [item.id]: event.target.value,
                            }))
                          }
                        />

                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-success"
                            type="button"
                            disabled={processingId === item.id}
                            onClick={() =>
                              reviewItem(item.id, 'confirmed')
                            }
                          >
                            <CheckCircle2 size={16} />
                            Doğrulandı olarak işaretle
                          </button>

                          <button
                            className="btn btn-outline-secondary"
                            type="button"
                            disabled={processingId === item.id}
                            onClick={() =>
                              reviewItem(item.id, 'dismissed')
                            }
                          >
                            <XCircle size={16} />
                            İncelemeyi reddet
                          </button>
                        </div>
                      </div>
                    )}

                    {/* DOĞRULANAN İHBAR İÇİN AYRI KISITLAMA */}
                    {item.status === 'confirmed' && (
                      <div className="restriction-form">
                        <h5>
                          <Ban size={17} />
                          Geçici kullanıcı kısıtlaması
                        </h5>

                        {hasActiveRestriction(item.user_id) ? (
                          <div className="alert alert-info mb-0">
                            Bu kullanıcının zaten aktif bir kısıtlaması bulunuyor.
                            Tekrar kısıtlama uygulanamaz.
                          </div>
                        ) : (
                          <>
                            <p>
                              Kısıtlama yalnızca gerekli görülürse uygulanmalıdır.
                              Bu işlem şüpheli ihbarın doğrulanmasından ayrıdır.
                            </p>

                            <label className="form-label">
                              Kısıtlama gerekçesi
                            </label>

                            <textarea
                              className="form-control"
                              rows="2"
                              maxLength={1000}
                              placeholder="Kısıtlama kararının gerekçesini yaz..."
                              value={restrictionReasons[item.id] || ''}
                              onChange={(event) =>
                                setRestrictionReasons((previous) => ({
                                  ...previous,
                                  [item.id]: event.target.value,
                                }))
                              }
                            />

                            <label className="form-label mt-3">
                              Süre
                            </label>

                            <select
                              className="form-select restriction-duration"
                              value={durationDays[item.id] || 2}
                              onChange={(event) =>
                                setDurationDays((previous) => ({
                                  ...previous,
                                  [item.id]: Number(event.target.value),
                                }))
                              }
                            >
                              <option value={1}>1 gün</option>
                              <option value={2}>2 gün</option>
                              <option value={3}>3 gün</option>
                              <option value={7}>7 gün</option>
                              <option value={14}>14 gün</option>
                              <option value={30}>30 gün</option>
                            </select>

                            <button
                              className="btn btn-danger mt-3"
                              type="button"
                              disabled={processingId === item.id}
                              onClick={() => createRestriction(item)}
                            >
                              <Ban size={16} />
                              Geçici kısıtlama uygula
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* AKTİF KISITLAMALAR */}
          <section className="admin-table-card suspicious-section">
            <div className="admin-table-heading">
              <div>
                <h3>Kullanıcı kısıtlamaları</h3>
                <p>Aktif kısıtlama kayıtları</p>
              </div>
            </div>

            {activeRestrictions.length === 0 ? (
              <div className="admin-empty">
                <CheckCircle2 size={34} />
                <h5>Aktif kısıtlama bulunmuyor</h5>
                <p>
                  Yeni kısıtlama uygulandığında burada görünecek.
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table admin-table align-middle">
                  <thead>
                    <tr>
                      <th>Kullanıcı</th>
                      <th>Gerekçe</th>
                      <th>Bitiş tarihi</th>
                      <th>İşlem</th>
                    </tr>
                  </thead>

                  <tbody>
                    {activeRestrictions.map((restriction) => (
                      <tr key={restriction.id}>
                        <td>
                          <strong>{restriction.user_name}</strong>
                          <small className="d-block text-muted">
                            Kullanıcı #{restriction.user_id}
                          </small>
                        </td>

                        <td>{restriction.reason}</td>

                        <td>{formatDate(restriction.ends_at)}</td>

                        <td>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            type="button"
                            disabled={processingId === restriction.id}
                            onClick={() =>
                              liftRestriction(restriction.id)
                            }
                          >
                            <Unlock size={15} />
                            Kısıtlamayı kaldır
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* KISITLAMA GEÇMİŞİ */}
          <section className="admin-table-card suspicious-section">
            <div className="admin-table-heading">
              <div>
                <h3>Kısıtlama geçmişi</h3>
                <p>
                  Süresi dolmuş veya admin tarafından kaldırılmış kısıtlamalar
                </p>
              </div>
            </div>

            {inactiveRestrictions.length === 0 ? (
              <div className="admin-empty">
                <CheckCircle2 size={34} />
                <h5>Henüz geçmiş kısıtlama bulunmuyor</h5>
                <p>
                  Geçmiş kısıtlamalar burada görüntülenecek.
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table admin-table align-middle">
                  <thead>
                    <tr>
                      <th>Kullanıcı</th>
                      <th>Gerekçe</th>
                      <th>Bitiş tarihi</th>
                      <th>Durum</th>
                    </tr>
                  </thead>

                  <tbody>
                    {inactiveRestrictions.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.user_name}</strong>
                          <small className="d-block text-muted">
                            Kullanıcı #{item.user_id}
                          </small>
                        </td>

                        <td>{item.reason}</td>

                        <td>{formatDate(item.ends_at)}</td>

                        <td>
                          <span className="badge text-bg-secondary">
                            {item.lifted_at
                              ? 'Admin tarafından kaldırıldı'
                              : 'Süresi doldu'}
                          </span>
                        </td>
                      </tr>
                    ))}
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
