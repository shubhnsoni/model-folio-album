// Temporary shim to satisfy certain linters complaining about react/jsx-runtime resolution
// Vite build already succeeds; this only ensures the type exists for the linter.
declare module "react/jsx-runtime" {
  export const jsx: any;
  export const jsxs: any;
  export const Fragment: any;
}

