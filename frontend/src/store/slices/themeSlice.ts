import { createSlice } from "@reduxjs/toolkit";

interface IInitialTheme {
  theme: string;
}

const initialState: IInitialTheme = {
  theme: localStorage.getItem("theme") || "dark",
};

const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      localStorage.setItem("theme", state.theme);
    },
  },
});

export default themeSlice.reducer;
export const { toggleTheme } = themeSlice.actions;