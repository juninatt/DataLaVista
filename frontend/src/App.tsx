import { Route, Routes } from 'react-router'

import { Layout } from './components/Layout'
import { DashboardListPage } from './dashboards/DashboardListPage'
import { DashboardPage } from './dashboards/DashboardPage'
import { DatasetPage } from './pages/DatasetPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SourcesPage } from './pages/SourcesPage'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SourcesPage />} />
        <Route path="datasets/:sourceId" element={<DatasetPage />} />
        <Route path="dashboards" element={<DashboardListPage />} />
        <Route path="dashboards/:dashboardId" element={<DashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
