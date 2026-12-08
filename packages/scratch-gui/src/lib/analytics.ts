import type {AnalyticsEvent, GUIConfig} from '../gui-config';

type WindowWithDataLayer = Window & {dataLayer?: unknown[]};

// Pushes the event onto the GTM data layer. This uses the GTM snippets directly because
// `react-gtm-module` doesn't support GTM environments (GTM_ENV_AUTH).
const pushToDataLayer = ({category, action, label}: AnalyticsEvent) => {
    const globals = window as WindowWithDataLayer;
    globals.dataLayer = globals.dataLayer || [];
    globals.dataLayer.push({event: category, action, label});
};

/**
 * Get the function the GUI calls to report analytics events.
 * @param {GUIConfig} config The GUI config.
 * @returns {(event: AnalyticsEvent) => void} The config's `onAnalyticsEvent`, or `pushToDataLayer` if it has none.
 */
export const getAnalyticsEventHandler = (config: GUIConfig) =>
    config.onAnalyticsEvent ?? pushToDataLayer;
