import { Link } from 'react-router-dom'
import { ArrowRight, Camera, MapPin, ClipboardList, Leaf, ShieldCheck, Trees } from 'lucide-react'

const steps = [
  { icon: Camera, title: 'Gözlemini paylaş', text: 'Atık dökümünü fotoğraf ve kısa açıklamayla kaydet.' },
  { icon: MapPin, title: 'Konumu belirt', text: 'Olayın gerçekleştiği yeri harita veya adres bilgisiyle işaretle.' },
  { icon: ClipboardList, title: 'Süreci takip et', text: 'Oluşturduğun bildirimin durumunu kendi panelinden görüntüle.' },
]

export default function HomePage() {
  return (
    <main>
      <section className="hero-section">
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="eyebrow"><Leaf size={15} /> DAHA TEMİZ BİR DOĞA İÇİN</div>
            <h1>Doğayı korumak<br /><span>bir bildirimle</span> başlar.</h1>
            <p className="hero-lead">
              Ormanlık alanlarda ve mesire yerlerinde karşılaştığın kaçak atık dökümlerini kayıt altına al,
              bildirimini oluştur ve sürecini takip et.
            </p>
            <div className="d-flex flex-wrap gap-3 mt-4">
              <Link to="/kayit" className="btn btn-forest btn-lg">Bildirim oluştur <ArrowRight size={18} /></Link>
              <a href="#nasil-calisir" className="btn btn-outline-forest btn-lg">Nasıl çalışır?</a>
            </div>
            <div className="hero-note"><ShieldCheck size={16} /> Bildirimlerin takip edilebilir, güvenli bir kayıt sürecinde tutulur.</div>
          </div>
          <div className="hero-art" aria-label="Orman illüstrasyonu">
            <div className="sun-orb" />
            <div className="hill hill-back" />
            <div className="hill hill-front" />
            <div className="tree tree-one"><Trees size={150} strokeWidth={1.1} /></div>
            <div className="tree tree-two"><Trees size={205} strokeWidth={1.05} /></div>
            <div className="floating-card"><span className="floating-icon"><MapPin size={18}/></span><span><b>Konum odaklı</b><small>Bildirim takibi</small></span></div>
          </div>
        </div>
      </section>

      <section className="container intro-strip">
        <div><span className="strip-icon"><Trees size={22}/></span><span><b>Ormanlarımız ortak yaşam alanımız.</b><small>Çevre kirliliğini görünür kılmak için birlikte hareket edelim.</small></span></div>
        <span className="strip-tag">EĞİTİM PROJESİ</span>
      </section>

      <section className="steps-section" id="nasil-calisir">
        <div className="container">
          <div className="section-heading text-center">
            <div className="eyebrow justify-content-center">ÜÇ ADIMDA</div>
            <h2>Bildirim süreci nasıl işler?</h2>
            <p>Karşılaştığın çevre kirliliğini birkaç adımda kayıt altına alabilirsin.</p>
          </div>
          <div className="row g-4 mt-2">
            {steps.map((step, index) => {
              const Icon = step.icon
              return <div className="col-md-4" key={step.title}>
                <article className="step-card h-100">
                  <div className="step-top"><span className="step-icon"><Icon size={23}/></span><span className="step-number">0{index + 1}</span></div>
                  <h3>{step.title}</h3><p>{step.text}</p>
                </article>
              </div>
            })}
          </div>
        </div>
      </section>
      <section className="bottom-cta">
        <div className="container d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div><h2>Doğanın sesi ol.</h2><p className="mb-0">Bir gözlem, daha temiz alanlar için ilk adım olabilir.</p></div>
          <Link to="/kayit" className="btn btn-light btn-lg">Hemen başla <ArrowRight size={18}/></Link>
        </div>
      </section>
    </main>
  )
}
