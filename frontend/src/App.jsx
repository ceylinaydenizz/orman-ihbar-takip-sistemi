
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Trees, LogOut, LayoutDashboard } from 'lucide-react'

import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import CitizenDashboard from './pages/CitizenDashboard.jsx'
import CreateReportPage from './pages/CreateReportPage.jsx'
import MyReportsPage from './pages/MyReportsPage.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import SuspiciousReportsPage from './pages/SuspiciousReportsPage.jsx'
import AdminReportsPage from './pages/AdminReportsPage.jsx'
import AdminReportDetailPage from './pages/AdminReportDetailPage.jsx'

function Layout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()

  const token = localStorage.getItem('access_token')
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const isLoggedIn = Boolean(token && user)
  const isAdmin = user?.role === 'admin'

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/giris')
  }

  return (
    <div className="app-shell">
      <div className="prototype-notice">
        Bu uygulama ders kapsamında geliştirilen bir prototiptir;
        resmî ihbar veya acil müdahale kanalı değildir.
      </div>

      <nav className="navbar navbar-expand-lg navbar-dark app-navbar">
        <div className="container">
          <Link
            className="navbar-brand d-flex align-items-center gap-2 fw-bold"
            to="/"
          >
            <span className="brand-mark">
              <Trees size={22} />
            </span>
            Orman İhbar
          </Link>

          <div className="d-flex align-items-center gap-3">
            <a
              className="nav-link text-white-50 d-none d-md-inline"
              href="/#nasil-calisir"
            >
              Nasıl çalışır?
            </a>

            {isLoggedIn ? (
              <>
                <Link
                  className="btn btn-outline-light btn-sm fw-semibold px-3"
                  to={isAdmin ? '/admin' : '/panel'}
                >
                  <LayoutDashboard size={15} className="me-1" />
                  {isAdmin ? 'Yönetim paneli' : 'Panelim'}
                </Link>

                <button
                  type="button"
                  className="btn btn-light btn-sm fw-semibold px-3"
                  onClick={handleLogout}
                >
                  <LogOut size={15} className="me-1" />
                  Çıkış yap
                </button>
              </>
            ) : (
              <>
                <Link
                  className="btn btn-outline-light btn-sm fw-semibold px-3"
                  to="/giris"
                >
                  Giriş yap
                </Link>

                <Link
                  className="btn btn-light btn-sm fw-semibold px-3"
                  to="/kayit"
                >
                  Kayıt ol
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {children}

      <footer className="app-footer">
        <div className="container d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>
            © {new Date().getFullYear()} Orman İhbar · Eğitim amaçlı prototip
          </span>
          <span>Doğayı korumak, fark etmekle başlar.</span>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/kayit" element={<RegisterPage />} />
        <Route path="/giris" element={<LoginPage />} />
        <Route path="/panel" element={<CitizenDashboard />} />
        <Route path="/bildirim-olustur" element={<CreateReportPage />} />
        <Route path="/bildirimlerim" element={<MyReportsPage />} />

        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/bildirimler" element={<AdminReportsPage />} />
        <Route
          path="/admin/bildirimler/:reportId"
          element={<AdminReportDetailPage />}
        />
        <Route
          path="/admin/supheli-bildirimler"
          element={<SuspiciousReportsPage />}
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}
