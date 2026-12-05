export default function HomeIntro() {
  return <header className="search-intro">
    <div>
      <h1 id="search-title">Buscá mascotas en tu zona</h1>
      <p>Explorá los avisos de perros y gatos perdidos o encontrados.</p>
    </div>
    <a className="btn btn-outline" href="publicar.html">Publicar un aviso</a>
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

