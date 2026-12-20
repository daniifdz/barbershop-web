import { Link } from 'react-router'
import { SHOP_NAME } from '../config'
import { shop } from '../content/shop'

export default function Privacy() {
  const email = shop.email.trim()
  const mail = email && <a href={`mailto:${email}`}>{email}</a>

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap narrow prose">
        <h1 className="page__title">Aviso de privacidad</h1>

        <section>
          <h2>Responsable</h2>
          <p>
            {SHOP_NAME}.{mail && <> Contacto: {mail}.</>}
          </p>
        </section>

        <section>
          <h2>Qué datos guardamos</h2>
          <ul>
            <li>
              Nombre, correo electrónico, teléfono y contraseña (esta última solo en forma de huella cifrada: nadie, ni
              nosotros, puede leerla).
            </li>
            <li>Tus citas: con qué barbero, qué servicio, cuándo y si se confirmó o se canceló.</li>
          </ul>
        </section>

        <section>
          <h2>Para qué</h2>
          <p>
            Solo para gestionar tu cuenta y tus reservas. No usamos tus datos para publicidad ni los vendemos o cedemos a
            terceros.
          </p>
        </section>

        <section>
          <h2>Base legal</h2>
          <p>Es necesario para prestarte el servicio de reservas que has solicitado.</p>
        </section>

        <section>
          <h2>Cuánto tiempo</h2>
          <p>
            Mientras tengas la cuenta. Si la borras, tu nombre, correo y teléfono se eliminan al momento, tus citas
            futuras se cancelan y las pasadas se conservan sin ningún dato que te identifique.
          </p>
          <p>
            Las copias de seguridad se renuevan periódicamente, así que tus datos originales pueden permanecer en ellas
            durante ese tiempo.
          </p>
        </section>

        <section>
          <h2>Quién trata tus datos</h2>
          <p>Para que la web funcione usamos proveedores de alojamiento:</p>
          <ul>
            <li>Vercel, para la web.</li>
            <li>Render, para el servidor.</li>
            <li>Neon, para la base de datos.</li>
          </ul>
          <p>Tratan los datos por cuenta nuestra y solo para prestar ese servicio.</p>
        </section>

        {/* What src/auth/session.ts does: localStorage, or memory when storage is blocked or full. */}
        <section>
          <h2>Tu sesión</h2>
          <p>
            Cuando inicias sesión, la web guarda un identificador de sesión en el almacenamiento local de tu navegador
            (localStorage) para que no tengas que escribir la contraseña en cada página. Se borra al salir, al borrar tu
            cuenta o cuando la web comprueba que la sesión ha caducado. Si tu navegador no permite ese almacenamiento, se
            guarda solo mientras la página está abierta.
          </p>
          <p>No usamos cookies de publicidad ni de seguimiento.</p>
        </section>

        <section>
          <h2>Tus derechos</h2>
          <p>
            Puedes pedir acceder a tus datos, corregirlos o borrarlos, y oponerte a su uso o pedir que se limite.
          </p>
          <p>
            Puedes borrar tu cuenta tú mismo en <Link to="/cuenta">Borrar mi cuenta</Link> (zona de cuenta)
            {mail ? <>, o escribirnos al correo de contacto ({mail}).</> : '.'}
          </p>
          <p>
            Si crees que no tratamos bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (
            <a href="https://www.aepd.es">aepd.es</a>).
          </p>
        </section>

        {/* Shown wherever the demo notice is, and that notice is shown on every page. */}
        <section>
          <h2>Proyecto de demostración</h2>
          <p>Si la web muestra el aviso de demostración, los datos son de prueba: no escribas datos reales.</p>
        </section>
      </div>
    </main>
  )
}
