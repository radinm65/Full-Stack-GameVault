import "./PublicLayout.css"

import { Outlet } from "react-router";

import PublicNav from "../../components/navbar/public navbar/PublicNav";
import PublicFooter from "../../components/publicFooter/PublicFooter";
import { useEffect } from "react";


export default function PublicLayout() {

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
  }, []);

  return (
    <>
      <div className="public-bg-layout" data-theme="dark">
        <PublicNav />
        <div className="public-content">
          <Outlet />
          <PublicFooter />
        </div>
      </div>
    </>
  );
}
