
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trees, User, Mail, Lock, ArrowRight } from 'lucide-react'
import api from '../services/api'

export default function RegisterPage() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    passwordConfirm: '',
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

    if (formData.password !== formData.passwordConfirm) {
      setError('Şifreler birbiriyle eşleşmiyor.')
      return
    }

    if (formData.password.length < 8) {
      setError('Şifren en az 8 karakter olmalı.')
      return
    }

    setLoading(true)

    try {
      await api.post('/api/auth/register', {
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
      })

      navigate('/giris', {
        state: { message: 'Kaydın başarılı! Şimdi giriş yapabilirsin.' },
      })
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Kayıt sırasında bir hata oluştu. Bilgilerini kontrol et.'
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
            <h1>Aramıza katıl</h1>
            <p>Doğayı korumak için ilk adımını at.</p>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="full_name" className="form-label">
                Ad Soyad
              </label>
              <div className="auth-input">
                <User size={18} />
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  className="form-control"
                  placeholder="Adını ve soyadını gir"
                  value={formData.full_name}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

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

            <div className="mb-3">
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
                  placeholder="En az 8 karakter"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="passwordConfirm" className="form-label">
                Şifre Tekrar
              </label>
              <div className="auth-input">
                <Lock size={18} />
                <input
                  id="passwordConfirm"
                  name="passwordConfirm"
                  type="password"
                  className="form-control"
                  placeholder="Şifreni tekrar gir"
                  value={formData.passwordConfirm}
                  onChange={handleChange}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-forest btn-lg w-100 justify-content-center"
              disabled={loading}
            >
              {loading ? 'Hesap oluşturuluyor...' : 'Hesap oluştur'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch text-center mt-4 mb-0">
            Zaten hesabın var mı?{' '}
            <Link to="/giris">Giriş yap</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
