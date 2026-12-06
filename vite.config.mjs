import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import visualizer from "rollup-plugin-visualizer";
import viteCompression from "vite-plugin-compression";
import postCssScss from "postcss-scss";
import postcssRTLCSS from "postcss-rtlcss";

const viteCompressionFilter = /\.(js|mjs|json|css|html|svg)$/i;

// https://vitejs.dev/config/
export default defineConfig({
    server: {
        port: 3000,
        allowedHosts: true,
        proxy: {
            "/api": {
                target: "http://127.0.0.1:3001",
            },
            "/socket.io": {
                target: "http://127.0.0.1:3001",
                ws: true,
            },
            "/setup-database-info": {
                target: "http://127.0.0.1:3001",
            },
            "/setup-database": {
                target: "http://127.0.0.1:3001",
                bypass(req) {
                    if (req.method === "GET") {
                        return req.url;
                    }
                },
            },
            "/upload": {
                target: "http://127.0.0.1:3001",
            },
            "/metrics": {
                target: "http://127.0.0.1:3001",
            },
        },
    },
    define: {
        FRONTEND_VERSION: JSON.stringify(process.env.npm_package_version),
        "process.env": {},
    },
    plugins: [
        vue(),
        visualizer({
            filename: "tmp/dist-stats.html",
        }),
        viteCompression({
            algorithm: "gzip",
            filter: viteCompressionFilter,
        }),
        viteCompression({
            algorithm: "brotliCompress",
            filter: viteCompressionFilter,
        }),
    ],
    css: {
        postcss: {
            parser: postCssScss,
            map: false,
            plugins: [postcssRTLCSS],
        },
        preprocessorOptions: {
            scss: {
                loadPaths: [process.cwd()],
                quietDeps: true,

                // Most of them are coming from boostrap unfortunately
                silenceDeprecations: [
                    "import",
                    "global-builtin",
                    "if-function",
                    "color-functions",
                    "abs-percent",
                    "function-units",
                ],
            },
        },
    },
    build: {
        commonjsOptions: {
            include: [/.js$/],
        },
    },
});
