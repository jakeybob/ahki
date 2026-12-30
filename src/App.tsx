import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './state';
import Home from './modules/Home';
import Script from './modules/Script';
import Sounds from './modules/Sounds';
import Reading from './modules/Reading';
import Grammar from './modules/Grammar';
import Pairs from './modules/Pairs';
import Scenarios, { ScenarioView } from './modules/Scenarios';
import Review from './modules/Review';
import Roleplay from './modules/Roleplay';
import Settings from './modules/Settings';

function Nav() {
  const { dueCount } = useApp();
  return (
    <nav className="nav" aria-label="Sections">
      <div className="brand"><span className="ar" lang="ar">أحكي</span><span className="en">Ahki</span></div>
      <NavLink to="/" end>Today</NavLink>
      <NavLink to="/review">Review {dueCount > 0 && <span className="count">{dueCount}</span>}</NavLink>
      <NavLink to="/script">Script</NavLink>
      <NavLink to="/sounds">Sounds</NavLink>
      <NavLink to="/reading">Reading</NavLink>
      <NavLink to="/grammar">Grammar</NavLink>
      <NavLink to="/pairs">Replies</NavLink>
      <NavLink to="/scenarios">Phrasebook</NavLink>
      <NavLink to="/roleplay">Role-play</NavLink>
      <div className="spacer" />
      <NavLink to="/settings">Settings</NavLink>
    </nav>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <div className="shell">
          <Nav />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/review" element={<Review />} />
              <Route path="/script" element={<Script />} />
              <Route path="/sounds" element={<Sounds />} />
              <Route path="/reading" element={<Reading />} />
              <Route path="/grammar" element={<Grammar />} />
              <Route path="/pairs" element={<Pairs />} />
              <Route path="/scenarios" element={<Scenarios />} />
              <Route path="/scenarios/:id" element={<ScenarioView />} />
              <Route path="/roleplay" element={<Roleplay />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </AppProvider>
  );
}
