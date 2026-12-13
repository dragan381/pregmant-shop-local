import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "coverage/**",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "wordpress-migration/**",
      "next-env.d.ts",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // NFR-037: raw HTML injection only in the one escaping JSON-LD component (ADR-008.2).
    rules: {
      "react/no-danger": "error",
    },
  },
  {
    files: ["components/seo/JsonLd.tsx"],
    rules: {
      "react/no-danger": "off",
    },
  },
];

export default config;
