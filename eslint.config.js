import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser },
      parserOptions: { projectService: true },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    /**
     * The harness seam, enforced.
     *
     * `src/engine` is the game-agnostic half: everything in it must be usable
     * by a game that has never heard of snow. The rule that keeps it that way
     * is one-directional — a game may import the harness, the harness may
     * import nothing of a game — and it is a lint rule rather than a convention
     * because it was a convention before and three modules had already crossed
     * it. Where the harness needs a number it takes it as an argument; where it
     * needs a value it takes a handle.
     */
    files: ["src/engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/game/**",
                "**/world/**",
                "**/player/**",
                "**/snowpeople/**",
                "**/ui/**",
                "**/audio/**",
                "**/rendering/**",
              ],
              message:
                "The harness cannot import the game standing on it. Take the value as an argument instead — see src/engine/index.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    // Tooling that runs in node rather than in the game. Some of it also holds
    // callbacks that are evaluated inside the page, so both sets of globals are
    // legitimately in scope here.
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.node, ...globals.browser },
    },
  },
);
