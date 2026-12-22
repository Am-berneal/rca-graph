import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import IncidentDashboard from './pages/IncidentDashboard';
import IncidentDetail from './pages/IncidentDetail';
import IncidentHistory from './pages/IncidentHistory';
import IncidentReport from './pages/IncidentReport';
import Settings from './pages/Settings';
import TopologyConfig from './pages/TopologyConfig';
import AlgorithmTrace from './pages/AlgorithmTrace';
import GroundedNarrative from './pages/GroundedNarrative';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/dashboard" element={<IncidentDashboard />} />
          <Route path="/incidents" element={<IncidentHistory />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/incidents/:id/report" element={<IncidentReport />} />
          <Route path="/topology" element={<TopologyConfig />} />
          <Route path="/trace" element={<AlgorithmTrace />} />
          <Route path="/narrative" element={<GroundedNarrative />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
