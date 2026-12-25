import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { RigorProvider } from './components/RigorToggle';
import Home from './pages/Home';
import Library from './pages/Library';
import Read from './pages/Read';
import Books from './pages/Books';
import LiveApp from './pages/LiveApp';
import Simulation from './pages/Simulation';
import Studio from './pages/Studio';
import Progress from './pages/Progress';
import About from './pages/About';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <RigorProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/read/:collection/:slug" element={<Read />} />
          <Route path="/books" element={<Books />} />
          <Route path="/live-app" element={<LiveApp />} />
          <Route path="/simulation" element={<Simulation />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </RigorProvider>
  );
}
