import tailwindcss from "@tailwindcss/vite";
import laravel from "laravel-vite-plugin";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        laravel({
            input: "client/src/main.tsx",
            refresh: true,
        }),
        tailwindcss(),
    ],
    build: {
        rolldownOptions: {
            // manifest: "manifest.json",
            onwarn(warning, warn) {
                if (
                    warning.code === "MODULE_LEVEL_DIRECTIVE" &&
                    warning.message?.includes("use client")
                ) {
                    return;
                }
                warn(warning);
            },
            output: {
                codeSplitting: {
                    groups: [
                        // Keep the biggest vendor libs in their own cacheable chunks so
                        // the shared app "forms" chunk stays under 500kB.
                        {
                            name: "vendor-react",
                            test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                        },
                        {
                            name: "vendor-tanstack",
                            test: /node_modules[\\/]@tanstack[\\/]/,
                        },
                        {
                            name: "vendor-baseui",
                            test: /node_modules[\\/]@base-ui[\\/]/,
                        },
                        {
                            name: "vendor-forms",
                            test: /node_modules[\\/](react-number-format|zod)[\\/]/,
                        },
                        // Loaded through dynamic imports only (PDF thumbnails,
                        // preview lightbox carousel): named groups keep their
                        // async chunks stable and cacheable across builds.
                        {
                            name: "vendor-pdf",
                            test: /node_modules[\\/]pdfjs-dist[\\/]/,
                        },
                        {
                            name: "vendor-carousel",
                            test: /node_modules[\\/]embla-carousel[^\\/]*[\\/]/,
                        },
                    ],
                },
            },
        },
    },
    server: {
        origin: "http://localhost:5173",
        // Same-origin frontend in development: pages, `/api` and
        // `/api/broadcasting/auth` all resolve against the PHP server, so the
        // session cookie, CSRF handling and the Reverb socket all agree on one
        // origin. Without this the browser loads the app from :5173, every
        // cookie-authenticated call is refused, and Echo's auth request never
        // authorizes the private channels — live events silently never arrive.
        // host: "localhost",
        host: "localhost",
        port: 5173,
        strictPort: true,
        proxy: {
            "/api": {
                target: "http://localhost:8000",
                // The PHP host must see its own name: Sanctum's stateful
                // check and the session cookie both key on the host header.
                changeOrigin: true,
            },
        },
        watch: {
            ignored: ["**/storage/framework/views/**"],
        },
        hmr: {
            host: "localhost",
        },
        cors: {
            origin: true,
            credentials: true,
        },
    },
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "client/src"),
        },
    },
    esbuild: {
        jsx: "automatic",
    },
});
