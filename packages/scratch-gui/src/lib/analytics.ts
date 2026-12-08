export interface AnalyticsEvent {
    category: string;
    action?: string;
    label?: string;
}

export type AnalyticsHandler = (event: AnalyticsEvent) => void;

type WindowWithDataLayer = Window & {dataLayer?: unknown[]};

/**
 * Push the event onto the GTM data layer. This uses the GTM snippets directly because
 * `react-gtm-module` doesn't support GTM environments (GTM_ENV_AUTH).
 * @param {AnalyticsEvent} event The event to send.
 */
const pushToDataLayer = ({category, action, label}: AnalyticsEvent) => {
    const globals = window as WindowWithDataLayer;
    globals.dataLayer = globals.dataLayer || [];
    globals.dataLayer.push({event: category, action, label});
};

let handler: AnalyticsHandler = pushToDataLayer;

/**
 * Choose how the GUI sends analytics events. By default, they are pushed to `window.dataLayer`.
 * @param {AnalyticsHandler} newHandler Receives every analytics event.
 */
export const setAnalyticsHandler = (newHandler: AnalyticsHandler) => {
    handler = newHandler;
};

export default {
    event: (event: AnalyticsEvent) => handler(event)
};
