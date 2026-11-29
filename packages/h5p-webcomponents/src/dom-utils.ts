/**
 * Minimal async mutex used to serialize addScripts() calls. Replaces the
 * await-lock package, which dropped CommonJS/UMD support in v3 and can't be
 * consumed by this package's UMD build target.
 */
export class AsyncLock {
    private queue: Promise<void> = Promise.resolve();

    public async acquireAsync(): Promise<() => void> {
        let release: () => void;
        const previous = this.queue;
        this.queue = new Promise((res) => {
            release = res;
        });
        await previous;
        return release;
    }
}

const lock = new AsyncLock();

/**
 * Adds JavaScript file references to the DOM of the target element. If the
 * script was already added to the target element, it is not added a second
 * time. Scripts execute in list order. Retrying a failed fetch is safe, but
 * reusing a script that may have run without a dependency requires a reload.
 * @param scripts a list URLS to JavaScript files
 * @param target the element to which the scripts should be added.
 * @returns ignore the return value
 */
export async function addScripts(
    scripts: string[],
    target: HTMLElement
): Promise<any> {
    // We need to lock this function to avoid it being started nearly
    // simultaneously. This can happen if several instances of the web component
    // are added to the DOM at the same time. This can lead to situations in
    // which the second run finds scripts that were already added to the DOM,
    // but aren't parsed by the browser. The addScripts promise the resolves at
    // a time when not all scripts have been fully loaded. This means that the
    // global H5P objects and functions are not available yet, even though they
    // should be.
    const release = await lock.acquireAsync();
    try {
        const missing = new Set(scripts);
        for (const tag of Array.from(target.getElementsByTagName('script'))) {
            if (!missing.has(tag.dataset.h5pSrc)) {
                continue;
            }
            if (tag.dataset.h5pRequiresReload) {
                throw new Error(
                    'An H5P script may have run without a dependency. Reload the page to load the scripts in order.'
                );
            }
            missing.delete(tag.dataset.h5pSrc);
        }

        const tags = Array.from(missing, (url) => {
            const tag = document.createElement('script');
            tag.src = url;
            // Keep the original URL; tag.src resolves relative URLs.
            tag.dataset.h5pSrc = url;
            tag.async = false;
            tag.defer = true;
            return tag;
        });

        const loads = tags.map(
            (tag, index) =>
                new Promise<void>((resolve, reject) => {
                    tag.onload = () => {
                        tag.onerror = null;
                        resolve();
                    };
                    tag.onerror = (event) => {
                        // A failed fetch never executed and can be retried.
                        tag.remove();
                        // Later scripts may still execute after the error.
                        // Replaying them could register their globals twice.
                        for (const later of tags.slice(index + 1)) {
                            later.dataset.h5pRequiresReload = 'true';
                        }
                        reject(event);
                    };
                    target.appendChild(tag);
                })
        );
        await Promise.all(loads);
    } finally {
        release();
    }
}

/**
 * Adds links to CSS files to the DOM of the target element. If a stylesheet was
 * already added to the target element, it is not added a second time.
 * @param styles a list of URLs to stylesheets to add
 * @param target the element to which the scripts should be added
 * @param addFontsToHead if true, @font-face rules found in the loaded
 * stylesheets will also be duplicated and added to the head of the document.
 * This is necessary to load fonts that should be displayed inside the shadow
 * DOM.
 */
export function addStylesheets(styles: string[], target: HTMLElement): void {
    const existingTargetStylesheets = Array.from(
        target.getElementsByTagName('link')
    ).map((el) => el.dataset.h5pHref);

    for (const styleUrl of styles) {
        // Only add stylesheets once
        if (existingTargetStylesheets.some((h5pHref) => h5pHref === styleUrl)) {
            continue;
        }
        const stylesheet = document.createElement('link');
        // We store the original href in the data-h5p-attribute as the browser
        // internally adds the protocol and hostname to the href attribute.
        stylesheet.dataset.h5pHref = styleUrl;
        stylesheet.rel = 'stylesheet';
        stylesheet.href = styleUrl;
        stylesheet.type = 'text/css';
        target.appendChild(stylesheet);
    }
}
