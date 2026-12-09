import { BrowserRouter } from 'react-router-dom'
import Layout from './components/layout/Layout.jsx'
import HomePage from './pages/HomePage.jsx'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <HomePage />
      </Layout>
    </BrowserRouter>
  )
}

export default App
