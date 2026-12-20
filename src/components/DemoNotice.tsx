import { Link, Outlet } from 'react-router'

const TEXT = 'Proyecto de demostración: usa datos de prueba, no introduzcas datos personales reales.'

/** `line`: the discreet version for a footer; otherwise a boxed notice. */
export function DemoNotice({ line = false }: { line?: boolean }) {
  return (
    <p className={line ? 'demo-line' : 'notice demo-notice'} role="note">
      {TEXT}
    </p>
  )
}

/** For the pages without a footer of their own: adds one with the notice. */
export function DemoFooter() {
  return (
    <>
      <Outlet />
      <footer className="page-foot">
        <div className="wrap page-foot__row">
          <DemoNotice line />
          <Link className="demo-line" to="/privacidad">
            Privacidad
          </Link>
        </div>
      </footer>
    </>
  )
}
