import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // 相对 base：同一份 dist 可放到根目录或任意子目录，不绑定具体部署路径。
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    // three 必须保持单实例，多副本会导致 3d-force-graph 的 Sprite 标签与射线拾取失效
    dedupe: ["three"],
  },
  build: {
    target: "es2022",
  },
});
