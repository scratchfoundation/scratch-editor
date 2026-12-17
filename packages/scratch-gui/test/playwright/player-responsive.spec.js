// @ts-check
const {test, expect} = require('@playwright/test');

test('the player fits its container when the available width changes', async ({page}) => {
    await page.setViewportSize({width: 1024, height: 768});
    await page.goto('player.html');

    const player = page.locator('section').filter({has: page.locator('canvas')});
    const canvas = player.locator('canvas').first();
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveCSS('width', '480px');

    // Constrain the host element without resizing the window, as an embedded player can be.
    await player.evaluate(element => {
        element.parentElement.style.width = '350px';
    });

    await expect(canvas).toHaveCSS('width', '348px');
    await expect(canvas).toHaveCSS('height', '261px');
    await expect.poll(() => player.evaluate(element => element.scrollWidth)).toBe(350);

    await player.evaluate(element => {
        element.parentElement.style.width = '600px';
    });
    await expect(canvas).toHaveCSS('width', '480px');
    await expect(canvas).toHaveCSS('height', '360px');
});
