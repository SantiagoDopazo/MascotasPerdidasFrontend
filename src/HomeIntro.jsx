export default function HomeIntro() {
  return <header className="welcome">
    <div className="container">
      <h1>Ayudamos a las mascotas a volver a casa</h1>
      <p>Una comunidad que se une para reencontrar a cada mascota perdida con su familia. Buscá en tu zona o publicá a tu compañero.</p>
      <div className="welcome-actions">
        <a className="btn btn-light" href="#busqueda">Buscar por zona</a>
        <a className="btn btn-ghost" href="publicar.html">Publicar mascota</a>
      </div>
    </div>
  </header>;
}

export function HowItWorks() {
  return <section className="search-guide container" id="como-funciona">
    <h2>Cómo funciona</h2>
    <ol>
      <li><strong>Buscá por zona.</strong> Revisá los avisos en la lista o en el mapa.</li>
      <li><strong>Compará los detalles.</strong> Mirá las fotos, la fecha y las señas particulares.</li>
      <li><strong>Publicá tu aviso.</strong> Si perdiste o encontraste una mascota, agregá sus fotos y el lugar del hecho.</li>
    </ol>
  </section>;
}

