import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      "@poultry-pro/db": path.resolve(__dirname, "../../packages/db/src"),
      "@poultry-pro/auth": path.resolve(__dirname, "../../packages/auth/src"),
      "@poultry-pro/ui": path.resolve(__dirname, "../../packages/ui/src"),
      "@poultry-pro/types": path.resolve(
        __dirname,
        "../../packages/types/src",
      ),
    },
  },
});
