import globals from "globals";

export default [
  {
    files: ["src/**/*.js"],
    languageOptions: {
      ecmaVersion: 2025,
      sourceType: "module",
      globals: globals.browser,
    },
    rules: {
      "no-unused-vars": [
        "warn",
        { args: "after-used", argsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "no-undef": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
    },
  },
  {
    files: ["tests/**/*.js", "scripts/**/*.mjs", "eslint.config.js", "rollup.config.js"],
    languageOptions: {
      ecmaVersion: 2025,
      sourceType: "module",
      globals: globals.node,
    },
    rules: {
      "no-unused-vars": [
        "warn",
        { args: "after-used", argsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "no-undef": "error",
    },
  },
];
