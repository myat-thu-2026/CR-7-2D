import { Routes, Route } from 'react-router-dom'
import { SettingsProvider } from './context/SettingsContext'
import { LanguageProvider } from './context/LanguageContext'
import AppBootstrap from './components/AppBootstrap'
import Layout from './components/Layout'
import AdminLayout from './components/AdminLayout'
import HomePage from './pages/HomePage'
import TwoDPage from './pages/TwoDPage'
import CalendarPage from './pages/CalendarPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  return (
    <LanguageProvider>
      <SettingsProvider>
        <AppBootstrap>
          <Routes>
            <Route path="/admin" element={<AdminLayout><AdminPage /></AdminLayout>} />
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="2d" element={<TwoDPage />} />
              <Route path="calendar" element={<CalendarPage />} />
            </Route>
          </Routes>
        </AppBootstrap>
      </SettingsProvider>
    </LanguageProvider>
  )
}
