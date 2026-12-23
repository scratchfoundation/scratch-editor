const WEDO2_ID = 'wedo2';
const SENSORS_ID = 'wedo2Sensors';

const SENSOR_OPCODES = [
    'wedo2_whenDistance',
    'wedo2_whenTilted',
    'wedo2_getDistance',
    'wedo2_isTilted',
    'wedo2_getTiltAngle'
];

/**
 * Split the WeDo 2.0 extension category into a "Motor" category and a "Sensors" category.
 * The blocks keep their `wedo2_` opcodes, so projects and the VM are unaffected. The Motor category keeps the
 * `wedo2` id, which the connection status button and connection modal are keyed on.
 * @param {Array.<object>} categoriesXML - `{id, xml}` for each extension category, from the VM's getBlocksXML.
 * @param {object} names - translated category names.
 * @param {string} names.motor - name for the motor category.
 * @param {string} names.sensors - name for the sensors category.
 * @returns {Array.<object>} the categories, with the WeDo 2.0 category replaced by the two new ones.
 */
const splitWedo2Category = (categoriesXML, names) => {
    const index = categoriesXML.findIndex(category => category.id === WEDO2_ID);
    if (index === -1) return categoriesXML;

    const parser = new DOMParser();
    const serializer = new XMLSerializer();

    const motorDom = parser.parseFromString(categoriesXML[index].xml, 'text/xml');
    const motor = motorDom.documentElement;
    const sensors = motor.cloneNode(true);

    for (const block of Array.from(motor.children)) {
        if (SENSOR_OPCODES.includes(block.getAttribute('type'))) motor.removeChild(block);
    }
    for (const block of Array.from(sensors.children)) {
        if (!SENSOR_OPCODES.includes(block.getAttribute('type'))) sensors.removeChild(block);
    }

    motor.setAttribute('name', names.motor);
    sensors.setAttribute('name', names.sensors);
    sensors.setAttribute('toolboxitemid', SENSORS_ID);
    sensors.removeAttribute('showStatusButton');

    const result = categoriesXML.slice();
    result.splice(index, 1,
        {id: WEDO2_ID, xml: serializer.serializeToString(motor)},
        {id: SENSORS_ID, xml: serializer.serializeToString(sensors)}
    );
    return result;
};

export default splitWedo2Category;
