import { expect, test, type Page } from '@playwright/test';
import path from 'path';

declare global {
    interface Window {
        loadScripts: (
            urls: string[],
            waitForDependencies?: boolean
        ) => Promise<void>;
    }
}

test.beforeEach(async ({ page }) => {
    await page.route('**/loader.js', (route) =>
        route.fulfill({
            contentType: 'text/javascript',
            path: path.resolve(
                __dirname,
                '../../../h5p-webcomponents/build/es2015/dom-utils.js'
            )
        })
    );
    await page.route('**/script-test', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<script type="module">
                import { addScripts } from '/loader.js';
                window.loadScripts = (urls, waitForDependencies) => addScripts(urls, document.head, waitForDependencies);
            </script>`
        })
    );
    await page.goto('/script-test');
});

function mount(page: Page, scripts: string[]) {
    return page.evaluate(async (urls) => {
        try {
            await window.loadScripts(urls);
            return 'loaded';
        } catch (error) {
            return error instanceof Error ? error.message : error.type;
        }
    }, scripts);
}

test('requires a reload after a later script ran without its dependency', async ({
    page
}) => {
    let available = false;
    let widgetRequests = 0;
    await page.route('**/core.js', (route) =>
        route.fulfill({
            status: available ? 200 : 503,
            contentType: 'text/javascript',
            body: available ? "document.body.dataset.core = 'ready'" : ''
        })
    );
    await page.route('**/widget.js', (route) => {
        widgetRequests++;
        return route.fulfill({
            contentType: 'text/javascript',
            body: `customElements.define('h5p-test-widget', class extends HTMLElement {});
                   document.body.dataset.widget = document.body.dataset.core || 'missing';`
        });
    });

    const scripts = ['/core.js', '/widget.js'];
    const [first, second] = await Promise.all([
        mount(page, scripts),
        mount(page, scripts)
    ]);
    expect(first).toBe('error');
    expect(second).toMatch(/reload/i);
    await expect(page.locator('body')).toHaveAttribute(
        'data-widget',
        'missing'
    );

    available = true;
    expect(await mount(page, ['/core.js'])).toBe('loaded');
    expect(await mount(page, ['/widget.js'])).toMatch(/reload/i);
    expect(widgetRequests).toBe(1);

    await page.reload();
    expect(await mount(page, scripts)).toBe('loaded');
    await expect(page.locator('body')).toHaveAttribute('data-widget', 'ready');
    expect(widgetRequests).toBe(2);
});

test('retries a failed final script without reexecuting its successful prerequisite', async ({
    page
}) => {
    let coreRequests = 0;
    let widgetRequests = 0;
    await page.route('**/core.js', (route) => {
        coreRequests++;
        return route.fulfill({
            contentType: 'text/javascript',
            body: "document.body.dataset.core = 'ready'"
        });
    });
    await page.route('**/widget.js', (route) => {
        widgetRequests++;
        return route.fulfill({
            status: widgetRequests === 1 ? 503 : 200,
            contentType: 'text/javascript',
            body: 'document.body.dataset.widget = document.body.dataset.core'
        });
    });

    const scripts = ['/core.js', '/widget.js'];
    expect(await mount(page, scripts)).toBe('error');
    expect(await mount(page, scripts)).toBe('loaded');
    await expect(page.locator('body')).toHaveAttribute('data-widget', 'ready');
    expect(coreRequests).toBe(1);
    expect(widgetRequests).toBe(2);
});

test('keeps editor widgets from running before a failed dependency is restored', async ({
    page
}) => {
    let available = false;
    await page.route('**/file-widget.js', (route) =>
        route.fulfill({
            status: available ? 200 : 503,
            contentType: 'text/javascript',
            body: available ? 'window.FileWidget = class {}' : ''
        })
    );
    await page.route('**/image-widget.js', (route) =>
        route.fulfill({
            contentType: 'text/javascript',
            body: `window.imageExecutions = (window.imageExecutions || 0) + 1;
                   window.ImageWidget = class extends window.FileWidget {};`
        })
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const loadEditor = () =>
        page.evaluate(async () => {
            try {
                await window.loadScripts(
                    ['/file-widget.js', '/image-widget.js'],
                    true
                );
                return 'loaded';
            } catch (error) {
                return error instanceof Event ? error.type : String(error);
            }
        });

    expect(await loadEditor()).toBe('error');
    available = true;
    expect(await loadEditor()).toBe('loaded');
    expect(await page.evaluate(() => (window as any).imageExecutions)).toBe(1);
    expect(errors).toEqual([]);
});
