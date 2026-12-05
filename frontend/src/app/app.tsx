
import { RouterProvider } from "react-router";
import { Provider, useSelector } from "react-redux";
import { useEffect } from "react";

import router from "../routes/routes";
import { RootState, store } from "../store/store";

function AppContent() {
  const theme = useSelector((state: RootState) => state.theme.theme);

  useEffect(() => {
    
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return <RouterProvider router={router} />;
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;