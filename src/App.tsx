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
import { Grocery } from './pages/Grocery'
import { Movies } from './pages/Movies'
import { Projects } from './pages/Projects'
import { Notes } from './pages/Notes'
import { Journal } from './pages/Journal'
import { GoodThings } from './pages/GoodThings'
import { Learning } from './pages/Learning'
import { Wishes } from './pages/Wishes'
import { Workouts } from './pages/Workouts'
import { Expenses } from './pages/Expenses'
import { Review } from './pages/Review'
import { Login, Splash } from './pages/Login'
import { useSync } from './store/sync'
import { syncConfigured } from './lib/supabase'
import { Thoughts } from './pages/Thoughts'
import { Timer } from './pages/Timer'
import { RingModal } from './components/RingModal'
import { useScheduler } from './lib/ring'
import { More } from './pages/More'
import { Settings } from './pages/Settings'

import { SearchPalette } from './components/SearchPalette'
import { Toasts } from './components/Toasts'
import { TaskDrawer } from './components/TaskDrawer'

const qc = new QueryClient()
export default function App() {
  useScheduler()
  const { ready, session, skipped, recovery } = useSync()
  useEffect(() => { const id = startReminders(); return () => clearInterval(id) }, [])
  if (syncConfigured) {
    if (!ready) return <Splash />
    if (recovery) return <Login recovery />
    if (!session && !skipped) return <Login />
  }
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
            <Route path="grocery" element={<Grocery />} />
            <Route path="movies" element={<Movies />} />
            <Route path="projects" element={<Projects />} />
            <Route path="notes" element={<Notes />} />
            <Route path="journal" element={<Journal />} />
            <Route path="good" element={<GoodThings />} />
            <Route path="learning" element={<Learning />} />
            <Route path="wishes" element={<Wishes />} />
            <Route path="workouts" element={<Workouts />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="review" element={<Review />} />
            <Route path="thoughts" element={<Thoughts />} />
            <Route path="timer" element={<Timer />} />
            <Route path="more" element={<More />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
        <TaskDrawer /><SearchPalette /><Toasts /><RingModal />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
