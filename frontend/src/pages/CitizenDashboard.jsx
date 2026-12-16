
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  PlusCircle,
  ClipboardList,
  MapPin,
  LogOut,
  Leaf,
  ArrowRight,
  ShieldAlert,
  CalendarClock,
  CheckCircle2,
} from 'lucide-react'
import api from '../services/api'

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

export default function CitizenDashboard() {
  const navigate = useNavigate()

  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const token = localStorage.getItem('access_token')

  const [restriction, setRestriction] = useState(null)
  const [loadingRestriction, setLoadingRestriction] = useState(true)
  const [restrictionError, setRestrictionError] = useState('')

  useEffect(() => {
    async function fetchRestriction() {
      if (!token) {
        navigate('/giris')
        return
      }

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
        setRestrictionError('')
      } catch (error) {
        setRestrictionError(
          'Kısıtlama bilgisi şu anda yüklenemedi. Daha sonra tekrar deneyebilirsin.'
        )
      } finally {
        setLoadingRestriction(false)
      }
    }

    fetchRestriction()
  }, [token, navigate])

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/giris')
  }

  const isRestricted = restriction?.active === true

  const canCreateReport =
    !loadingRestriction &&
    !restrictionError &&
    restriction?.active === false

  return (
    <main
      className="dashboard-section"
      style={{
        backgroundImage: `
          linear-gradient(
            rgba(255, 255, 255, 0.82),
            rgba(255, 255, 255, 0.82)
          ),
          url('/images/forest-bg.jpg')
        `,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        minHeight: 'calc(100vh - 80px)',
      }}
    >
      <div className="container py-5">

        {/* KARŞILAMA ALANI */}
        <div className="dashboard-welcome">
          <div>
            <span className="dashboard-eyebrow">
              <Leaf size={15} /> VATANDAŞ PANELİ
            </span>

            <h1>Merhaba, {user?.full_name || 'Doğa dostu'}!</h1>

            <p>
              Doğayı korumak için yaptığın katkıları buradan takip edebilirsin.
            </p>
          </div>

          <button
            className="btn btn-outline-forest"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={17} /> Çıkış yap
          </button>
        </div>

        {/* KISITLAMA DURUMU */}
        {loadingRestriction && (
          <div className="alert alert-light mt-4">
            Hesap durumu kontrol ediliyor...
          </div>
        )}

        {!loadingRestriction && restrictionError && (
          <div className="alert alert-warning mt-4">
            <ShieldAlert size={18} className="me-2" />
            {restrictionError}
            <p className="mb-0 mt-2">
              Hesap durumun doğrulanana kadar yeni bildirim oluşturamazsın.
            </p>
          </div>
        )}

        {!loadingRestriction && !restrictionError && isRestricted && (
          <section className="citizen-restriction-alert mt-4">
            <div className="citizen-restriction-icon">
              <ShieldAlert size={28} />
            </div>

            <div className="citizen-restriction-content">
              <span className="citizen-restriction-label">
                GEÇİCİ HESAP KISITLAMASI
              </span>

              <h2>
                Yeni bildirim oluşturma yetkin geçici olarak kısıtlandı.
              </h2>

              <p>
                Hesabınla ilgili inceleme sonucunda geçici bir kısıtlama
                uygulanmıştır. Mevcut bildirimlerini görüntülemeye devam
                edebilirsin.
              </p>

              <div className="citizen-restriction-detail">
                <strong>Kısıtlama gerekçesi</strong>
                <span>{restriction.reason || 'Gerekçe belirtilmemiş.'}</span>
              </div>

              <div className="citizen-restriction-date">
                <CalendarClock size={18} />
                <span>
                  Kısıtlama bitiş tarihi:{' '}
                  <strong>{formatDate(restriction.ends_at)}</strong>
                </span>
              </div>
            </div>
          </section>
        )}

        {!loadingRestriction &&
          !restrictionError &&
          restriction?.active === false && (
            <div className="citizen-account-ok mt-4">
              <CheckCircle2 size={19} />
              Hesabında aktif bir kısıtlama bulunmuyor.
            </div>
          )}

        {/* VATANDAŞ İŞLEM KARTLARI */}
        <div className="row g-4 mt-3">

          {/* YENİ BİLDİRİM */}
          <div className="col-md-6">
            <div className="dashboard-card h-100">
              <div className="dashboard-card-icon">
                <PlusCircle size={27} />
              </div>

              <h2>Yeni bildirim oluştur</h2>

              <p>
                Karşılaştığın atık dökümünü fotoğraf, açıklama ve konum
                bilgisiyle bildir.
              </p>

              {canCreateReport ? (
                <Link
                  to="/bildirim-olustur"
                  className="btn btn-forest"
                >
                  Bildirim oluştur <ArrowRight size={17} />
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled
                >
                  <ShieldAlert size={17} />
                  {isRestricted
                    ? 'Geçici olarak kullanılamıyor'
                    : 'Hesap durumu kontrol ediliyor'}
                </button>
              )}
            </div>
          </div>

          {/* ESKİ BİLDİRİMLER */}
          <div className="col-md-6">
            <div className="dashboard-card h-100">
              <div className="dashboard-card-icon">
                <ClipboardList size={27} />
              </div>

              <h2>Bildirimlerim</h2>

              <p>
                Daha önce oluşturduğun bildirimleri ve güncel durumlarını
                görüntüle.
              </p>

              <Link
                to="/bildirimlerim"
                className="btn btn-outline-forest"
              >
                Bildirimlerimi gör <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>

        {/* BİLGİ ALANI */}
        <section className="dashboard-info mt-4">
          <div className="dashboard-info-icon">
            <MapPin size={23} />
          </div>

          <div>
            <h3>Her bildirim önemli.</h3>

            <p>
              Doğru konum ve fotoğraf bilgileri, çevre kirliliğinin
              değerlendirilmesine yardımcı olur.
            </p>
          </div>
        </section>

      </div>
    </main>
  )
}
