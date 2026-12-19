import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// The entry connects to the market before it imports the app. Preload the
// app's chunks and stylesheet from the HTML so they download meanwhile.
// Module preloads are fetched and parsed but not run.
function preloadApp(): Plugin {
  return {
    name: "preload-app",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const app = Object.values(bundle).find(
          (c) =>
            c.type === "chunk" &&
            c.moduleIds.some((id) => id.endsWith("/src/main.tsx")),
        );
        if (!app || app.type !== "chunk") {
          this.warn?.("preload-app: no chunk for src/main.tsx");
          return html;
        }
        const scripts = new Set<string>(),
          styles = new Set<string>();
        const visit = (name: string) => {
          const chunk = bundle[name];
          if (!chunk || chunk.type !== "chunk" || scripts.has(name)) return;
          scripts.add(name);
          chunk.viteMetadata?.importedCss.forEach((file) => styles.add(file));
          chunk.imports.forEach(visit);
        };
        visit(app.fileName);
        return [
          ...[...scripts]
            .filter((file) => !html.includes(file))
            .map((file) => ({
              tag: "link",
              attrs: { rel: "modulepreload", crossorigin: true, href: "./" + file },
              injectTo: "head" as const,
            })),
          ...[...styles].map((file) => ({
            tag: "link",
            attrs: { rel: "preload", as: "style", crossorigin: true, href: "./" + file },
            injectTo: "head" as const,
          })),
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwind(), preloadApp()],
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
