import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  base: "./",
  optimizeDeps: { include: ["@react-three/fiber", "three"] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(react-dom|react|scheduler)\//.test(id))
            return "react";
          if (id.includes("lightweight-charts") || id.includes("fancy-canvas"))
            return "charts";
          if (id.includes("/three/build/three.core")) return "three-core";
          if (id.includes("/three/build/three.module")) return "webgl";
        },
      },
    },
  },
});
