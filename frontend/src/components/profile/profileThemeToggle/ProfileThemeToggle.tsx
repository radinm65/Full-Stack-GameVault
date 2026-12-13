
import "./ProfileThemeToggle.css";

import type { CSSProperties } from "react";
import { useDispatch, useSelector } from "react-redux";

import { IoMoonOutline, IoSunnyOutline } from "react-icons/io5";

import { toggleTheme } from "../../../store/slices/themeSlice";
import { AppDispatch, RootState } from "../../../store/store";
import IThemeToggle from "../../../core/interfaces/props/profile/IThemeToggle.props";

export default function ProfileThemeToggle({
  size = "38px",
}: IThemeToggle) {
  const dispatch = useDispatch<AppDispatch>();
  const theme = useSelector((state: RootState) => state.theme.theme);

  const toggleStyle: CSSProperties & { "--size": string } = {
    "--size": size,
  };

  return (
    <div
      className={`theme-toggle ${theme === "light" ? "theme-toggle--light" : ""}`}
      role="group"
      aria-label="Color theme"
      style={toggleStyle}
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
