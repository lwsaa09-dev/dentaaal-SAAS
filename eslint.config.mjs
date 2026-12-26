import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  // Keep the starter on the flat config export that actually runs under the pinned ESLint/Next toolchain.
  ...nextCoreWebVitals,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // This app intentionally reads localStorage (auth flag + FR/AR preference) and
      // re-seeds modal form state when a modal opens — always inside useEffect and
      // behind `typeof window !== "undefined"` guards, which is SSR-safe. The React
      // Compiler heuristic for synchronous setState inside effects does not apply here.
      "react-hooks/set-state-in-effect": "off",
      // Fonts are declared once in the App Router root layout with <link>; the rule only
      // targets the legacy pages/_document router.
      "@next/next/no-page-custom-font": "off",
    },
  },
]);
