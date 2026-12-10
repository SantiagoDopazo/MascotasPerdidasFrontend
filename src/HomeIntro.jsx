export default function HomeIntro() {
  return <>
    {/* ============ HERO ============ */}
    <section className="hero" id="inicio">
      <div className="container hero-content">
        <div>
          <span className="hero-tag">🐾 Mascotas perdidas y encontradas</span>
          <h1>Ayudamos a las mascotas a volver a casa</h1>
          <p>Una comunidad que se une para reencontrar a cada mascota perdida con su familia. Buscá en tu zona o publicá a tu compañero.</p>
          <div className="hero-buttons">
            <a href="publicaciones.html" className="btn btn-light btn-lg">Ver publicaciones</a>
            <a href="publicar.html" className="btn btn-ghost btn-lg">Publicar mascota</a>
          </div>
        </div>

        <div className="hero-card">
          <h2>¿Por qué usar Mascotas Perdidas?</h2>
          <ul className="check-list">
            <li>Publicá en pocos minutos</li>
            <li>Buscá por zona, tipo de animal y situación</li>
            <li>Consultá los avisos en el mapa</li>
            <li>Gratis y colaborativo</li>
          </ul>
        </div>
      </div>
    </section>

    {/* ============ CÓMO FUNCIONA ============ */}
    <section className="section" id="como-funciona">
      <div className="container">
        <h2 className="section-title">¿Cómo funciona?</h2>
        <p className="section-subtitle">Tres pasos simples para reunir a una mascota con su familia.</p>

        <div className="steps">
          <div className="step">
            <div className="step-icon">📝</div>
            <h3>1. Publicá</h3>
            <p>Registrate y subí fotos de la mascota que perdiste o encontraste.</p>
          </div>
          <div className="step">
            <div className="step-icon">🔍</div>
            <h3>2. Buscá</h3>
            <p>Filtrá por zona, tipo de animal y situación para encontrar avisos relevantes.</p>
          </div>
          <div className="step">
            <div className="step-icon">🏠</div>
            <h3>3. Reencontrate</h3>
            <p>Compartí el aviso para ayudar a que vuelva a casa.</p>
          </div>
        </div>
      </div>
    </section>
  </>;
}

