import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import VM from '@scratch/scratch-vm';
import {connect} from 'react-redux';

import RobotConnectButtonComponent from '../components/robot-connect-button/robot-connect-button.jsx';
import {openConnectionModal} from '../reducers/modals';
import {setConnectionModalExtensionId} from '../reducers/connection-modal';

const EXTENSION_ID = 'wedo2';

class RobotConnectButton extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClick',
            'handleConnectionChange'
        ]);
        this.state = {
            connected: props.vm.getPeripheralIsConnected(EXTENSION_ID)
        };
    }
    componentDidMount () {
        this.props.vm.addListener('PERIPHERAL_CONNECTED', this.handleConnectionChange);
        this.props.vm.addListener('PERIPHERAL_DISCONNECTED', this.handleConnectionChange);
    }
    componentWillUnmount () {
        this.props.vm.removeListener('PERIPHERAL_CONNECTED', this.handleConnectionChange);
        this.props.vm.removeListener('PERIPHERAL_DISCONNECTED', this.handleConnectionChange);
    }
    handleConnectionChange () {
        this.setState({connected: this.props.vm.getPeripheralIsConnected(EXTENSION_ID)});
    }
    handleClick () {
        this.props.onOpenConnectionModal(EXTENSION_ID);
    }
    render () {
        return (
            <RobotConnectButtonComponent
                connected={this.state.connected}
                onClick={this.handleClick}
            />
        );
    }
}

RobotConnectButton.propTypes = {
    onOpenConnectionModal: PropTypes.func.isRequired,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => ({
    vm: state.scratchGui.vm
});

const mapDispatchToProps = dispatch => ({
    onOpenConnectionModal: id => {
        dispatch(setConnectionModalExtensionId(id));
        dispatch(openConnectionModal());
    }
});

export default connect(mapStateToProps, mapDispatchToProps)(RobotConnectButton);
