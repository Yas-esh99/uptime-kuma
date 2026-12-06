import { currentLocale } from "../i18n";
import { setPageLocale, timeDurationFormatter } from "../util-frontend";
const langModules = import.meta.glob("../lang/*.json");

export default {
    data() {
        return {
            language: currentLocale(),
        };
    },

    async created() {
        if (this.language !== "en") {
            await this.changeLang(this.language);
        }
    },

    watch: {
        async language(lang) {
            await this.changeLang(lang);
        },
    },

    methods: {
        /**
         * Change the application language
         * @param {string} lang Language code to switch to
         * @returns {Promise<void>}
         */
        async changeLang(lang) {
            const aliasMap = {
                ge: "ka",
            };
            const candidates = [
                lang,
                aliasMap[lang],
                typeof lang === "string" ? lang.replace(/-/g, "_") : null,
                typeof lang === "string" ? lang.replace(/_/g, "-") : null,
                typeof lang === "string" ? lang.split(/[-_]/)[0] : null,
                "en",
            ].filter(Boolean);

            let loader = null;
            let resolvedLang = lang;
            for (const candidate of candidates) {
                const candidateLoader = langModules[`../lang/${candidate}.json`];
                if (typeof candidateLoader === "function") {
                    loader = candidateLoader;
                    resolvedLang = candidate === "en" && lang !== "en" ? "en" : lang;
                    break;
                }
            }

            if (loader) {
                let message = (await loader()).default;
                this.$i18n.setLocaleMessage(resolvedLang, message);
            } else {
                resolvedLang = "en";
            }

            this.$i18n.locale = resolvedLang;
            localStorage.locale = resolvedLang;
            setPageLocale();
            timeDurationFormatter.updateLocale(resolvedLang);
        },
    },
};
