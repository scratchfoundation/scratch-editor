import {getColorsForMode} from './settings/color-mode';

/**
 * Picture versions of the core blocks young WeDo 2.0 coders use most, so they can be read without words.
 * Only the drawing changes: inputs keep their names, so projects and the VM are unaffected.
 */

const iconURI = (body, colour) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${colour}" color="${colour}" ` +
    `stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
)}`;

const HOURGLASS = '<path d="M5 2.5h14M5 21.5h14" stroke-width="2.4"/>' +
    '<path d="M7 2.5v2c0 3 2.5 5 5 7.5c2.5-2.5 5-4.5 5-7.5v-2"/>' +
    '<path d="M7 21.5v-2c0-3 2.5-5 5-7.5c2.5 2.5 5 4.5 5 7.5v2"/>' +
    '<path d="M9.3 7.5h5.4L12 10.2z" fill="currentColor" stroke="none"/>' +
    '<path d="M12 12v4" stroke-width="1.2"/>' +
    '<path d="M8.6 20.3c.3-2 1.6-3.2 3.4-4c1.8.8 3.1 2 3.4 4z" fill="currentColor" stroke="none"/>';
const LOOP = '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" stroke-width="2.4"/>' +
    '<path d="M19.8 3.5v4.2h-4.2" stroke-width="2.4"/>';
const INFINITY = '<path d="M12 12c-2-2.7-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.3 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1.3-6-4z"/>';

/**
 * Replace the word labels of a few core blocks with icons.
 * @param {ScratchBlocks} ScratchBlocks - the scratch-blocks module to redefine the blocks on.
 */
const defineIconBlocks = function (ScratchBlocks) {
    const translate = (id, english) => ScratchBlocks.ScratchMsgs.translate(id, english);

    // Icons drawn here follow the text colour of the active colour mode (white, or black in high contrast).
    // The flag from pathToMedia already comes in a version for each mode.
    const mediaWorkspace = block => block.workspace.options.parentWorkspace ?? block.workspace;
    const textColour = block => getColorsForMode(mediaWorkspace(block).getTheme().name).text;
    const image = (src, alt, size = 28) => ({type: 'field_image', src, width: size, height: size, alt});
    const loopImage = (block, alt) => image(iconURI(LOOP, textColour(block)), alt);

    ScratchBlocks.Blocks.event_whenflagclicked.init = function () {
        this.jsonInit({
            id: 'event_whenflagclicked',
            message0: '%1',
            args0: [
                image(`${mediaWorkspace(this).options.pathToMedia}green-flag.svg`,
                    translate('EVENT_WHENFLAGCLICKED', 'when %1 clicked').replace('%1', 'flag'), 32)
            ],
            extensions: ['colours_event', 'shape_hat']
        });
    };

    ScratchBlocks.Blocks.control_wait.init = function () {
        this.jsonInit({
            id: 'control_wait',
            message0: '%1 %2',
            args0: [
                image(iconURI(HOURGLASS, textColour(this)), translate('CONTROL_WAIT', 'wait %1 seconds')),
                {type: 'input_value', name: 'DURATION'}
            ],
            extensions: ['colours_control', 'shape_statement']
        });
    };

    ScratchBlocks.Blocks.control_repeat.init = function () {
        this.jsonInit({
            id: 'control_repeat',
            message0: '%1 %2',
            message1: '%1', // Statement
            message2: '%1', // Icon
            lastDummyAlign2: 'RIGHT',
            args0: [
                loopImage(this, translate('CONTROL_REPEAT', 'repeat %1')),
                {type: 'input_value', name: 'TIMES'}
            ],
            args1: [{type: 'input_statement', name: 'SUBSTACK'}],
            args2: [{...loopImage(this, '*'), width: 24, height: 24, flip_rtl: true}],
            extensions: ['colours_control', 'shape_statement']
        });
    };

    ScratchBlocks.Blocks.control_forever.init = function () {
        this.jsonInit({
            id: 'control_forever',
            message0: '%1 %2',
            message1: '%1', // Statement
            message2: '%1', // Icon
            lastDummyAlign2: 'RIGHT',
            args0: [
                loopImage(this, translate('CONTROL_FOREVER', 'forever')),
                image(iconURI(INFINITY, textColour(this)), translate('CONTROL_FOREVER', 'forever'))
            ],
            args1: [{type: 'input_statement', name: 'SUBSTACK'}],
            args2: [{...loopImage(this, '*'), width: 24, height: 24, flip_rtl: true}],
            extensions: ['colours_control', 'shape_end']
        });
    };
};

export default defineIconBlocks;
