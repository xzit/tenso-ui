/**
 * Sets the `dark` class on `<html>` before the page paints, so a dark page never flashes white. It follows the
 * saved choice, or the system when there is none, and keeps up when either changes, in this tab or another.
 * Plain JavaScript in one string, so it also works pasted in a `<script>` without React.
 */
const script = `(()=>{const k="theme",r=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),apply=()=>{let s=null;try{s=localStorage.getItem(k)}catch{}r.classList.toggle("dark",s==="dark"||(s!=="light"&&m.matches))};apply();m.addEventListener("change",apply);addEventListener("storage",e=>{if(e.key===k||e.key===null)apply()})})()`;

export interface ThemeScriptProps {
  /** Nonce of your Content Security Policy, when it blocks inline scripts. */
  nonce?: string;
}

/** Goes in the `<head>`, with `suppressHydrationWarning` on `<html>` since the script changes its class. */
export function ThemeScript({ nonce }: ThemeScriptProps) {
  return (
    <script
      data-slot="theme-script"
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
