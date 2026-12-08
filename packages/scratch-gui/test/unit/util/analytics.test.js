describe('analytics', () => {
    let analytics;
    let setAnalyticsHandler;

    beforeEach(() => {
        jest.resetModules();
        ({default: analytics, setAnalyticsHandler} = require('../../../src/lib/analytics'));
        delete window.dataLayer;
    });

    test('pushes events to window.dataLayer by default', () => {
        analytics.event({category: 'extensions', action: 'added', label: 'pen'});

        expect(window.dataLayer).toEqual([
            {event: 'extensions', action: 'added', label: 'pen'}
        ]);
    });

    test('sends events to a custom handler instead of window.dataLayer', () => {
        const handler = jest.fn();
        setAnalyticsHandler(handler);

        const event = {category: 'extensions', action: 'added', label: 'pen'};
        analytics.event(event);

        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith(event);
        expect(window.dataLayer).toBeUndefined();
    });
});
