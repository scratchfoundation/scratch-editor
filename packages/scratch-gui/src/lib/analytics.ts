import type {AnalyticsEvent, GUIConfig} from '../gui-config';
import log from './log.js';

type AnalyticsEventHandler = (event: AnalyticsEvent) => void;

interface StateWithConfig {
    scratchGui: {config: GUIConfig};
}

type WindowWithDataLayer = Window & {dataLayer?: unknown[]};

// Pushes the event onto the GTM data layer. This uses the GTM snippets directly because
// `react-gtm-module` doesn't support GTM environments (GTM_ENV_AUTH).
const pushToDataLayer: AnalyticsEventHandler = ({category, action, label}) => {
    const globals = window as WindowWithDataLayer;
    globals.dataLayer = globals.dataLayer || [];
    globals.dataLayer.push({event: category, action, label});
};

// Keeps an error in the host's handler from breaking the GUI code that reported the event.
const guard = (handler: AnalyticsEventHandler): AnalyticsEventHandler => event => {
    try {
        handler(event);
    } catch (error) {
        log.warn('GUIConfig.onAnalyticsEvent threw while handling an analytics event', event, error);
    }
};

// Cached so `mapStateToProps` gets the same function every time and doesn't re-render.
const guardedHandlers = new WeakMap<AnalyticsEventHandler, AnalyticsEventHandler>();

/**
 * Select the function the GUI calls to report analytics events.
 * @param {StateWithConfig} state The Redux state.
 * @returns {AnalyticsEventHandler} The config's `onAnalyticsEvent`, guarded against errors, or `pushToDataLayer`.
 */
export const selectAnalyticsEventHandler = (state: StateWithConfig) => {
    const {onAnalyticsEvent} = state.scratchGui.config;
    if (!onAnalyticsEvent) return pushToDataLayer;
    if (!guardedHandlers.has(onAnalyticsEvent)) {
        guardedHandlers.set(onAnalyticsEvent, guard(onAnalyticsEvent));
    }
    return guardedHandlers.get(onAnalyticsEvent)!;
};
