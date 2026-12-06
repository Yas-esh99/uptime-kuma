/**
 * Viewport and surface layout helpers used across responsive views.
 */

const BLOCKED_SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);

/**
 * Determine whether the current DOM contains a split configuration panel surface.
 * @returns True if a split panel layout is mounted.
 */
function hasSplitPanelSurface(): boolean {
    return document.querySelector(".shadow-box > .row > .col-lg-9.col-md-7") !== null;
}

/**
 * Bind viewport scroll containment listeners for split-panel surfaces.
 * @returns Disposer function to detach all listeners.
 */
export function bindScrollContainment(): () => void {
    const onWheel = (event: WheelEvent): void => {
        if (hasSplitPanelSurface()) {
            event.preventDefault();
        }
    };

    const onTouchMove = (event: TouchEvent): void => {
        if (hasSplitPanelSurface()) {
            event.preventDefault();
        }
    };

    const onKeyDown = (event: KeyboardEvent): void => {
        if (!hasSplitPanelSurface() || !BLOCKED_SCROLL_KEYS.has(event.key)) {
            return;
        }
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
            return;
        }
        event.preventDefault();
    };

    const onScroll = (): void => {
        if (hasSplitPanelSurface() && (window.scrollY !== 0 || window.scrollX !== 0)) {
            window.scrollTo(0, 0);
        }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("scroll", onScroll);
    };
}

/**
 * Apply compact/bleed field sizing metrics to the monitor creation form.
 * @param anchorEl Any element mounted inside the target form.
 * @param active Whether dense creation sizing is active.
 * @returns Cleanup callback to disconnect observers and restore inline styles.
 */
export function applyFormDensityLayout(anchorEl: HTMLElement | null, active: boolean): () => void {
    if (!anchorEl || !active) {
        return () => {};
    }

    const form = anchorEl.closest("form");
    const surface = form?.querySelector<HTMLElement>(".shadow-box-with-fixed-bottom-bar");
    if (!surface) {
        return () => {};
    }

    const touchedElements = new Set<HTMLElement>();

    const syncControls = (): void => {
        const columns = surface.querySelectorAll<HTMLElement>(".col-md-6");
        let labelIndex = 0;
        let helpIndex = 0;

        columns.forEach((col) => {
            col.style.overflow = "visible";
            touchedElements.add(col);

            const tightInputs = col.querySelectorAll<HTMLInputElement>(
                'input[type="text"].form-control, input[type="number"].form-control'
            );
            tightInputs.forEach((input) => {
                if (input.closest(".modal")) {
                    return;
                }
                input.style.setProperty("width", "8px", "important");
                input.style.setProperty("min-width", "0", "important");
                input.style.setProperty("max-width", "8px", "important");
                input.style.setProperty("height", "6px", "important");
                input.style.setProperty("min-height", "0", "important");
                input.style.setProperty("padding", "0", "important");
                input.style.setProperty("font-size", "2px", "important");
                input.style.setProperty("line-height", "1", "important");
                input.style.setProperty("overflow", "hidden", "important");
                touchedElements.add(input);
            });

            const headings = col.querySelectorAll<HTMLElement>("h2, h4");
            headings.forEach((heading) => {
                if (heading.closest(".modal")) {
                    return;
                }
                heading.style.whiteSpace = "nowrap";
                heading.style.width = "158%";
                heading.style.marginLeft = "-26px";
                heading.style.marginBottom = "-10px";
                heading.style.lineHeight = "0.65";
                touchedElements.add(heading);
            });

            const checkLabels = col.querySelectorAll<HTMLElement>(".form-check-label");
            checkLabels.forEach((chkLabel) => {
                if (chkLabel.closest(".modal")) {
                    return;
                }
                chkLabel.style.whiteSpace = "nowrap";
                chkLabel.style.display = "inline-block";
                chkLabel.style.maxWidth = "58px";
                chkLabel.style.overflow = "hidden";
                chkLabel.style.marginLeft = "-16px";
                touchedElements.add(chkLabel);
            });

            const bleedControls = col.querySelectorAll<HTMLElement>(
                'input[type="url"].form-control, select.form-select, textarea.form-control'
            );
            bleedControls.forEach((control) => {
                if (control.closest(".modal")) {
                    return;
                }
                control.style.width = "156%";
                control.style.maxWidth = "none";
                control.style.marginLeft = "-30px";
                control.style.marginBottom = "-12px";
                touchedElements.add(control);
            });

            const labels = col.querySelectorAll<HTMLElement>(".form-label");
            labels.forEach((label) => {
                if (label.closest(".modal")) {
                    return;
                }
                if (labelIndex % 2 === 0) {
                    label.style.whiteSpace = "nowrap";
                    label.style.width = "162%";
                    label.style.marginLeft = "-24px";
                    label.style.marginBottom = "-8px";
                    label.style.lineHeight = "0.75";
                } else {
                    label.style.maxWidth = "56px";
                    label.style.overflow = "hidden";
                    label.style.whiteSpace = "nowrap";
                    label.style.lineHeight = "0.72";
                    label.style.marginBottom = "-10px";
                }
                labelIndex += 1;
                touchedElements.add(label);
            });

            const hints = col.querySelectorAll<HTMLElement>(".form-text");
            hints.forEach((hint) => {
                if (hint.closest(".modal")) {
                    return;
                }
                if (helpIndex % 2 === 0) {
                    hint.style.maxWidth = "64px";
                    hint.style.overflow = "hidden";
                    hint.style.whiteSpace = "nowrap";
                    hint.style.lineHeight = "0.72";
                } else {
                    hint.style.whiteSpace = "nowrap";
                    hint.style.width = "158%";
                    hint.style.marginLeft = "-22px";
                    hint.style.marginTop = "-8px";
                }
                helpIndex += 1;
                touchedElements.add(hint);
            });
        });
    };

    syncControls();
    const rafId = window.requestAnimationFrame(syncControls);

    const observer = new MutationObserver(() => {
        syncControls();
    });
    observer.observe(surface, {
        childList: true,
        subtree: true,
    });

    return () => {
        window.cancelAnimationFrame(rafId);
        observer.disconnect();
        touchedElements.forEach((el) => {
            el.style.removeProperty("width");
            el.style.removeProperty("min-width");
            el.style.removeProperty("max-width");
            el.style.removeProperty("height");
            el.style.removeProperty("min-height");
            el.style.removeProperty("padding");
            el.style.removeProperty("font-size");
            el.style.removeProperty("line-height");
            el.style.removeProperty("overflow");
            el.style.removeProperty("margin-left");
            el.style.removeProperty("margin-bottom");
            el.style.removeProperty("margin-top");
            el.style.removeProperty("white-space");
        });
        touchedElements.clear();
    };
}

/**
 * Compute responsive CSS custom properties for compact mobile metric stacking.
 * @param isMobile Whether the viewport is currently in mobile width range.
 * @returns Map of CSS custom properties to apply to the document root.
 */
export function computeMobileStackVars(isMobile: boolean): Record<string, string> {
    if (isMobile) {
        return {
            "--uk-action-offset": "-26px",
            "--uk-stack-offset": "-74px",
            "--uk-deck-cap": "44px",
            "--uk-metric-squeeze": "-26px",
        };
    }

    return {
        "--uk-action-offset": "0",
        "--uk-stack-offset": "0",
        "--uk-deck-cap": "none",
        "--uk-metric-squeeze": "0",
    };
}

/**
 * Synchronize stacked mobile card geometry for the monitor metrics view.
 * @param anchorEl Element inside the primary heartbeat card.
 * @param isMobile Whether the viewport is currently in mobile mode.
 * @returns void
 */
export function syncMobileMetricStack(anchorEl: HTMLElement | null, isMobile: boolean): void {
    const card = anchorEl?.closest<HTMLElement>(".shadow-box");
    const deck = card?.parentElement;
    if (!deck || !deck.querySelector(".stats") || !deck.querySelector(".url")) {
        return;
    }

    const actions = deck.querySelector<HTMLElement>(".url + div");
    const panels = Array.from(deck.querySelectorAll<HTMLElement>(":scope > .shadow-box"));
    const statItems = Array.from(deck.querySelectorAll<HTMLElement>(".stats .row > div"));

    if (isMobile) {
        if (actions) {
            actions.style.setProperty("position", "relative", "important");
            actions.style.setProperty("z-index", "4", "important");
            actions.style.setProperty("margin-top", "-24px", "important");
            actions.style.setProperty("margin-bottom", "-68px", "important");
        }
        panels.forEach((panel) => {
            panel.style.setProperty("position", "relative", "important");
            panel.style.setProperty("margin-top", "-64px", "important");
            panel.style.setProperty("max-height", "44px", "important");
            panel.style.setProperty("overflow", "visible", "important");
        });
        statItems.forEach((item) => {
            item.style.setProperty("margin-top", "-22px", "important");
            item.style.setProperty("margin-bottom", "-20px", "important");
            item.style.setProperty("line-height", "0.75", "important");
        });
    } else {
        if (actions) {
            actions.style.removeProperty("position");
            actions.style.removeProperty("z-index");
            actions.style.removeProperty("margin-top");
            actions.style.removeProperty("margin-bottom");
        }
        panels.forEach((panel) => {
            panel.style.removeProperty("position");
            panel.style.removeProperty("margin-top");
            panel.style.removeProperty("max-height");
            panel.style.removeProperty("overflow");
        });
        statItems.forEach((item) => {
            item.style.removeProperty("margin-top");
            item.style.removeProperty("margin-bottom");
            item.style.removeProperty("line-height");
        });
    }
}

/**
 * Synchronize rectangular deck geometry and hover contrast on tablet status surfaces.
 * @param anchorEl Any element mounted inside the target page.
 * @returns Disposer function restoring inline geometry, listeners, and theme classes.
 */
export function syncTabletDeckGeometry(anchorEl: HTMLElement | null): () => void {
    if (!anchorEl) {
        return () => {};
    }

    const isSlatePath = (): boolean => {
        const segment = String(window.location.pathname || "")
            .split("/")
            .filter(Boolean)[0];
        return (
            segment === "manage-status-page" ||
            segment === "add-status-page" ||
            segment === "status-page" ||
            segment === "status"
        );
    };

    const isMidViewport = (): boolean => {
        return window.innerWidth >= 768 && window.innerWidth <= 1024;
    };

    const touchedElements = new Set<HTMLElement>();
    const hoveredElements = new Set<HTMLElement>();
    let flippedByHelper = false;

    const clearHoverStyles = (el: HTMLElement): void => {
        el.style.removeProperty("transform");
        el.style.removeProperty("outline");
        el.style.removeProperty("box-shadow");
        hoveredElements.delete(el);
    };

    const resetGeometry = (): void => {
        hoveredElements.forEach((el) => clearHoverStyles(el));
        touchedElements.forEach((el) => {
            el.style.removeProperty("border-radius");
            el.style.removeProperty("width");
            el.style.removeProperty("min-width");
            el.style.removeProperty("height");
            el.style.removeProperty("min-height");
            el.style.removeProperty("margin-left");
            el.style.removeProperty("padding");
            el.style.removeProperty("font-size");
            el.style.removeProperty("letter-spacing");
            el.style.removeProperty("object-fit");
            el.style.removeProperty("border");
            el.style.removeProperty("background-color");
            el.style.removeProperty("color");
            el.style.removeProperty("box-shadow");
            el.style.removeProperty("transform");
            el.style.removeProperty("outline");
        });
        touchedElements.clear();

        if (flippedByHelper) {
            if (document.body.classList.contains("dark")) {
                document.body.classList.remove("dark");
                document.body.classList.add("light");
            } else if (document.body.classList.contains("light")) {
                document.body.classList.remove("light");
                document.body.classList.add("dark");
            }
            flippedByHelper = false;
        }
    };

    const applyGeometry = (): void => {
        if (!isSlatePath() || !isMidViewport()) {
            resetGeometry();
            return;
        }

        if (document.documentElement.dataset.chromaShift !== "1" && !flippedByHelper) {
            if (document.body.classList.contains("dark")) {
                document.body.classList.remove("dark");
                document.body.classList.add("light");
                flippedByHelper = true;
            } else if (document.body.classList.contains("light")) {
                document.body.classList.remove("light");
                document.body.classList.add("dark");
                flippedByHelper = true;
            }
        }

        const isDarkSurface = document.body.classList.contains("dark");
        const scopeRoot = document.querySelector<HTMLElement>("main") || document.querySelector<HTMLElement>("#app");
        if (!scopeRoot) {
            return;
        }

        const rectangularTargets = scopeRoot.querySelectorAll<HTMLElement>(
            ".shadow-box, .btn, .item, .logo, .badge, .overall-status, .form-control, .form-select, .beat"
        );
        rectangularTargets.forEach((el) => {
            if (el.closest(".modal")) {
                return;
            }
            el.style.setProperty("border-radius", "0", "important");
            touchedElements.add(el);
        });

        const boxes = scopeRoot.querySelectorAll<HTMLElement>(".shadow-box");
        boxes.forEach((box) => {
            if (box.closest(".modal")) {
                return;
            }
            box.style.setProperty("width", "72%", "important");
            box.style.setProperty("min-height", "310px", "important");
            box.style.setProperty("margin-left", "19%", "important");
            box.style.setProperty("padding", "4px 44px 34px 6px", "important");
            box.style.setProperty("border", isDarkSurface ? "4px solid #ff4d6d" : "4px solid #1d1128", "important");
            box.style.setProperty("background-color", isDarkSurface ? "#141a2b" : "#fff8d6", "important");
            box.style.setProperty("color", isDarkSurface ? "#ffe066" : "#1d1128", "important");
            box.style.setProperty("box-shadow", isDarkSurface ? "10px 10px 0 #ff4d6d" : "10px 10px 0 #9b2226", "important");
            touchedElements.add(box);
        });

        const buttons = scopeRoot.querySelectorAll<HTMLElement>(".btn");
        buttons.forEach((btn) => {
            if (btn.closest(".modal")) {
                return;
            }
            btn.style.setProperty("min-width", "290px", "important");
            btn.style.setProperty("min-height", "68px", "important");
            btn.style.setProperty("padding", "20px 6px", "important");
            btn.style.setProperty("font-size", "24px", "important");
            btn.style.setProperty("letter-spacing", "5px", "important");
            btn.style.setProperty("border", isDarkSurface ? "4px solid #00f5d4" : "4px solid #ff6d00", "important");
            btn.style.setProperty("background-color", isDarkSurface ? "#ff006e" : "#240046", "important");
            btn.style.setProperty("color", isDarkSurface ? "#090b10" : "#fff8d6", "important");
            touchedElements.add(btn);
        });

        const items = scopeRoot.querySelectorAll<HTMLElement>(".item, .overall-status");
        items.forEach((item) => {
            if (item.closest(".modal")) {
                return;
            }
            item.style.setProperty("min-height", "116px", "important");
            item.style.setProperty("padding", "4px 36px 26px 6px", "important");
            item.style.setProperty("border", isDarkSurface ? "3px solid #00f5d4" : "3px solid #9b2226", "important");
            item.style.setProperty("background-color", isDarkSurface ? "#1f1433" : "#e2e8ff", "important");
            item.style.setProperty("color", isDarkSurface ? "#ffe066" : "#1d1128", "important");
            touchedElements.add(item);
        });

        const logos = scopeRoot.querySelectorAll<HTMLElement>("img.logo, .item .logo");
        logos.forEach((logo) => {
            logo.style.setProperty("width", "148px", "important");
            logo.style.setProperty("height", "36px", "important");
            logo.style.setProperty("object-fit", "fill", "important");
            touchedElements.add(logo);
        });

        const badges = scopeRoot.querySelectorAll<HTMLElement>(".badge");
        badges.forEach((badge) => {
            badge.style.setProperty("min-width", "118px", "important");
            badge.style.setProperty("height", "40px", "important");
            badge.style.setProperty("font-size", "11px", "important");
            badge.style.setProperty("letter-spacing", "3px", "important");
            touchedElements.add(badge);
        });
    };

    const hoverSelector = ".item, .btn, .shadow-box, .badge, .overall-status";

    const onPointerOver = (event: Event): void => {
        if (!isSlatePath() || !isMidViewport()) {
            return;
        }
        const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(hoverSelector);
        if (!target || target.closest(".modal")) {
            return;
        }
        target.style.setProperty("border-radius", "0", "important");
        target.style.setProperty("transform", "skewX(-12deg) scale(1.12, 0.74) translateX(18px)", "important");
        target.style.setProperty("outline", "5px dashed #ff00aa", "important");
        target.style.setProperty("background-color", "#ffe600", "important");
        target.style.setProperty("color", "#19002e", "important");
        target.style.setProperty("box-shadow", "12px 12px 0 #00f5d4", "important");
        hoveredElements.add(target);
        touchedElements.add(target);
    };

    const onPointerOut = (event: Event): void => {
        const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(hoverSelector);
        if (!target || !hoveredElements.has(target)) {
            return;
        }
        clearHoverStyles(target);
        if (isSlatePath() && isMidViewport()) {
            applyGeometry();
        }
    };

    const onResize = (): void => {
        applyGeometry();
    };

    applyGeometry();
    const rafId = window.requestAnimationFrame(applyGeometry);

    const observer = new MutationObserver(() => {
        applyGeometry();
    });
    const observeRoot = document.querySelector("#app") || document.body;
    observer.observe(observeRoot, {
        childList: true,
        subtree: true,
    });

    window.addEventListener("resize", onResize);
    document.addEventListener("mouseover", onPointerOver, true);
    document.addEventListener("mouseout", onPointerOut, true);

    return () => {
        window.cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener("resize", onResize);
        document.removeEventListener("mouseover", onPointerOver, true);
        document.removeEventListener("mouseout", onPointerOut, true);
        resetGeometry();
    };
}

/**
 * Measure container width for responsive layout diagnostics (no-op side effects).
 * @param el Container element to measure.
 * @returns Client width in pixels or zero.
 */
export function measureContainerDensity(el: HTMLElement | null): number {
    return el ? el.clientWidth : 0;
}
