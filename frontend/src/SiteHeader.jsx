import { Link, useLocation } from "react-router-dom";
import { useAccount } from "./AccountContext";
import logo from "./assets/favicon.png";
import "./Discovery.css";

export default function SiteHeader() {
  const { account, loading } = useAccount();
  const location = useLocation();
  const next = location.pathname.startsWith("/account") ? "/" : location.pathname + location.search;

  return (
    <header className="discovery-header">
      <Link to="/" className="discovery-brand" aria-label="Mankind Minds home">
        <img src={logo} alt="" />
        <span>MANKIND MINDS</span>
      </Link>
      <nav aria-label="Main navigation">
        {loading ? (
          <span className="discovery-account-link" role="status">Checking account…</span>
        ) : (
          <Link className="discovery-account-link" to={account ? "/account" : `/account?signup=personal&mode=login&next=${encodeURIComponent(next)}`}>
            {account ? "View account" : "Sign in"}
          </Link>
        )}
      </nav>
    </header>
  );
}
