import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { CirclePage } from '@/pages/CirclePage'
import { MetronomePage } from '@/pages/MetronomePage'
import { PracticePage } from '@/pages/PracticePage'
import { StatsPage } from '@/pages/StatsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { LanguageProvider } from '@/lib/i18n'
import { MetronomeProvider } from '@/store/metronome'
import { ThemeProvider } from '@/store/theme'

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <MetronomeProvider>
          {/* Hash routing so the same build works from file:// inside the Android shell. */}
          <HashRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<CirclePage />} />
                <Route path="/metronome" element={<MetronomePage />} />
                <Route path="/practice" element={<PracticePage />} />
                <Route path="/statistics" element={<StatsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </MetronomeProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
