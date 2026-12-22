/**
 * The script of the registry's `theme-script` primitive, for pages without React in their `<head>`, such as a Vite
 * project's index.html. A CLI test checks that both stay the same.
 */
export const THEME_SCRIPT = `(()=>{const k="theme",r=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),apply=()=>{let s=null;try{s=localStorage.getItem(k)}catch{}r.classList.toggle("dark",s==="dark"||(s!=="light"&&m.matches))};apply();m.addEventListener("change",apply);addEventListener("storage",e=>{if(e.key===k||e.key===null)apply()})})()`;
