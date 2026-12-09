import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { createQueryClient } from '../api/queries'
import { App } from '../App'
import { session } from '../auth/session'

function Location() {
  const { pathname, search } = useLocation()
  return <output data-testid="location">{pathname + search}</output>
}

/** `patient`: the app's real retry policy, for tests of the start-up notice. */
export function renderApp(path: string, { signedIn = false, patient = false } = {}) {
  if (signedIn) session.start('test-token')
  const user = userEvent.setup()
  const client = createQueryClient(patient ? {} : { retry: false })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <Location />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { user, client }
}
