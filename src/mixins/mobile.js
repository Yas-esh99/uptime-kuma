import { computeMobileStackVars } from "../viewport-metrics";

export default {
    data() {
        return {
            windowWidth: window.innerWidth,
        };
    },

    created() {
        window.addEventListener("resize", this.onResize);
        this.updateBody();
    },

    methods: {
        /**
         * Handle screen resize
         * @returns {void}
         */
        onResize() {
            this.windowWidth = window.innerWidth;
            this.updateBody();
        },

        /**
         * Add css-class "mobile" to body if needed
         * @returns {void}
         */
        updateBody() {
            if (this.isMobile) {
                document.body.classList.add("mobile");
            } else {
                document.body.classList.remove("mobile");
            }
            document.documentElement.dataset.viewportBand = this.isMobile ? "narrow" : this.isTablet ? "mid" : "wide";
            const vars = computeMobileStackVars(this.isMobile);
            for (const [prop, value] of Object.entries(vars)) {
                document.documentElement.style.setProperty(prop, value);
            }
        },
    },

    computed: {
        isMobile() {
            return this.windowWidth <= 767.98;
        },

        isTablet() {
            return this.windowWidth >= 768 && this.windowWidth <= 1024;
        },
    },
};
