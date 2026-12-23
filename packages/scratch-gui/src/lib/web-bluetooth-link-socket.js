/**
 * A ScratchLinkSocket that talks to BLE peripherals through the browser's Web Bluetooth API instead of the Scratch
 * Link helper app. It answers the same JSON-RPC requests Scratch Link does, so the VM's BLE class and the extensions
 * built on it work unchanged.
 *
 * Web Bluetooth has no scanning API: discovery opens the browser's device chooser, and the device the user picks
 * is reported with `userDidPickPeripheral`, which makes the connection modal connect to it right away.
 */

import log from './log';

const base64ToDataView = base64 => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new DataView(bytes.buffer);
};

const dataViewToBase64 = dataView => {
    const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
};

class WebBluetoothLinkSocket {
    constructor () {
        this._onOpen = null;
        this._onClose = null;
        this._onError = null;
        this._handleMessage = null;

        this._open = false;
        this._device = null;
        this._server = null;
        this._characteristics = {};
        // Web Bluetooth rejects a GATT operation while another is in progress, so they run one at a time.
        this._gattQueue = Promise.resolve();

        this._handleDisconnected = this._handleDisconnected.bind(this);
        this._handleCharacteristicChanged = this._handleCharacteristicChanged.bind(this);
    }

    static isAvailable () {
        return typeof navigator !== 'undefined' && !!navigator.bluetooth;
    }

    open () {
        if (!(this._onOpen && this._onClose && this._onError && this._handleMessage)) {
            throw new Error('Must set open, close, message and error handlers before calling open on the socket');
        }
        this._open = true;
        // A WebSocket opens asynchronously; match that so callers see the same order of events.
        Promise.resolve().then(() => this._onOpen());
    }

    close () {
        this._open = false;
        if (this._device) {
            this._device.removeEventListener('gattserverdisconnected', this._handleDisconnected);
            if (this._device.gatt.connected) this._device.gatt.disconnect();
        }
        this._device = null;
        this._server = null;
        this._characteristics = {};
    }

    isOpen () {
        return this._open;
    }

    setOnOpen (fn) {
        this._onOpen = fn;
    }

    setOnClose (fn) {
        this._onClose = fn;
    }

    setOnError (fn) {
        this._onError = fn;
    }

    setHandleMessage (fn) {
        this._handleMessage = fn;
    }

    sendMessage (message) {
        // Messages without a method are responses to requests this socket sent; Web Bluetooth needs none of them.
        if (!message.method) return;

        this._handleRequest(message.method, message.params || {}).then(
            result => this._respond(message.id, {result: typeof result === 'undefined' ? null : result}),
            error => this._respond(message.id, {error: {message: error.message || String(error)}})
        );
    }

    _respond (id, body) {
        if (!this._open || id === null || typeof id === 'undefined') return;
        this._handleMessage({jsonrpc: '2.0', id, ...body});
    }

    _notify (method, params) {
        if (!this._open) return;
        this._handleMessage({jsonrpc: '2.0', method, params});
    }

    _handleRequest (method, params) {
        switch (method) {
        case 'discover':
            return this._discover(params);
        case 'connect':
            return this._connect(params);
        case 'write':
            return this._queue(() => this._write(params));
        case 'read':
            return this._queue(() => this._read(params));
        case 'startNotifications':
            return this._queue(() => this._startNotifications(params));
        case 'stopNotifications':
            return this._queue(() => this._stopNotifications(params));
        default:
            return Promise.reject(new Error(`Web Bluetooth does not support the "${method}" request`));
        }
    }

    _queue (operation) {
        const result = this._gattQueue.then(operation);
        this._gattQueue = result.catch(() => {});
        return result;
    }

    _discover ({filters, optionalServices}) {
        // Respond to the request right away, as Scratch Link does; the choice arrives later as a notification.
        navigator.bluetooth.requestDevice({filters, optionalServices})
            .then(device => {
                this._device = device;
                this._notify('userDidPickPeripheral', {
                    peripheralId: device.id,
                    name: device.name
                });
            })
            .catch(error => {
                if (error.name === 'NotFoundError') {
                    // The user closed the chooser, or no matching device was found.
                    this._notify('userDidNotPickPeripheral', {});
                } else {
                    log.warn('WebBluetoothLinkSocket: requestDevice failed', error);
                    this._onError(error);
                }
            });
        return Promise.resolve(null);
    }

    _connect ({peripheralId}) {
        if (!this._device || this._device.id !== peripheralId) {
            return Promise.reject(new Error(`Unknown peripheral ${peripheralId}`));
        }
        this._device.addEventListener('gattserverdisconnected', this._handleDisconnected);
        return this._device.gatt.connect().then(server => {
            this._server = server;
            return null;
        });
    }

    _getCharacteristic (serviceId, characteristicId) {
        if (!this._server) {
            return Promise.reject(new Error('Not connected to a peripheral'));
        }
        const key = `${serviceId}/${characteristicId}`;
        if (!this._characteristics[key]) {
            this._characteristics[key] = this._server.getPrimaryService(serviceId)
                .then(service => service.getCharacteristic(characteristicId))
                .catch(error => {
                    delete this._characteristics[key];
                    throw error;
                });
        }
        return this._characteristics[key];
    }

    _write ({serviceId, characteristicId, message, encoding, withResponse}) {
        const value = encoding === 'base64' ?
            base64ToDataView(message) :
            new DataView(new TextEncoder().encode(message).buffer);
        return this._getCharacteristic(serviceId, characteristicId).then(characteristic => {
            const useResponse = typeof withResponse === 'boolean' ?
                withResponse :
                !characteristic.properties.writeWithoutResponse;
            return useResponse ?
                characteristic.writeValueWithResponse(value) :
                characteristic.writeValueWithoutResponse(value);
        })
            .then(() => value.byteLength);
    }

    _read ({serviceId, characteristicId, startNotifications}) {
        return this._getCharacteristic(serviceId, characteristicId).then(characteristic => {
            const notifications = startNotifications ?
                this._startNotificationsOn(characteristic) :
                Promise.resolve();
            return notifications
                .then(() => characteristic.readValue())
                .then(value => ({message: dataViewToBase64(value), encoding: 'base64'}));
        });
    }

    _startNotifications ({serviceId, characteristicId}) {
        return this._getCharacteristic(serviceId, characteristicId)
            .then(characteristic => this._startNotificationsOn(characteristic))
            .then(() => null);
    }

    _startNotificationsOn (characteristic) {
        characteristic.removeEventListener('characteristicvaluechanged', this._handleCharacteristicChanged);
        characteristic.addEventListener('characteristicvaluechanged', this._handleCharacteristicChanged);
        return characteristic.startNotifications();
    }

    _stopNotifications ({serviceId, characteristicId}) {
        return this._getCharacteristic(serviceId, characteristicId).then(characteristic => {
            characteristic.removeEventListener('characteristicvaluechanged', this._handleCharacteristicChanged);
            return characteristic.stopNotifications();
        })
            .then(() => null);
    }

    _handleCharacteristicChanged (event) {
        const characteristic = event.target;
        this._notify('characteristicDidChange', {
            serviceId: characteristic.service.uuid,
            characteristicId: characteristic.uuid,
            message: dataViewToBase64(characteristic.value),
            encoding: 'base64'
        });
    }

    _handleDisconnected () {
        if (!this._open) return;
        this.close();
        this._onClose();
    }
}

export default WebBluetoothLinkSocket;
