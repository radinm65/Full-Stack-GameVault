import "./PrivateLayout.css";

import { Outlet, useLocation } from "react-router";

import PrivateNav from "../../components/navbar/private navbar/PrivateNav";
import Header from "../../components/header/Header";
import PrivateFooter from "../../components/privateFooter/PrivateFooter";
import { RootState } from "../../store/store";
import { useSelector } from "react-redux";
import { useEffect } from "react";

export default function PrivateLayout() {
  const { pathname } = useLocation();
  const theme = useSelector((state: RootState) => state.theme.theme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <>
      <div className="private-bg-layout">
        <PrivateNav />
        <Header />
        <div className="content">
          {/* The key changes with the page (not with the filters in the query string), so every
              private page fades in when the user navigates to it */}
          <div key={pathname} className="page-transition">
            <Outlet />
          </div>
          <PrivateFooter/>
        </div>
      </div>
    </>
  );
}
