import WebBluetoothLinkSocket from '../../../src/lib/web-bluetooth-link-socket';
import log from '../../../src/lib/log';

const SERVICE = '00004f0e-1212-efde-1523-785feabcd123';
const CHARACTERISTIC = '00001565-1212-efde-1523-785feabcd123';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const makeCharacteristic = (properties = {}) => {
    const characteristic = new EventTarget();
    Object.assign(characteristic, {
        uuid: CHARACTERISTIC,
        service: {uuid: SERVICE},
        properties: {writeWithoutResponse: true, ...properties},
        value: null,
        writeValueWithResponse: jest.fn(() => Promise.resolve()),
        writeValueWithoutResponse: jest.fn(() => Promise.resolve()),
        readValue: jest.fn(() => Promise.resolve(new DataView(new Uint8Array([7, 8]).buffer))),
        startNotifications: jest.fn(() => Promise.resolve()),
        stopNotifications: jest.fn(() => Promise.resolve())
    });
    return characteristic;
};

const makeDevice = characteristic => {
    const device = new EventTarget();
    const server = {
        getPrimaryService: jest.fn(() => Promise.resolve({
            getCharacteristic: jest.fn(() => Promise.resolve(characteristic))
        }))
    };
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
    return device;
};

describe('WebBluetoothLinkSocket', () => {
    let socket;
    let messages;
    let handlers;
    let characteristic;
    let device;
    let nextId;

    const request = (method, params) => {
        const id = nextId++;
        socket.sendMessage({jsonrpc: '2.0', method, params, id});
        return id;
    };
    const responseTo = id => messages.find(message => message.id === id);
    const notifications = method => messages.filter(message => message.method === method);

    const openSocket = async () => {
        socket.open();
        await flush();
    };
    const connectRobot = async () => {
        await openSocket();
        request('discover', {filters: [{services: ['device']}], optionalServices: [SERVICE]});
        await flush();
        request('connect', {peripheralId: 'robot-1'});
        await flush();
    };

    beforeEach(() => {
        characteristic = makeCharacteristic();
        device = makeDevice(characteristic);
        navigator.bluetooth = {requestDevice: jest.fn(() => Promise.resolve(device))};

        messages = [];
        nextId = 1;
        handlers = {
            onOpen: jest.fn(),
            onClose: jest.fn(),
            onError: jest.fn()
        };
        socket = new WebBluetoothLinkSocket();
        socket.setOnOpen(handlers.onOpen);
        socket.setOnClose(handlers.onClose);
        socket.setOnError(handlers.onError);
        socket.setHandleMessage(message => messages.push(message));
    });

    afterEach(() => {
        delete navigator.bluetooth;
    });

    test('is available only when the browser has Web Bluetooth', () => {
        expect(WebBluetoothLinkSocket.isAvailable()).toBe(true);
        delete navigator.bluetooth;
        expect(WebBluetoothLinkSocket.isAvailable()).toBe(false);
    });

    test('opens asynchronously', async () => {
        socket.open();
        expect(handlers.onOpen).not.toHaveBeenCalled();
        await flush();
        expect(handlers.onOpen).toHaveBeenCalled();
        expect(socket.isOpen()).toBe(true);
    });

    test('discover opens the browser chooser and reports the picked robot', async () => {
        await openSocket();
        const filters = [{services: ['device']}];
        const id = request('discover', {filters, optionalServices: [SERVICE]});
        await flush();

        expect(navigator.bluetooth.requestDevice).toHaveBeenCalledWith({filters, optionalServices: [SERVICE]});
        expect(responseTo(id)).toEqual({jsonrpc: '2.0', id, result: null});
        expect(notifications('userDidPickPeripheral')).toEqual([{
            jsonrpc: '2.0',
            method: 'userDidPickPeripheral',
            params: {peripheralId: 'robot-1', name: 'WeDo Blue'}
        }]);
    });

    test('reports when the user closes the chooser without picking', async () => {
        const notFound = new Error('User cancelled');
        notFound.name = 'NotFoundError';
        navigator.bluetooth.requestDevice = jest.fn(() => Promise.reject(notFound));
        await openSocket();
        request('discover', {filters: []});
        await flush();

        expect(notifications('userDidNotPickPeripheral')).toHaveLength(1);
        expect(handlers.onError).not.toHaveBeenCalled();
    });

    test('reports other chooser failures as socket errors', async () => {
        const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
        const failure = new Error('Bluetooth adapter not available');
        failure.name = 'NotSupportedError';
        navigator.bluetooth.requestDevice = jest.fn(() => Promise.reject(failure));
        await openSocket();
        request('discover', {filters: []});
        await flush();

        expect(handlers.onError).toHaveBeenCalledWith(failure);
        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
    });

    test('connects to the picked robot', async () => {
        await openSocket();
        request('discover', {filters: []});
        await flush();
        const id = request('connect', {peripheralId: 'robot-1'});
        await flush();

        expect(device.gatt.connect).toHaveBeenCalled();
        expect(responseTo(id)).toEqual({jsonrpc: '2.0', id, result: null});
    });

    test('writes base64 messages without response when the characteristic allows it', async () => {
        await connectRobot();
        const id = request('write', {
            serviceId: SERVICE,
            characteristicId: CHARACTERISTIC,
            message: btoa(String.fromCharCode(1, 2, 3)),
            encoding: 'base64'
        });
        await flush();

        const written = characteristic.writeValueWithoutResponse.mock.calls[0][0];
        expect(Array.from(new Uint8Array(written.buffer))).toEqual([1, 2, 3]);
        expect(characteristic.writeValueWithResponse).not.toHaveBeenCalled();
        expect(responseTo(id).result).toBe(3);
    });

    test('writes with response when asked to', async () => {
        await connectRobot();
        request('write', {
            serviceId: SERVICE,
            characteristicId: CHARACTERISTIC,
            message: btoa('A'),
            encoding: 'base64',
            withResponse: true
        });
        await flush();

        expect(characteristic.writeValueWithResponse).toHaveBeenCalled();
    });

    test('runs one GATT operation at a time', async () => {
        await connectRobot();
        let finishFirstWrite;
        characteristic.writeValueWithoutResponse
            .mockImplementationOnce(() => new Promise(resolve => {
                finishFirstWrite = resolve;
            }));
        const params = {serviceId: SERVICE, characteristicId: CHARACTERISTIC, message: btoa('A'), encoding: 'base64'};
        request('write', params);
        request('write', params);
        await flush();
        expect(characteristic.writeValueWithoutResponse).toHaveBeenCalledTimes(1);

        finishFirstWrite();
        await flush();
        expect(characteristic.writeValueWithoutResponse).toHaveBeenCalledTimes(2);
    });

    test('reads values as base64', async () => {
        await connectRobot();
        const id = request('read', {serviceId: SERVICE, characteristicId: CHARACTERISTIC});
        await flush();

        expect(responseTo(id).result).toEqual({message: btoa(String.fromCharCode(7, 8)), encoding: 'base64'});
    });

    test('forwards characteristic notifications', async () => {
        await connectRobot();
        request('startNotifications', {serviceId: SERVICE, characteristicId: CHARACTERISTIC});
        await flush();
        expect(characteristic.startNotifications).toHaveBeenCalled();

        characteristic.value = new DataView(new Uint8Array([5, 6]).buffer);
        characteristic.dispatchEvent(new Event('characteristicvaluechanged'));

        expect(notifications('characteristicDidChange')).toEqual([{
            jsonrpc: '2.0',
            method: 'characteristicDidChange',
            params: {
                serviceId: SERVICE,
                characteristicId: CHARACTERISTIC,
                message: btoa(String.fromCharCode(5, 6)),
                encoding: 'base64'
            }
        }]);
    });

    test('rejects requests it does not support', async () => {
        await openSocket();
        const id = request('getServices', {});
        await flush();

        expect(responseTo(id).error.message).toMatch('getServices');
    });

    test('closes when the robot disconnects', async () => {
        await connectRobot();
        device.gatt.connected = false;
        device.dispatchEvent(new Event('gattserverdisconnected'));

        expect(handlers.onClose).toHaveBeenCalled();
        expect(socket.isOpen()).toBe(false);
    });

    test('disconnects the robot when closed', async () => {
        await connectRobot();
        socket.close();

        expect(device.gatt.disconnect).toHaveBeenCalled();
        expect(socket.isOpen()).toBe(false);
        expect(handlers.onClose).not.toHaveBeenCalled();
    });
});
