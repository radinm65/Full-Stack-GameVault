import "./GamesHeader.css";

import IGamesHeader from "../../../core/interfaces/props/games/IGamesHeader.props";
import GamesTab from "../../../core/interfaces/models/games/GamesTab";

import { useSearchParams } from "react-router";

import { IoArrowForward } from "react-icons/io5";

// The page title block of the private pages: eyebrow, title, subtitle and, when given, a status line
export default function GamesHeader({
  tabHeader,
  subtitle,
  statusIcon: StatusIcon,
  statusText,
  active
}: IGamesHeader) {

  const hasStatus = StatusIcon !== undefined && statusText !== undefined;

  const [, setSearchParams] = useSearchParams();

  const selectTab = (tab: GamesTab) => {
    if (tab !== active) setSearchParams({ tab });
  };

  return (
    <div className="games-header">
      <div className="games-header-content">
        <div className="games-header-text">
          <p className="games-header-eyebrow">YOUR PLAY. CONNECTED.</p>
          <h1>GAMES</h1>
          <h2>{tabHeader} Tab</h2>
          <p className="games-header-subtitle">{subtitle}</p>
        </div>
        {(hasStatus) && (
        <div className="games-header-status">
          {hasStatus && (
            <p>
              <StatusIcon size={20} aria-hidden="true" />
              {statusText}
            </p>
          )}
        </div>
      )}
      </div>
      <div className="games-header-navigate">
        <button className="navigate-tab-button" onClick={ () => {selectTab(active == "explore" ? "library" : "explore")} }>
          {tabHeader == "Explore" ? "Library" : "Explore"}
          <IoArrowForward size={18} />
        </button>
      </div>
    </div>
  );
}
