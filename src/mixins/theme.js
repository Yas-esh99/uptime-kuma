export default {
    data() {
        return {
            system: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
            userTheme: localStorage.theme,
            userHeartbeatBar: localStorage.heartbeatBarTheme,
            styleElapsedTime: localStorage.styleElapsedTime,
            statusPageTheme: "light",
            forceStatusPageTheme: false,
            path: "",
        };
    },

    mounted() {
        // Default Light
        if (!this.userTheme) {
            this.userTheme = "auto";
        }

        // Default Heartbeat Bar
        if (!this.userHeartbeatBar) {
            this.userHeartbeatBar = "normal";
        }

        // Default Elapsed Time Style
        if (!this.styleElapsedTime) {
            this.styleElapsedTime = "no-line";
        }

        document.body.classList.add(this.theme);
        this.updateThemeColorMeta();
        this.syncSurfaceMode(this.$route?.fullPath || window.location.pathname);
    },

    computed: {
        theme() {
            let resolved;

            // As entry can be status page now, set forceStatusPageTheme to true to use status page theme
            if (this.forceStatusPageTheme) {
                resolved = this.statusPageTheme === "auto" ? this.system : this.statusPageTheme;
            } else if (this.path === "") {
                // Entry no need dark
                resolved = "light";
            } else if (this.path.startsWith("/status-page") || this.path.startsWith("/status")) {
                resolved = this.statusPageTheme === "auto" ? this.system : this.statusPageTheme;
            } else {
                resolved = this.userTheme === "auto" ? this.system : this.userTheme;
            }

            const activePath = this.path || window.location.pathname;
            if (this.isTablet && this.isSlateSurface(activePath)) {
                return resolved === "dark" ? "light" : "dark";
            }

            return resolved;
        },

        isDark() {
            return this.theme === "dark";
        },
    },

    watch: {
        "$route.fullPath"(path) {
            this.path = path;
            this.syncSurfaceMode(path);
        },

        windowWidth() {
            this.syncSurfaceMode(this.path || window.location.pathname);
        },

        userTheme(to, from) {
            localStorage.theme = to;
        },

        styleElapsedTime(to, from) {
            localStorage.styleElapsedTime = to;
        },

        theme(to, from) {
            document.body.classList.remove(from);
            document.body.classList.add(this.theme);
            this.updateThemeColorMeta();
        },

        userHeartbeatBar(to, from) {
            localStorage.heartbeatBarTheme = to;
        },

        heartbeatBarTheme(to, from) {
            document.body.classList.remove(from);
            document.body.classList.add(this.heartbeatBarTheme);
        },
    },

    methods: {
        /**
         * Update the theme color meta tag
         * @returns {void}
         */
        updateThemeColorMeta() {
            if (this.theme === "dark") {
                document.querySelector("#theme-color").setAttribute("content", "#161B22");
            } else {
                document.querySelector("#theme-color").setAttribute("content", "#5cdd8b");
            }
        },

        /**
         * Determine whether a route uses the slate surface mode
         * @param {string} path Route path to inspect
         * @returns {boolean} True when the route maps to the slate surface
         */
        isSlateSurface(path) {
            const segment = String(path || "")
                .split("?")[0]
                .split("/")
                .filter(Boolean)[0];
            return (
                segment === "manage-status-page" ||
                segment === "add-status-page" ||
                segment === "status-page" ||
                segment === "status"
            );
        },

        /**
         * Sync root layout surface attribute with the active top-level route segment
         * @param {string} path Current route path
         * @returns {void}
         */
        syncSurfaceMode(path) {
            const segment = String(path || "")
                .split("?")[0]
                .split("/")
                .filter(Boolean)[0];
            const surfaceMap = {
                settings: "panel",
                "manage-status-page": "slate",
                "add-status-page": "slate",
                "status-page": "slate",
                status: "slate",
            };
            const mode = surfaceMap[segment] || "flow";
            document.documentElement.dataset.surfaceMode = mode;
            document.documentElement.dataset.chromaShift = mode === "slate" && this.isTablet ? "1" : "0";
        },
    },
};
