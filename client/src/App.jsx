import { Routes, Route, NavLink, Link } from 'react-router-dom';
import Home from './pages/Home';
import Playlist from './pages/Playlist';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';

function App() {
    return (
        <div className="app-container">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <h2><Link to="/">🚀 CodeTrack</Link></h2>
                </div>
                <nav className="sidebar-nav">
                    <NavLink to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'} end>
                        <span className="nav-icon">📚</span>
                        <span className="nav-label">Playlists</span>
                    </NavLink>
                    <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                        <span className="nav-icon">📊</span>
                        <span className="nav-label">Dashboard</span>
                    </NavLink>
                    <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                        <span className="nav-icon">⚙️</span>
                        <span className="nav-label">Settings</span>
                    </NavLink>
                </nav>
                <div className="sidebar-footer">
                    <p>v1.0.0</p>
                </div>
            </aside>
            <main className="main-content">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/playlist/:id" element={<Playlist />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/settings" element={<Settings />} />
                </Routes>
            </main>
        </div>
    );
}

export default App;
