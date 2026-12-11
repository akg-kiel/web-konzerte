/// <reference types="astro/client" />

// Experimental declarative WebMCP attributes; remove when Astro's HTML types include them.
declare namespace astroHTML.JSX {
  interface FormHTMLAttributes {
    toolname?: string;
    tooldescription?: string;
    toolautosubmit?: string;
  }
  interface InputHTMLAttributes {
    toolparamdescription?: string;
  }
}
