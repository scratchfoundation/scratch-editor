import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage} from 'react-intl';

import bluetoothIcon from '../connection-modal/icons/bluetooth-white.svg';
import styles from './robot-connect-button.css';

const RobotConnectButton = ({connected, onClick}) => (
    <button
        className={classNames(styles.robotConnectButton, {
            [styles.connected]: connected
        })}
        onClick={onClick}
    >
        <img
            className={styles.icon}
            draggable={false}
            src={bluetoothIcon}
        />
        {connected ? (
            <FormattedMessage
                defaultMessage="Robot Connected"
                description="Label on the menu bar button when the WeDo robot is connected"
                id="gui.robotConnectButton.connected"
            />
        ) : (
            <FormattedMessage
                defaultMessage="Connect Robot"
                description="Label on the menu bar button that starts connecting to the WeDo robot"
                id="gui.robotConnectButton.connect"
            />
        )}
    </button>
);

RobotConnectButton.propTypes = {
    connected: PropTypes.bool.isRequired,
    onClick: PropTypes.func.isRequired
};

export default RobotConnectButton;
