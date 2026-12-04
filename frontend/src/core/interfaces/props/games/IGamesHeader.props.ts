import type { ReactNode } from "react";
import type { IconType } from "react-icons";
// import IGamesTabs from "./IGamesTabs.props";
import type GamesTab from "../../models/games/GamesTab";

interface IGamesHeader {
  title: string;
  tabHeader?: string;
  // Usually text. A page can pass different texts for desktop and phone.
  subtitle: ReactNode;
  // The line with the icon below the title. Leave out both when the page has none.
  statusIcon?: IconType;
  statusText?: string;
  active?: GamesTab;
}

export default IGamesHeader;
