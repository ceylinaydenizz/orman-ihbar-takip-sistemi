
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Trees, Mail, Lock, ArrowRight } from 'lucide-react'
import api from '../services/api'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post(
        '/api/auth/login',
        new URLSearchParams({
          username: formData.email,
          password: formData.password,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      )

      const { access_token, user } = response.data

      localStorage.setItem('access_token', access_token)
      localStorage.setItem('user', JSON.stringify(user))

      navigate(user.role === 'admin' ? '/admin' : '/panel')
    } catch (err) {
      setError(
        err.response?.data?.detail || 'E-posta veya şifre hatalı.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-section">
      <div className="container py-5">
        <div className="auth-card mx-auto">
          <div className="auth-brand">
            <span className="auth-brand-icon">
              <Trees size={27} />
            </span>
            <span>Orman İhbar</span>
          </div>

          <div className="text-center mb-4">
            <h1>Tekrar hoş geldin!</h1>
            <p>Hesabına giriş yaparak devam et.</p>
          </div>

          {location.state?.message && (
            <div className="alert alert-success" role="alert">
              {location.state.message}
            </div>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                E-posta
              </label>
              <div className="auth-input">
                <Mail size={18} />
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="form-control"
                  placeholder="ornek@mail.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="password" className="form-label">
                Şifre
              </label>
              <div className="auth-input">
                <Lock size={18} />
                <input
                  id="password"
                  name="password"
                  type="password"
                  className="form-control"
                  placeholder="Şifreni gir"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-forest btn-lg w-100 justify-content-center"
              disabled={loading}
            >
              {loading ? 'Giriş yapılıyor...' : 'Giriş yap'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch text-center mt-4 mb-0">
            Henüz hesabın yok mu?{' '}
            <Link to="/kayit">Hesap oluştur</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
