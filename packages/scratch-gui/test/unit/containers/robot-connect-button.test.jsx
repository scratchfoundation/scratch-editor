import React from 'react';
import {act, fireEvent} from '@testing-library/react';
import configureStore from 'redux-mock-store';
import {Provider} from 'react-redux';
import VM from '@scratch/scratch-vm';

import {renderWithIntl} from '../../helpers/intl-helpers.jsx';
import RobotConnectButton from '../../../src/containers/robot-connect-button.jsx';

describe('RobotConnectButton', () => {
    let vm;
    let store;

    const render = () => renderWithIntl(
        <Provider store={store}>
            <RobotConnectButton />
        </Provider>
    );

    beforeEach(() => {
        vm = new VM();
        store = configureStore()({scratchGui: {vm}});
    });

    test('asks to connect when the robot is not connected', () => {
        vm.getPeripheralIsConnected = jest.fn(() => false);
        const {getByRole} = render();
        expect(getByRole('button').textContent).toBe('Connect Robot');
    });

    test('opens the WeDo 2.0 connection modal when clicked', () => {
        vm.getPeripheralIsConnected = jest.fn(() => false);
        const {getByRole} = render();
        fireEvent.click(getByRole('button'));
        expect(store.getActions()).toEqual([
            {type: 'scratch-gui/connection-modal/setId', extensionId: 'wedo2'},
            {type: 'scratch-gui/modals/OPEN_MODAL', modal: 'connectionModal'}
        ]);
    });

    test('shows the connected state when the robot connects and disconnects', () => {
        let connected = false;
        vm.getPeripheralIsConnected = jest.fn(id => id === 'wedo2' && connected);
        const {getByRole} = render();

        connected = true;
        act(() => vm.emit('PERIPHERAL_CONNECTED'));
        expect(getByRole('button').textContent).toBe('Robot Connected');

        connected = false;
        act(() => vm.emit('PERIPHERAL_DISCONNECTED'));
        expect(getByRole('button').textContent).toBe('Connect Robot');
    });
});
