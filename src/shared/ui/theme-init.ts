export type Theme = "light" | "dark";
export const themeStorageKey = "ino-theme";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

// Static trusted code, executed synchronously in <head> before body paint.
// Keep precedence aligned with ThemeProvider; storage failures still use the OS.
export const themeInitScript = `(function(){var t;try{t=localStorage.getItem("ino-theme")}catch(e){}if(t!=="light"&&t!=="dark"){t="light";try{if(matchMedia("(prefers-color-scheme: dark)").matches)t="dark"}catch(e){}}document.documentElement.classList.toggle("dark",t==="dark")})()`;
