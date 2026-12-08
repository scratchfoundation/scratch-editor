jest.mock('../../../src/lib/libraries/decks/index.jsx', () => ({
    foo: {urlId: 'one'}
}));

import React from 'react';
import {render} from '@testing-library/react';
import configureStore from 'redux-mock-store';
import {Provider} from 'react-redux';

import QueryParserHOC from '../../../src/lib/query-parser-hoc.jsx';
import {legacyConfig} from '../../../src/legacy-config';

describe('QueryParserHOC', () => {
    const mockStore = configureStore();
    const Component = () => <div />;
    const WrappedComponent = QueryParserHOC(Component);
    let onAnalyticsEvent;
    let store;

    const renderAtUrl = search => {
        window.history.pushState({}, '', `/${search}`);
        render(
            <Provider store={store}>
                <WrappedComponent />
            </Provider>
        );
    };

    beforeEach(() => {
        onAnalyticsEvent = jest.fn();
        store = mockStore({
            scratchGui: {
                config: {...legacyConfig, onAnalyticsEvent}
            }
        });
    });

    afterEach(() => {
        window.history.pushState({}, '', '/');
    });

    test('sends an analytics event when a tutorial is loaded from the URL', () => {
        renderAtUrl('?tutorial=one');

        expect(onAnalyticsEvent).toHaveBeenCalledWith({
            category: 'how-to',
            action: 'load from url',
            label: 'foo'
        });
    });

    test('does not send an analytics event when all tutorials are requested', () => {
        renderAtUrl('?tutorial=all');

        expect(onAnalyticsEvent).not.toHaveBeenCalled();
    });

    test('does not send an analytics event for an unknown tutorial', () => {
        renderAtUrl('?tutorial=two');

        expect(onAnalyticsEvent).not.toHaveBeenCalled();
    });
});
