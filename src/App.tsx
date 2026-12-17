import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { Dashboard } from './pages/Dashboard'
import { Employees } from './pages/Employees'
import { Gantt } from './pages/Gantt'
import { Reports } from './pages/Reports'
import { Tasks } from './pages/Tasks'
import { TimeTracking } from './pages/TimeTracking'
import { AppDataProvider } from './store/AppDataContext'

export default function App() {
  return (
    <BrowserRouter>
      <AppDataProvider>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="employees" element={<Employees />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="gantt" element={<Gantt />} />
              <Route path="time" element={<TimeTracking />} />
              <Route path="reports" element={<Reports />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AppDataProvider>
    </BrowserRouter>
  )
}
