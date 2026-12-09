import {getAnalyticsEventHandler} from '../../../src/lib/analytics';
import {legacyConfig} from '../../../src/legacy-config';
import log from '../../../src/lib/log.js';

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

    test('sends events to the config\'s onAnalyticsEvent instead of window.dataLayer', () => {
        const onAnalyticsEvent = jest.fn();
        const event = {category: 'extensions', action: 'added', label: 'pen'};

        getAnalyticsEventHandler({...legacyConfig, onAnalyticsEvent})(event);

        expect(onAnalyticsEvent).toHaveBeenCalledWith(event);
        expect(window.dataLayer).toBeUndefined();
    });

    test('returns the same function each time for the same onAnalyticsEvent', () => {
        const config = {...legacyConfig, onAnalyticsEvent: jest.fn()};

        expect(getAnalyticsEventHandler(config)).toBe(getAnalyticsEventHandler(config));
    });

    test('logs a warning instead of throwing when onAnalyticsEvent throws', () => {
        const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
        const error = new Error('tracker failed');
        const event = {category: 'extensions', action: 'added', label: 'pen'};
        const onAnalyticsEvent = getAnalyticsEventHandler({
            ...legacyConfig,
            onAnalyticsEvent: () => {
                throw error;
            }
        });

        expect(() => onAnalyticsEvent(event)).not.toThrow();
        expect(warn).toHaveBeenCalledWith(expect.any(String), event, error);

        warn.mockRestore();
    });
});
