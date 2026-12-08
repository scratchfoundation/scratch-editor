import bindAll from 'lodash.bindall';
import {connect} from 'react-redux';
import PropTypes from 'prop-types';
import React from 'react';

import {
    activateDeck,
    closeCards,
    shrinkExpandCards,
    nextStep,
    prevStep,
    dragCard,
    startDrag,
    endDrag
} from '../reducers/cards';

import {
    openTipsLibrary
} from '../reducers/modals';

import CardsComponent from '../components/cards/cards.jsx';
import {loadImageData} from '../lib/libraries/decks/translate-image.js';
import {PLATFORM} from '../lib/platform.js';
import {getAnalyticsEventHandler} from '../lib/analytics';

class Cards extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleNextStep'
        ]);
    }
    componentDidMount () {
        if (this.props.locale !== 'en') {
            loadImageData(this.props.locale, this.props.platform);
        }
    }
    componentDidUpdate (prevProps) {
        if (this.props.locale !== prevProps.locale) {
            loadImageData(this.props.locale, this.props.platform);
        }
    }
    handleNextStep () {
        if (this.props.activeDeckId !== null) {
            this.props.onAnalyticsEvent({
                category: 'how-to',
                action: 'next step',
                label: `${this.props.activeDeckId} - ${this.props.step}`
            });
        }
        this.props.onNextStep();
    }
    render () {
        const props = {
            ...this.props,
            onNextStep: this.handleNextStep,
            // Assume user is offline and don't attempt to
            // download and show videos
            showVideos: this.props.platform !== PLATFORM.DESKTOP &&
                this.props.platform !== PLATFORM.ANDROID
        };
        return (
            <CardsComponent {...props} />
        );
    }
}

Cards.propTypes = {
    activeDeckId: PropTypes.string,
    locale: PropTypes.string.isRequired,
    onAnalyticsEvent: PropTypes.func.isRequired,
    onNextStep: PropTypes.func.isRequired,
    platform: PropTypes.oneOf(Object.keys(PLATFORM)),
    step: PropTypes.number.isRequired
};

const mapStateToProps = state => ({
    visible: state.scratchGui.cards.visible,
    content: state.scratchGui.cards.content,
    activeDeckId: state.scratchGui.cards.activeDeckId,
    step: state.scratchGui.cards.step,
    expanded: state.scratchGui.cards.expanded,
    x: state.scratchGui.cards.x,
    y: state.scratchGui.cards.y,
    isRtl: state.locales.isRtl,
    locale: state.locales.locale,
    dragging: state.scratchGui.cards.dragging,
    platform: state.scratchGui.platform.platform,
    onAnalyticsEvent: getAnalyticsEventHandler(state.scratchGui.config)
});

const mapDispatchToProps = dispatch => ({
    onActivateDeckFactory: id => () => dispatch(activateDeck(id)),
    onShowAll: () => {
        dispatch(openTipsLibrary());
        dispatch(closeCards());
    },
    onCloseCards: () => dispatch(closeCards()),
    onShrinkExpandCards: () => dispatch(shrinkExpandCards()),
    onNextStep: () => dispatch(nextStep()),
    onPrevStep: () => dispatch(prevStep()),
    onDrag: (e_, data) => dispatch(dragCard(data.x, data.y)),
    onStartDrag: () => dispatch(startDrag()),
    onEndDrag: () => dispatch(endDrag())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(Cards);
