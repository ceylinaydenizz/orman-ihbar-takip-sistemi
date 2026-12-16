import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return <main className="container py-5 text-center">
    <h1>Sayfa bulunamadı</h1>
    <p>Aradığın sayfa mevcut değil.</p>
    <Link to="/" className="btn btn-forest">Ana sayfaya dön</Link>
  </main>
}
