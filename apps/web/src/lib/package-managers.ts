/**
 * Package managers shown in the command tabs of the docs and the editors. The tabs share
 * the `package-manager` group, so a pick in one place switches every command and is remembered.
 */
export const PACKAGE_MANAGERS = [
  { name: "npm", run: "npx", addDev: "npm install -D" },
  { name: "pnpm", run: "pnpm dlx", addDev: "pnpm add -D" },
  { name: "yarn", run: "yarn dlx", addDev: "yarn add -D" },
  { name: "bun", run: "bun x", addDev: "bun add -d" },
];

export const PACKAGE_MANAGER_GROUP = "package-manager";
