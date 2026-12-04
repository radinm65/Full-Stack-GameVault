import "./PageHeader.css";

import IGamesHeader from "../../../core/interfaces/props/games/IGamesHeader.props";
import GamesTab from "../../../core/interfaces/models/games/GamesTab";

import { useSearchParams } from "react-router";

import { IoArrowForward } from "react-icons/io5";

// The page title block of the private pages: eyebrow, title, subtitle and, when given, a status line
export default function PageHeader({
  title,
  tabHeader,
  subtitle,
  statusIcon: StatusIcon,
  statusText,
  active,
}: IGamesHeader) {
  const hasStatus = StatusIcon !== undefined && statusText !== undefined;

  const [, setSearchParams] = useSearchParams();

  const selectTab = (tab: GamesTab) => {
    if (tab !== active) setSearchParams({ tab });
  };

  return (
    <div className="page-header">
      <div className="page-header-content">
        <div className="page-header-text">
          <p className="page-header-eyebrow">YOUR PLAY. CONNECTED.</p>
          <h1>{title}</h1>
          {tabHeader != "" && <h2>{tabHeader} Tab</h2>}
          <p className="page-header-subtitle">{subtitle}</p>
        </div>
        {hasStatus && (
          <div className="page-header-status">
            {hasStatus && (
              <p>
                <StatusIcon size={20} aria-hidden="true" />
                {statusText}
              </p>
            )}
          </div>
        )}
      </div>
      {title == "GAMES" && (
        <div className="page-header-navigate">
          <button
            className="navigate-tab-button"
            onClick={() => {
              selectTab(active == "explore" ? "library" : "explore");
            }}
          >
            {tabHeader == "Explore" ? "Library" : "Explore"}
            <IoArrowForward size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
