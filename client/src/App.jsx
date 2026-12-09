import { useEffect, useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import Layout from './components/layout/Layout.jsx'
import HomePage from './pages/HomePage.jsx'

function App() {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    let active = true

    async function checkAuth() {
      try {
        const response = await fetch('/auth/me', { credentials: 'include' })
        const data = response.ok ? await response.json() : null
        if (active) setUser(data?.user || null)
      } catch {
        if (active) setUser(null)
      }
    }

    checkAuth()
    return () => {
      active = false
    }
  }, [])

  return (
    <BrowserRouter>
      <Layout onAuthenticated={setUser}>
        <HomePage user={user} />
      </Layout>
    </BrowserRouter>
  )
}

export default App
