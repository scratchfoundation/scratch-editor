import VM from '@scratch/scratch-vm';
import WebBluetoothLinkSocket from '../../../src/lib/web-bluetooth-link-socket';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('WeDo 2.0 over Web Bluetooth', () => {
    let vm;
    let device;

    beforeEach(async () => {
        const characteristic = new EventTarget();
        Object.assign(characteristic, {
            uuid: 'characteristic',
            service: {uuid: 'service'},
            properties: {writeWithoutResponse: true},
            writeValueWithoutResponse: jest.fn(() => Promise.resolve()),
            readValue: jest.fn(() => Promise.resolve(new DataView(new ArrayBuffer(1)))),
            startNotifications: jest.fn(() => Promise.resolve())
        });
        const server = {
            getPrimaryService: () => Promise.resolve({getCharacteristic: () => Promise.resolve(characteristic)})
        };
        device = new EventTarget();
        Object.assign(device, {
            id: 'robot-1',
            name: 'WeDo Blue',
            gatt: {
                connected: false,
                connect: jest.fn(() => {
                    device.gatt.connected = true;
                    return Promise.resolve(server);
                }),
                disconnect: jest.fn(() => {
                    device.gatt.connected = false;
                })
            }
        });
        navigator.bluetooth = {requestDevice: jest.fn(() => Promise.resolve(device))};

        vm = new VM();
        vm.configureScratchLinkSocketFactory(() => new WebBluetoothLinkSocket());
        await vm.extensionManager.loadExtensionURL('wedo2');
    });

    afterEach(() => {
        vm.disconnectPeripheral('wedo2');
        delete navigator.bluetooth;
    });

    test('connects to the robot picked in the browser chooser, then reports when it drops', async () => {
        const picked = jest.fn();
        vm.on('USER_PICKED_PERIPHERAL', picked);
        vm.scanForPeripheral('wedo2');
        await flush();

        expect(navigator.bluetooth.requestDevice).toHaveBeenCalledWith(expect.objectContaining({
            filters: [{services: ['00001523-1212-efde-1523-785feabcd123']}],
            optionalServices: ['00004f0e-1212-efde-1523-785feabcd123']
        }));
        expect(picked).toHaveBeenCalledWith({'robot-1': {peripheralId: 'robot-1', name: 'WeDo Blue'}});

        const connected = jest.fn();
        vm.on('PERIPHERAL_CONNECTED', connected);
        vm.connectPeripheral('wedo2', 'robot-1');
        await flush();
        expect(connected).toHaveBeenCalled();
        expect(vm.getPeripheralIsConnected('wedo2')).toBe(true);

        const lost = jest.fn();
        vm.on('PERIPHERAL_CONNECTION_LOST_ERROR', lost);
        device.gatt.connected = false;
        device.dispatchEvent(new Event('gattserverdisconnected'));
        expect(lost).toHaveBeenCalled();
        expect(vm.getPeripheralIsConnected('wedo2')).toBe(false);
    });
});
