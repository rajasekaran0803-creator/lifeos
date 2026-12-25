import { useEffect } from 'react'
import { startReminders } from './lib/reminders'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Shell } from './components/Shell'
import { Dashboard } from './pages/Dashboard'
import { Tasks } from './pages/Tasks'
import { Calendar } from './pages/Calendar'
import { Insights } from './pages/Insights'
import { Habits } from './pages/Habits'
import { Goals } from './pages/Goals'
import { More } from './pages/More'
import { Settings } from './pages/Settings'

import { SearchPalette } from './components/SearchPalette'
import { Toasts } from './components/Toasts'
import { TaskDrawer } from './components/TaskDrawer'

const qc = new QueryClient()
export default function App() {
  useEffect(() => { const id = startReminders(); return () => clearInterval(id) }, [])
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="insights" element={<Insights />} />
            <Route path="habits" element={<Habits />} />
            <Route path="goals" element={<Goals />} />
            <Route path="more" element={<More />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
        <TaskDrawer /><SearchPalette /><Toasts />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
