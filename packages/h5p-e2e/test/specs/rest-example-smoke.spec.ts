import type { H5PEditorComponent } from '@lumieducation/h5p-webcomponents';
import { test, expect, seedRestExampleLibrary } from '../fixtures';
import { test as scriptFailureTest } from '@playwright/test';
import RestExampleAppPage from '../pages/RestExampleAppPage';

test('keeps the editor height while its frame has an opaque origin', async ({
    page
}) => {
    await page.goto('/');
    const measurements = await page.evaluate(async () => {
        await customElements.whenDefined('h5p-editor');
        const editor = document.createElement(
            'h5p-editor'
        ) as H5PEditorComponent;
        document.body.append(editor);
        const frame = document.createElement('iframe');
        frame.className = 'h5p-editor-iframe';
        editor.append(frame);

        async function resize(height: number, opaque: boolean) {
            if (opaque) {
                frame.sandbox.add('allow-scripts');
            } else {
                frame.removeAttribute('sandbox');
            }
            const loaded = new Promise<void>((resolve) => {
                frame.addEventListener('load', () => resolve(), { once: true });
            });
            frame.srcdoc = `<body style="margin: 0; height: ${height}px"></body>`;
            await loaded;
            editor.resize();
            return [frame.style.height, frame.contentDocument !== null];
        }

        return [
            await resize(240, false),
            await resize(360, true),
            await resize(480, false)
        ];
    });
    expect(measurements).toEqual([
        ['240px', true],
        ['240px', false],
        ['480px', true]
    ]);
});

test('shows a load error when the editor endpoint returns a null model', async ({
    page
}) => {
    const app = new RestExampleAppPage(page);
    await page.route('**/h5p/*/edit', (route) =>
        route.fulfill({ contentType: 'application/json', body: 'null' })
    );
    await app.goto();
    await app.loginAs('Teacher 1');
    await app.createNewContent();

    await expect(app.newContentItem().locator('h5p-editor')).toContainText(
        'Error loading H5P content from server: No editor model was returned.'
    );
});

scriptFailureTest(
    'shows reload guidance when an editor script cannot load',
    async ({ page }) => {
        const app = new RestExampleAppPage(page);
        await page.route('**/login', (route) =>
            route.fulfill({ json: { name: 'Test teacher' } })
        );
        await page.route('**/h5p', (route) => route.fulfill({ json: [] }));
        await page.route('**/h5p/*/edit', (route) =>
            route.fulfill({
                json: { integration: {}, scripts: ['/unavailable-editor.js'] }
            })
        );
        await page.route('**/unavailable-editor.js', (route) =>
            route.fulfill({
                status: 503,
                contentType: 'text/javascript',
                body: ''
            })
        );

        await app.goto();
        await app.loginAs('Teacher 1');
        const failedScript = page.evaluate(
            () =>
                new Promise<string>((resolve) =>
                    window.addEventListener(
                        'unhandledrejection',
                        ({ reason }) =>
                            resolve(new URL(reason.target.src).pathname),
                        { once: true }
                    )
                )
        );
        await app.createNewContent();
        expect(await failedScript).toBe('/unavailable-editor.js');

        await expect(
            app.newContentItem().locator('h5p-editor').getByRole('alert')
        ).toHaveText(
            'The H5P editor scripts could not be loaded. Reload the page to try again.'
        );
    }
);

/**
 * Smoke-tests `packages/h5p-rest-example-server` +
 * `packages/h5p-rest-example-client`. This is deliberately a shallow smoke
 * test - logs in, creates one piece of content through the web components,
 * plays it, deletes it - since the deep content-type/editor/player coverage
 * already lives in the `packages/h5p-examples` specs and exercises the same
 * underlying H5P core JS.
 *
 * Runs against the `rest-example` Playwright project, which starts its own
 * pair of servers (the REST example server on port 8082, the Vite client on
 * its default port 3000) instead of `packages/h5p-examples` - see
 * `playwright.config.ts`.
 *
 * The REST example server has no state-reset fixture of its own (unlike
 * `packages/h5p-examples`, see `test/fixtures/reset.ts`) - adding one for a
 * single smoke test would be more machinery than it's worth. Instead, the
 * created content's title includes a per-run timestamp, so the test
 * locates and asserts against *its own* list item even if content from a
 * previous (or failed) run is still present.
 */
test.describe('REST example smoke test', () => {
    const title = `E2E REST smoke ${Date.now()}`;

    test.beforeAll(async ({ request }) => {
        await seedRestExampleLibrary(request, 'H5P.Blanks');
    });

    test('opens the new-content picker when the host parser tolerates absent input', async ({
        page
    }) => {
        await page.addInitScript(() => {
            const parse = JSON.parse;
            JSON.parse = (text, reviver) =>
                text === undefined ? undefined : parse(text, reviver);
        });
        const app = new RestExampleAppPage(page);
        await app.goto();
        await app.loginAs('Teacher 1');
        await app.createNewContent();
        await expect(
            app
                .editorFrame(app.newContentItem())
                .getByText('Fill in the Blanks', {
                    exact: true
                })
                .first()
        ).toBeVisible();
    });

    test('logs in, creates Fill in the Blanks content, plays it, and deletes it', async ({
        page
    }) => {
        const app = new RestExampleAppPage(page);
        await app.goto();
        await app.loginAs('Teacher 1');

        await app.createNewContent();
        const item = app.newContentItem();

        await app.chooseContentType(item, 'Fill in the Blanks');
        await app
            .editorFrame(item)
            .locator('.field-name-text .ckeditor')
            .waitFor({ state: 'visible' });

        await app.openMetadata(item);
        await app.setTitle(item, title);
        await app.saveMetadata(item);

        await app.fillRichText(
            item,
            '.field-name-text .ckeditor',
            'Fill in the missing word.'
        );
        await app.fillRichText(
            item,
            '.field.list.importance-high .ckeditor',
            'The capital of Norway is *Oslo*.'
        );

        await app.save(item);

        await app.play(item);
        await expect(app.content(item)).toBeVisible();
        await expect(
            app.playerFrame(item).getByText('The capital of Norway is')
        ).toBeVisible();

        await app.closePlayer(item);
        await app.delete(item);
        await expect(page.getByText(title)).toHaveCount(0);
    });
});
