import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import Disclaimer from "./components/Disclaimer";
import Onboarding from "./components/Onboarding";
import ThemeToggle from "./components/ThemeToggle";
import Daily from "./pages/Daily";
import Report from "./pages/Report";
import Home from "./pages/Home";
import Results from "./pages/Results";
import Screening from "./pages/Screening";
import TaskPage from "./pages/TaskPage";
import Trials from "./pages/Trials";
import Wellbeing from "./pages/Wellbeing";

const links = [
  ["/", "Home"], ["/screening", "Screening"], ["/trials", "Trials"], ["/daily", "Daily"], ["/results", "Results"], ["/wellbeing", "Wellbeing"],
] as const;

export default function App() {
  const loc = useLocation();
  return (
    <>
      <a href="#main" className="skip" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <Onboarding />
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <NavLink to="/" className="brand"><span className="brand-dot" /> FocusFlow</NavLink>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => "link" + (isActive ? " active" : "")}>{label}</NavLink>
          ))}
          <ThemeToggle />
        </div>
      </nav>
      <main className="shell" id="main" tabIndex={-1}>
        <AnimatePresence mode="wait">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/screening" element={<Screening />} />
              <Route path="/trials" element={<Trials />} />
              <Route path="/trials/:task" element={<TaskPage />} />
              <Route path="/daily" element={<Daily />} />
              <Route path="/results" element={<Results />} />
              <Route path="/report" element={<Report />} />
              <Route path="/wellbeing" element={<Wellbeing />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
        <Disclaimer />
        <div className="footer">FocusFlow · open-source portfolio project · all data stays in your browser</div>
      </main>
    </>
  );
}
