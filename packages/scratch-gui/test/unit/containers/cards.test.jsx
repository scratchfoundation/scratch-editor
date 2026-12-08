jest.mock('../../../src/components/cards/cards.jsx', () => jest.fn(() => null));

import React from 'react';
import {render} from '@testing-library/react';
import configureStore from 'redux-mock-store';
import {Provider} from 'react-redux';

import CardsContainer from '../../../src/containers/cards.jsx';
import CardsComponent from '../../../src/components/cards/cards.jsx';
import {legacyConfig} from '../../../src/legacy-config';
import {nextStep} from '../../../src/reducers/cards';

describe('Cards container', () => {
    const mockStore = configureStore();
    let onAnalyticsEvent;

    const renderWithDeck = activeDeckId => {
        const store = mockStore({
            locales: {isRtl: false, locale: 'en'},
            scratchGui: {
                cards: {
                    visible: true,
                    content: {},
                    activeDeckId,
                    step: 2,
                    expanded: true,
                    x: 0,
                    y: 0,
                    dragging: false
                },
                config: {...legacyConfig, onAnalyticsEvent},
                platform: {platform: null}
            }
        });
        render(
            <Provider store={store}>
                <CardsContainer />
            </Provider>
        );
        const {onNextStep} = CardsComponent.mock.calls.at(-1)[0];
        onNextStep();
        return store;
    };

    beforeEach(() => {
        onAnalyticsEvent = jest.fn();
        CardsComponent.mockClear();
    });

    test('sends an analytics event and goes to the next step', () => {
        const store = renderWithDeck('foo');

        expect(onAnalyticsEvent).toHaveBeenCalledWith({
            category: 'how-to',
            action: 'next step',
            label: 'foo - 2'
        });
        expect(store.getActions()).toEqual([nextStep()]);
    });

    test('does not send an analytics event without an active deck', () => {
        const store = renderWithDeck(null);

        expect(onAnalyticsEvent).not.toHaveBeenCalled();
        expect(store.getActions()).toEqual([nextStep()]);
    });
});
