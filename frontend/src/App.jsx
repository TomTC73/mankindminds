import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import Home from "./Home";
import MapPage from "./MapPage";
import Process from "./Process";
import VerifiedCreators from "./VerifiedCreators";
import CreatorProfile from "./CreatorProfile";
import CreatorApplication from "./CreatorApplication";
import PrivacyPolicy from "./PrivacyPolicy";
import Terms from "./Terms";
import AnalyticsTracker from "./AnalyticsTracker";
import ConsentBanner from "./ConsentBanner";
import Artists from "./artists";
import Report from "./Report";
import AccountPage from "./AccountPage";
import { AccountProvider } from "./AccountContext";
import AccountRequired from "./AccountRequired";
import MemberProfile from "./MemberProfile";
import About from "./About";
import Discovery from "./Discovery";
import { API_URL } from "./apiConfig";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  // Wake the AI photo checker as soon as someone opens the site, so it is ready by the time they upload.
  useEffect(() => {
    try {
      const last = Number(sessionStorage.getItem("aiWarmUpAt") || 0);
      if (Date.now() - last < 3 * 60 * 1000) return;
      sessionStorage.setItem("aiWarmUpAt", String(Date.now()));
    } catch {
      // sessionStorage may be unavailable; the server rate-limits anyway.
    }
    fetch(`${API_URL}/warm-up`, { method: "POST" }).catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AnalyticsTracker />
      <ConsentBanner />
      <AccountProvider>
       <Routes>
        <Route path="/" element={<Discovery />} />
        <Route path="/tattoos" element={<Home />} />
        <Route path="/music" element={<Home />} />
        <Route path="/writing" element={<Home />} />
        <Route path="/videos" element={<Home />} />
        <Route path="/art" element={<Home />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/process" element={<Navigate to="/process/tattoos" replace />} />
        <Route path="/process/:section" element={<Process />} />
        <Route path="/about" element={<About />} />
        <Route path="/certificates" element={<VerifiedCreators />} />
        <Route path="/members/:id" element={<MemberProfile />} />

        {/* Added route for Artists page */}
        <Route path="/artists" element={<Artists />} />

        {/* Dynamic Route to handle ALL creators */}
        <Route path="/creators/:slug" element={<CreatorProfile />} />

        {/* Route for reporting creators */}
        <Route path="/report" element={<Report />} />

        <Route path="/apply" element={<AccountRequired><CreatorApplication /></AccountRequired>} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/account/reset-password" element={<AccountPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
       </Routes>
      </AccountProvider>
    </BrowserRouter>
  );
}

export default App;