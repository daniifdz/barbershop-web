import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { RequireAuth } from './auth/RequireAuth'
import { DemoFooter } from './components/DemoNotice'
import { Layout } from './components/Layout'
import Landing from './pages/Landing'
import NotFound from './pages/NotFound'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Booking = lazy(() => import('./pages/Booking'))
const Appointments = lazy(() => import('./pages/Appointments'))
const Account = lazy(() => import('./pages/Account'))
const Privacy = lazy(() => import('./pages/Privacy'))

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="entrar" element={<Login />} />
        <Route path="registro" element={<Register />} />
        <Route element={<DemoFooter />}>
          <Route path="privacidad" element={<Privacy />} />
          <Route element={<RequireAuth />}>
            <Route path="reservar" element={<Booking />} />
            <Route path="mis-citas" element={<Appointments />} />
            <Route path="cuenta" element={<Account />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
