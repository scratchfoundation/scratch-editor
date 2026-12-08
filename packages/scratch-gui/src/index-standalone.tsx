import React from 'react';
import ReactDOM from 'react-dom';
import GUI from './containers/gui';
import {AppStateProviderHOC} from './lib/app-state-provider-hoc';
import {EditorState} from './lib/editor-state';
import {ReactComponentLike} from 'prop-types';
import {compose} from 'redux';

export {EditorState, type EditorStateParams} from './lib/editor-state';
export {type AccountMenuItem, type AccountMenuOptions} from './lib/account-menu-options';

export {setAppElement} from 'react-modal';
export {setAnalyticsHandler, type AnalyticsEvent, type AnalyticsHandler} from './lib/analytics';

export * from './gui-config';
export * from './exported-reducers';

export * from '@scratch/scratch-storage';

export * from './lib/legacy-backpack-storage';
export {default as LegacyCloudProvider} from './lib/cloud-provider';

export {default as buildDefaultProject} from './lib/default-project';

// TODO: Better typing once ScratchGUI has types

export type GUIProps = any; // ComponentPropsWithoutRef<typeof ScratchGUI>;

export type HigherOrderComponent = (component: ReactComponentLike) => ReactComponentLike;

/**
 * Creates a "root" for the editor to be hosted in.
 * @param {EditorState} state The editor state. Create by new-ing EditorState.
 * @param {HTMLElement} container The container the editor should be hosted under.
 * @param root0
 * @param root0.wrappers
 * @returns {{ render: function(props: GUIProps): void, unmount: function(): void }} The mounted root.
 */
export const createStandaloneRoot = (
    state: EditorState,
    container: HTMLElement,
    {wrappers}: {wrappers?: HigherOrderComponent[]} = {}
) => {
    // note that redux's 'compose' function is just being used as a general utility to make
    // the hierarchy of HOC constructor calls clearer here; it has nothing to do with redux's
    // ability to compose reducers.
    const WrappedGui = compose(
        AppStateProviderHOC,
        ...(wrappers ?? [])
    )(GUI) as ReactComponentLike;

    return {
        render (props: GUIProps) {
            ReactDOM.render(
                <WrappedGui
                    appState={state}
                    {...props}
                />,
                container
            );
        },

        unmount () {
            ReactDOM.unmountComponentAtNode(container);
        }
    };
};
