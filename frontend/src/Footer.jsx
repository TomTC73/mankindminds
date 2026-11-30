import { Link } from "react-router-dom";

function Footer({ showAbout = true }) {
  return (
    <footer className="footer">
      <p>© 2026 Mankind Minds. All rights reserved.</p>
      <p>
        {showAbout && <><Link to="/about/">About Us</Link>{" | "}</>}
        <Link to="/terms">Terms & Conditions</Link>
        {" | "}
        <Link to="/privacy-policy">Privacy Policy</Link>
      </p>
    </footer>
  );
}

export default Footer;
