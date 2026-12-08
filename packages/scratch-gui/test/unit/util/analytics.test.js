import {getAnalyticsEventHandler} from '../../../src/lib/analytics';
import {legacyConfig} from '../../../src/legacy-config';

describe('getAnalyticsEventHandler', () => {
    beforeEach(() => {
        delete window.dataLayer;
    });

    test('pushes events to window.dataLayer when the config has no onAnalyticsEvent', () => {
        const onAnalyticsEvent = getAnalyticsEventHandler(legacyConfig);

        onAnalyticsEvent({category: 'extensions', action: 'added', label: 'pen'});

        expect(window.dataLayer).toEqual([
            {event: 'extensions', action: 'added', label: 'pen'}
        ]);
    });

    test('returns the config\'s onAnalyticsEvent', () => {
        const onAnalyticsEvent = jest.fn();

        expect(getAnalyticsEventHandler({...legacyConfig, onAnalyticsEvent})).toBe(onAnalyticsEvent);
    });
});
