import "./ProfileThemeToggle.css";

import { useDispatch, useSelector } from "react-redux";

import { IoMoonOutline, IoSunnyOutline } from "react-icons/io5";

import { toggleTheme } from "../../../store/slices/themeSlice";
import { AppDispatch, RootState } from "../../../store/store";

// The dark / light switch next to the page title. A round knob slides between the moon and the sun. It
// looks like a slider, but it only moves when one of the icons is clicked.
// TODO: apply the theme to the whole app (data-theme on <html>) and remember it. The private layout still has
// hard-coded dark colors, so for now the switch only moves.
export default function ProfileThemeToggle() {
  const dispatch = useDispatch<AppDispatch>();
  const theme = useSelector((state: RootState) => state.theme.theme);

  return (
    <div
      className={`theme-toggle ${theme === "light" ? "theme-toggle--light" : ""}`}
      role="group"
      aria-label="Color theme"
    >
      <span className="theme-toggle-knob" aria-hidden="true" />

      <button
        type="button"
        className="theme-toggle-button"
        aria-label="Dark theme"
        onClick={() => dispatch(toggleTheme())}
      >
        <IoMoonOutline size={20} />
      </button>
      <button
        type="button"
        className="theme-toggle-button"
        aria-label="Light theme"
        onClick={() => dispatch(toggleTheme())}
      >
        <IoSunnyOutline size={22} />
      </button>
    </div>
  );
}
