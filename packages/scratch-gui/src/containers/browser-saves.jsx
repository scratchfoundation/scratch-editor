import classNames from 'classnames';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {defineMessages, FormattedMessage, useIntl} from 'react-intl';
import {useDispatch, useSelector, useStore} from 'react-redux';
import PropTypes from 'prop-types';

import BrowserSavesModal from '../components/browser-saves/browser-saves-modal.jsx';
import menuBarStyles from '../components/menu-bar/menu-bar.css';
import fileIcon from '../components/menu-bar/icon--file.svg';

import {
    createSlot,
    deleteSlot,
    getSlot,
    listSlots,
    loadSettings,
    renameSlot,
    saveSlotData,
    setBrowserSaveHandler,
    storeSettings
} from '../lib/browser-saves';
import log from '../lib/log';
import sharedMessages from '../lib/shared-messages';
import {showAlertWithTimeout, showStandardAlert} from '../reducers/alerts';
import {setProjectUnchanged} from '../reducers/project-changed';
import {getIsShowingProject} from '../reducers/project-state';

const messages = defineMessages({
    menuLabel: {
        id: 'gui.browserSaves.menuLabel',
        defaultMessage: 'Saves',
        description: 'Menu bar button that opens the browser saves dialog'
    },
    defaultSlotName: {
        id: 'gui.browserSaves.defaultSlotName',
        defaultMessage: 'Slot {number}',
        description: 'Default name for a new browser save slot'
    }
});

const DEFAULT_PROJECT_TITLE = 'Scratch Project';

const getSuggestedName = (intl, slots) => {
    const names = new Set(slots.map(slot => slot.name));
    let number = slots.length + 1;
    while (names.has(intl.formatMessage(messages.defaultSlotName, {number}))) {
        number++;
    }
    return intl.formatMessage(messages.defaultSlotName, {number});
};

/**
 * Menu bar entry and dialog for saving projects into named slots in this browser.
 * Once a slot is selected, every save (File > Save now, Ctrl+S, autosave) writes to it.
 * @param {object} props - component props
 * @param {function(File): void} props.onLoadProjectFile - loads a project file into the editor
 * @returns {React.ReactElement} the menu bar button and, when open, the dialog
 */
const BrowserSaves = ({onLoadProjectFile}) => {
    const intl = useIntl();
    const dispatch = useDispatch();
    const store = useStore();
    const vm = useSelector(state => state.scratchGui.vm);
    const isRtl = useSelector(state => state.locales.isRtl);

    const [isOpen, setIsOpen] = useState(false);
    const [slots, setSlots] = useState([]);
    const [settings, setSettings] = useState(loadSettings);
    const settingsRef = useRef(settings);
    const isSavingRef = useRef(false);

    const updateSettings = useCallback(patch => {
        const next = {...settingsRef.current, ...patch};
        settingsRef.current = next;
        storeSettings(next);
        setSettings(next);
    }, []);

    const refreshSlots = useCallback(async () => {
        try {
            const list = await listSlots();
            setSlots(list);
            const {activeSlotId} = settingsRef.current;
            if (activeSlotId && !list.some(slot => slot.id === activeSlotId)) {
                updateSettings({activeSlotId: null});
            }
        } catch (error) {
            log.error(error);
        }
    }, [updateSettings]);

    useEffect(() => {
        refreshSlots();
    }, [refreshSlots]);

    // Serializes the project, hands the result to `write`, and reports progress through the
    // editor's standard save alerts. Skipped while a save is running or a project is loading.
    const runSave = useCallback(async write => {
        const getLoadingState = () => store.getState().scratchGui.projectState.loadingState;
        if (isSavingRef.current || !getIsShowingProject(getLoadingState())) return;
        isSavingRef.current = true;
        dispatch(showStandardAlert('saving'));
        try {
            const data = await vm.saveProjectSb3();
            await write(data, store.getState().scratchGui.projectTitle || DEFAULT_PROJECT_TITLE);
            dispatch(setProjectUnchanged());
            showAlertWithTimeout(dispatch, 'saveSuccess');
            await refreshSlots();
        } catch (error) {
            log.error(error);
            dispatch(showStandardAlert('browserSavingError'));
        } finally {
            isSavingRef.current = false;
        }
    }, [dispatch, refreshSlots, store, vm]);

    const saveToSlot = useCallback(slotId => runSave(
        (data, title) => saveSlotData(slotId, {title, data})
    ), [runSave]);

    const handleCreate = useCallback(name => runSave(async (data, title) => {
        const slot = await createSlot({name, title, data});
        updateSettings({activeSlotId: slot.id});
    }), [runSave, updateSettings]);

    const handleSaveNow = useCallback(() => {
        const {activeSlotId} = settingsRef.current;
        if (activeSlotId) {
            saveToSlot(activeSlotId);
        } else {
            setIsOpen(true);
        }
    }, [saveToSlot]);

    useEffect(() => {
        setBrowserSaveHandler(handleSaveNow);
        return () => setBrowserSaveHandler(null);
    }, [handleSaveNow]);

    const autosaveSlotId = settings.autosaveEnabled ? settings.activeSlotId : null;
    useEffect(() => {
        if (!autosaveSlotId) return;
        const timerId = setInterval(() => {
            if (store.getState().scratchGui.projectChanged) {
                saveToSlot(autosaveSlotId);
            }
        }, settings.autosaveSecs * 1000);
        return () => clearInterval(timerId);
    }, [autosaveSlotId, settings.autosaveSecs, saveToSlot, store]);

    const handleLoad = useCallback(async slotId => {
        const {projectChanged, projectState} = store.getState().scratchGui;
        if (!getIsShowingProject(projectState.loadingState)) return;
        if (projectChanged && !confirm( // eslint-disable-line no-alert
            intl.formatMessage(sharedMessages.replaceProjectWarning)
        )) {
            return;
        }
        try {
            const slot = await getSlot(slotId);
            if (!slot) {
                log.warn(`handleLoad: browser save slot ${slotId} no longer exists`);
                refreshSlots();
                return;
            }
            const file = new File([slot.data], `${slot.title || DEFAULT_PROJECT_TITLE}.sb3`);
            setIsOpen(false);
            // Selecting the slot and starting the load happen in the same tick so that no
            // autosave can write the outgoing project into the newly selected slot.
            updateSettings({activeSlotId: slotId});
            onLoadProjectFile(file);
        } catch (error) {
            log.error(error);
        }
    }, [intl, onLoadProjectFile, refreshSlots, store, updateSettings]);

    const handleRename = useCallback(async (slotId, name) => {
        try {
            await renameSlot(slotId, name);
        } catch (error) {
            log.error(error);
        }
        refreshSlots();
    }, [refreshSlots]);

    const handleDelete = useCallback(async slotId => {
        try {
            await deleteSlot(slotId);
            if (settingsRef.current.activeSlotId === slotId) {
                updateSettings({activeSlotId: null});
            }
        } catch (error) {
            log.error(error);
        }
        refreshSlots();
    }, [refreshSlots, updateSettings]);

    const handleOpen = useCallback(() => setIsOpen(true), []);
    const handleClose = useCallback(() => setIsOpen(false), []);
    const handleChangeAutosaveEnabled = useCallback(autosaveEnabled => updateSettings({autosaveEnabled}),
        [updateSettings]);
    const handleChangeAutosaveSecs = useCallback(autosaveSecs => updateSettings({autosaveSecs}),
        [updateSettings]);
    const handleSaveNowClick = useCallback(() => saveToSlot(settingsRef.current.activeSlotId), [saveToSlot]);

    const suggestedName = useMemo(() => getSuggestedName(intl, slots), [intl, slots]);

    return (
        <React.Fragment>
            <button
                className={classNames(menuBarStyles.menuBarItem, menuBarStyles.hoverable)}
                onClick={handleOpen}
            >
                <img src={fileIcon} />
                <span className={menuBarStyles.collapsibleLabel}>
                    <FormattedMessage {...messages.menuLabel} />
                </span>
            </button>
            {isOpen && (
                <BrowserSavesModal
                    activeSlotId={settings.activeSlotId}
                    autosaveEnabled={settings.autosaveEnabled}
                    autosaveSecs={settings.autosaveSecs}
                    isRtl={isRtl}
                    slots={slots}
                    suggestedName={suggestedName}
                    onChangeAutosaveEnabled={handleChangeAutosaveEnabled}
                    onChangeAutosaveSecs={handleChangeAutosaveSecs}
                    onClose={handleClose}
                    onCreate={handleCreate}
                    onDelete={handleDelete}
                    onLoad={handleLoad}
                    onRename={handleRename}
                    onSaveNow={handleSaveNowClick}
                />
            )}
        </React.Fragment>
    );
};

BrowserSaves.propTypes = {
    onLoadProjectFile: PropTypes.func.isRequired
};

export default BrowserSaves;
