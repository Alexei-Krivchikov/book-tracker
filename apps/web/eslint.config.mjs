import { readdirSync } from "node:fs";
import { resolve } from "node:path";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-plugin-prettier";
import prettierConfig from "eslint-config-prettier";

const webRoot = import.meta.dirname;
const modulePaths = readdirSync(new URL("./src/modules/", import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => `./src/modules/${entry.name}`);

function restrictModuleImports(paths) {
  if (paths.length === 0) return "off";

  return [
    "error",
    {
      basePath: webRoot,
      zones: paths.map((from) => ({
        target: "./",
        from,
        except: ["./index.ts", "./client.ts", "./server.ts", "./copy.ts"],
        message: "Import from the module's public entry point.",
      })),
    },
  ];
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,

  {
    plugins: {
      prettier: prettier,
    },
    rules: {
      "prettier/prettier": ["error", { endOfLine: "auto" }],
      "arrow-body-style": "off",
      "prefer-arrow-callback": "off",
    },
  },
  {
    settings: {
      "import/extensions": [".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"],
      "import/resolver": {
        typescript: { project: resolve(webRoot, "tsconfig.json") },
      },
    },
  },
  {
    ignores: ["src/modules/**"],
    rules: {
      "import/no-restricted-paths": restrictModuleImports(modulePaths),
    },
  },
  ...modulePaths.map((modulePath) => ({
    files: [`${modulePath.slice(2)}/**/*.{js,jsx,ts,tsx,mts,cts,mjs,cjs}`],
    rules: {
      "import/no-cycle": ["error", { ignoreExternal: true }],
      "import/no-self-import": "error",
      "import/no-restricted-paths": restrictModuleImports(
        modulePaths.filter((from) => from !== modulePath),
      ),
    },
  })),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".next/**",
    ".next-e2e*/**",
    "out/**",
    "build/**",
    "dist/**",
    "node_modules/**",
    "next-env.d.ts",
    "src/shared/api/openapi.generated.ts",
    "**/*.min.js",
    "coverage/**",
    ".git/**",
    ".pnp.cjs",
  ]),
]);

export default eslintConfig;
