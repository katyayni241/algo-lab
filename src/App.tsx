import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Explorer } from './pages/Explorer';
import { VisualizerWorkspace } from './pages/VisualizerWorkspace';
import { CompareWorkspace } from './pages/CompareWorkspace';
import './App.css';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explorer" element={<Explorer />} />
          <Route path="/visualize" element={<VisualizerWorkspace />} />
          <Route path="/compare" element={<CompareWorkspace />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
