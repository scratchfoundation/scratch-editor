import splitWedo2Category from '../../../src/lib/split-wedo2-category';

const names = {motor: 'Motor', sensors: 'Sensors'};

const wedo2XML = '<category name="WeDo 2.0" toolboxitemid="wedo2" showStatusButton="true" ' +
    'colour="#0FBD8C" secondaryColour="#0DA57A" iconURI="icon">' +
    '<block type="wedo2_motorOnFor"><value name="DURATION"><shadow type="math_number">' +
    '<field name="NUM">1</field></shadow></value></block>' +
    '<block type="wedo2_setLightHue"></block>' +
    '<block type="wedo2_whenDistance"></block>' +
    '<block type="wedo2_getDistance"></block>' +
    '<block type="wedo2_isTilted"></block>' +
    '</category>';

const parse = xml => new DOMParser().parseFromString(xml, 'text/xml').documentElement;
const blockTypes = element => Array.from(element.children).map(block => block.getAttribute('type'));

describe('splitWedo2Category', () => {
    test('leaves categories alone when WeDo 2.0 is not loaded', () => {
        const categories = [{id: 'pen', xml: '<category name="Pen"></category>'}];
        expect(splitWedo2Category(categories, names)).toBe(categories);
    });

    test('replaces the WeDo 2.0 category with Motor and Sensors in place', () => {
        const result = splitWedo2Category([
            {id: 'pen', xml: '<category name="Pen"></category>'},
            {id: 'wedo2', xml: wedo2XML},
            {id: 'music', xml: '<category name="Music"></category>'}
        ], names);

        expect(result.map(category => category.id)).toEqual(['pen', 'wedo2', 'wedo2Sensors', 'music']);

        const motor = parse(result[1].xml);
        expect(motor.getAttribute('name')).toBe('Motor');
        expect(motor.getAttribute('toolboxitemid')).toBe('wedo2');
        expect(motor.getAttribute('showStatusButton')).toBe('true');
        expect(motor.getAttribute('iconURI')).toBe('icon');
        expect(blockTypes(motor)).toEqual(['wedo2_motorOnFor', 'wedo2_setLightHue']);
        expect(motor.querySelector('field[name="NUM"]').textContent).toBe('1');

        const sensors = parse(result[2].xml);
        expect(sensors.getAttribute('name')).toBe('Sensors');
        expect(sensors.getAttribute('toolboxitemid')).toBe('wedo2Sensors');
        expect(sensors.hasAttribute('showStatusButton')).toBe(false);
        expect(sensors.getAttribute('colour')).toBe('#0FBD8C');
        expect(blockTypes(sensors)).toEqual(['wedo2_whenDistance', 'wedo2_getDistance', 'wedo2_isTilted']);
    });
});
