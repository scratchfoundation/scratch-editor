/**
 * The parent page re-creates the sandbox's import with importJSON, and Paper's
 * deserializer builds an object from any array that starts with a class name.
 * An item's `data` comes straight from the SVG's data-paper-data, so it has to
 * be cleaned before that happens.
 */
import fs from 'fs';
import path from 'path';

import {sanitizePaperJSON} from '../../src/helper/sanitize-paper-json';

const FIXTURE = fs.readFileSync(
    path.resolve(__dirname, '..', 'fixtures', 'paper-data-nested.svg'), 'utf8');

/**
 * Run the fixture through the sandbox's frame script, as the editor does.
 * @returns {Promise<string>} the JSON the frame hands back to the parent.
 */
const sandboxHandoff = async () => {
    const result = await window.onSandboxMessage({svg: FIXTURE});
    return result.paperJSON;
};

beforeEach(() => {
    jest.resetModules();
    global.paper = require('@scratch/paper/dist/paper-core.min.js');
    require('../../src/helper/paper-import.js');
});

afterEach(() => {
    jest.restoreAllMocks();
    delete global.paper;
    delete window.onSandboxMessage;
});

describe('importing the sandbox handoff', () => {
    test('raw handoff builds Rasters from data-paper-data (what the sanitizer guards against)', async () => {
        const handoff = await sandboxHandoff();
        const setSource = jest.spyOn(global.paper.Raster.prototype, 'setSource');

        global.paper.project.clear();
        global.paper.project.activeLayer.importJSON(handoff);

        expect(setSource.mock.calls.map(call => call[0])).toEqual(expect.arrayContaining([
            'https://example.invalid/marker',
            'https://example.invalid/nested'
        ]));
    });

    test('sanitized handoff builds no Rasters and keeps the drawing and scalar data', async () => {
        const handoff = await sandboxHandoff();
        const setSource = jest.spyOn(global.paper.Raster.prototype, 'setSource');

        global.paper.project.clear();
        const item = global.paper.project.activeLayer.importJSON(sanitizePaperJSON(handoff));

        expect(setSource).not.toHaveBeenCalled();
        expect(item.getItems({class: global.paper.Path})).toHaveLength(2);
        const groupData = item.getItems({class: global.paper.Group})
            .map(group => group.data)
            .filter(data => Object.keys(data).length > 0);
        expect(groupData).toEqual([{isPaintingLayer: false}]);
    });
});

describe('sanitizePaperJSON', () => {
    test('accepts a string or parsed JSON', () => {
        const json = ['Group', {data: {id: 'a'}, children: []}];
        expect(sanitizePaperJSON(JSON.stringify(json))).toEqual(json);
        expect(sanitizePaperJSON(json)).toEqual(json);
    });

    test.each([
        ['an array', ['Raster', 'https://example.invalid/x']],
        ['a string', 'Raster'],
        ['a number', 5],
        ['null', null]
    ])('drops data that is %s', (name, data) => {
        expect(sanitizePaperJSON(['Path', {data, closed: true}])).toEqual(['Path', {closed: true}]);
    });

    test('keeps scalar entries and drops nested ones', () => {
        const data = {
            isPaintingLayer: true,
            zoomLevel: 2,
            label: 'cat',
            nothing: null,
            nested: {inner: ['Raster', 'https://example.invalid/x']},
            list: ['#ref']
        };
        expect(sanitizePaperJSON(['Path', {data}])).toEqual(['Path', {data: {
            isPaintingLayer: true,
            zoomLevel: 2,
            label: 'cat',
            nothing: null
        }}]);
    });

    test('cleans data at any depth, including a dictionary', () => {
        const bad = ['Raster', 'https://example.invalid/x'];
        const json = [
            ['dictionary', {'#1': ['SymbolDefinition', ['Group', {data: bad}]]}],
            ['Group', {children: [['CompoundPath', {children: [['Path', {data: {ok: 1, bad}}]]}]]}]
        ];
        expect(sanitizePaperJSON(json)).toEqual([
            ['dictionary', {'#1': ['SymbolDefinition', ['Group', {}]]}],
            ['Group', {children: [['CompoundPath', {children: [['Path', {data: {ok: 1}}]]}]]}]
        ]);
    });
});
