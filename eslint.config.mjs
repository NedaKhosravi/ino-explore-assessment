import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "local/no-disable-comments": "error",
    },
    plugins: {
      local: {
        rules: {
          "no-disable-comments": {
            meta: { type: "problem", schema: [] },
            create(context) {
              return {
                Program() {
                  for (const comment of context.sourceCode.getAllComments()) {
                    if (/\beslint-disable\b/u.test(comment.value)) {
                      context.report({ loc: comment.loc, message: "ESLint disable comments are prohibited." });
                    }
                  }
                },
              };
            },
          },
        },
      },
    },
  },
  {
    files: ["src/**/*.tsx", "e2e/**/*.ts"],
    rules: { "max-lines": ["error", { max: 199, skipBlankLines: false, skipComments: false }] },
  },
  globalIgnores([".next/**", "out/**", "dist/**", "build/**", "coverage/**", "playwright-report/**", "test-results/**", "next-env.d.ts", ".husky/**", ".specify/**", ".agents/**"]),
]);
