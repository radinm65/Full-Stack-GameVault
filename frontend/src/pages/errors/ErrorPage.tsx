import { Link } from "react-router";
import "./ErrorPage.css";
import GamevaultLogo from "../../assets/logo/GamevaultLogo";

export default function ErrorPage() {
  return (
    <div className="error-page">
      <Link
        to="/dashboard"
        className="error-header-logo"
        aria-label="Game Vault dashboard"
      >
        <GamevaultLogo height={72} width={72} />
      </Link>

      <h1>Oops! The page you're looking for wasn't found.</h1>

      <p>
        The address might be wrong, or the page may have been removed.
      </p>

      <Link to="/dashboard" className="back-link">
        Back to Home
      </Link>
    </div>
  );
}