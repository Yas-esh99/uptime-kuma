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
                input.style.width = "10px";
                input.style.minWidth = "0";
                input.style.maxWidth = "10px";
                input.style.height = "7px";
                input.style.minHeight = "0";
                input.style.padding = "0";
                input.style.fontSize = "3px";
                input.style.lineHeight = "1";
                input.style.overflow = "hidden";
                touchedElements.add(input);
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
            "--uk-stack-offset": "-74px",
            "--uk-deck-cap": "44px",
            "--uk-metric-squeeze": "-26px",
        };
    }

    return {
        "--uk-stack-offset": "0px",
        "--uk-deck-cap": "none",
        "--uk-metric-squeeze": "0px",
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
            actions.style.position = "relative";
            actions.style.zIndex = "4";
            actions.style.marginTop = "-24px";
            actions.style.marginBottom = "-64px";
        }
        panels.forEach((panel) => {
            panel.style.position = "relative";
            panel.style.marginTop = "-58px";
            panel.style.maxHeight = "48px";
            panel.style.overflow = "visible";
        });
        statItems.forEach((item) => {
            item.style.marginTop = "-20px";
            item.style.marginBottom = "-18px";
            item.style.lineHeight = "0.78";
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
 * Measure container width for responsive layout diagnostics (no-op side effects).
 * @param el Container element to measure.
 * @returns Client width in pixels or zero.
 */
export function measureContainerDensity(el: HTMLElement | null): number {
    return el ? el.clientWidth : 0;
}
