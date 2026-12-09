import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import Disclaimer from "./components/Disclaimer";
import Home from "./pages/Home";
import Results from "./pages/Results";
import Screening from "./pages/Screening";
import TaskPage from "./pages/TaskPage";
import Trials from "./pages/Trials";
import Wellbeing from "./pages/Wellbeing";

const links = [
  ["/", "Home"], ["/screening", "Screening"], ["/trials", "Trials"], ["/results", "Results"], ["/wellbeing", "Wellbeing"],
] as const;

export default function App() {
  const loc = useLocation();
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <NavLink to="/" className="brand"><span className="brand-dot" /> FocusFlow</NavLink>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => "link" + (isActive ? " active" : "")}>{label}</NavLink>
          ))}
        </div>
      </nav>
      <main className="shell">
        <AnimatePresence mode="wait">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/screening" element={<Screening />} />
              <Route path="/trials" element={<Trials />} />
              <Route path="/trials/:task" element={<TaskPage />} />
              <Route path="/results" element={<Results />} />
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
