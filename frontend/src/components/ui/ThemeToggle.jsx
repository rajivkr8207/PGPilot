import { Moon, Sun } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toggleTheme } from "../../features/theme/themeSlice.js";

function ThemeToggle({ className = "" }) {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.theme.mode);
  const targetTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleTheme())}
      aria-label={`Switch to ${targetTheme} theme`}
      title={`Switch to ${targetTheme} theme`}
      className={`grid size-10 place-items-center rounded-lg border border-border bg-surface text-main hover:bg-surface-soft ${className}`}
    >
      {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}

export default ThemeToggle;
