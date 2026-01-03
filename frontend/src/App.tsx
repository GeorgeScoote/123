import { Routes, Route, useLocation } from 'react-router-dom';
import Shell from './components/Shell';
import Dashboard from './pages/Dashboard';
import Analyze from './pages/Analyze';
import HistoryPage from './pages/History';
import Insights from './pages/Insights';
import Personas from './pages/Personas';
import ModelLab from './pages/ModelLab';
import TeamConsole from './pages/TeamConsole';
import Settings from './pages/Settings';

function useTitle() {
  const { pathname } = useLocation();
  if (pathname === '/') return 'Dashboard';
  if (pathname.startsWith('/analyze')) return 'Analyze';
  if (pathname.startsWith('/history')) return 'History';
  if (pathname.startsWith('/insights')) return 'Insights';
  if (pathname.startsWith('/personas')) return 'Personas';
  if (pathname.startsWith('/model-lab')) return 'Model Lab';
  if (pathname.startsWith('/team')) return 'Team Console';
  if (pathname.startsWith('/settings')) return 'Settings';
  return 'Emotion AI';
}

export default function App() {
  const title = useTitle();

  return (
    <Shell title={title}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/analyze" element={<Analyze />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/personas" element={<Personas />} />
        <Route path="/model-lab" element={<ModelLab />} />
        <Route path="/team" element={<TeamConsole />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Shell>
  );
}
