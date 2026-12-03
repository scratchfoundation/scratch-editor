import classNames from 'classnames';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';
import {defineMessages, FormattedMessage, useIntl} from 'react-intl';

import Modal from '../modal/modal.jsx';
import {AUTOSAVE_INTERVAL_SECS} from '../../lib/browser-saves';
import {KEY} from '../../lib/navigation-keys';

import styles from './browser-saves-modal.css';

const MAX_NAME_LENGTH = 50;

const messages = defineMessages({
    title: {
        id: 'gui.browserSaves.title',
        defaultMessage: 'Browser saves',
        description: 'Title of the dialog for managing projects saved in the browser'
    },
    newSlotPlaceholder: {
        id: 'gui.browserSaves.newSlotPlaceholder',
        defaultMessage: 'New slot name',
        description: 'Placeholder for the text field used to name a new save slot'
    },
    renameLabel: {
        id: 'gui.browserSaves.renameLabel',
        defaultMessage: 'Slot name',
        description: 'Accessibility label for the text field used to rename a save slot'
    },
    autosaveInterval: {
        id: 'gui.browserSaves.autosaveInterval',
        defaultMessage: 'Autosave interval',
        description: 'Accessibility label for the autosave interval drop-down'
    },
    seconds30: {
        id: 'gui.browserSaves.seconds30',
        defaultMessage: '30 seconds',
        description: 'Autosave interval option'
    },
    minutes1: {
        id: 'gui.browserSaves.minutes1',
        defaultMessage: '1 minute',
        description: 'Autosave interval option'
    },
    minutes3: {
        id: 'gui.browserSaves.minutes3',
        defaultMessage: '3 minutes',
        description: 'Autosave interval option'
    },
    minutes5: {
        id: 'gui.browserSaves.minutes5',
        defaultMessage: '5 minutes',
        description: 'Autosave interval option'
    },
    minutes10: {
        id: 'gui.browserSaves.minutes10',
        defaultMessage: '10 minutes',
        description: 'Autosave interval option'
    }
});

const intervalMessages = {
    30: messages.seconds30,
    60: messages.minutes1,
    180: messages.minutes3,
    300: messages.minutes5,
    600: messages.minutes10
};

const BrowserSavesModal = ({
    activeSlotId,
    autosaveEnabled,
    autosaveSecs,
    isRtl,
    slots,
    suggestedName,
    onChangeAutosaveEnabled,
    onChangeAutosaveSecs,
    onClose,
    onCreate,
    onDelete,
    onLoad,
    onRename,
    onSaveNow
}) => {
    const intl = useIntl();
    const [newName, setNewName] = useState('');
    const [renaming, setRenaming] = useState(null); // {id, name}
    const [deleting, setDeleting] = useState(null); // {id, step: 1 | 2}

    const handleNewNameChange = useCallback(e => setNewName(e.target.value), []);
    const handleCreate = useCallback(() => {
        onCreate(newName.trim() || suggestedName);
        setNewName('');
    }, [newName, suggestedName, onCreate]);
    const handleNewNameKeyDown = useCallback(e => {
        if (e.key === KEY.ENTER) {
            e.preventDefault();
            handleCreate();
        }
    }, [handleCreate]);

    const handleRenameChange = useCallback(e => {
        const name = e.target.value;
        setRenaming(current => ({...current, name}));
    }, []);
    const handleRenameCommit = useCallback(() => {
        const name = renaming.name.trim();
        if (name) {
            onRename(renaming.id, name);
        }
        setRenaming(null);
    }, [renaming, onRename]);
    const handleRenameKeyDown = useCallback(e => {
        if (e.key === KEY.ENTER) {
            e.preventDefault();
            handleRenameCommit();
        } else if (e.key === KEY.ESCAPE) {
            // Cancel the rename without also closing the dialog.
            e.stopPropagation();
            setRenaming(null);
        }
    }, [handleRenameCommit]);
    const handleRenameCancel = useCallback(() => setRenaming(null), []);

    const handleDeleteCancel = useCallback(() => setDeleting(null), []);
    const handleDeleteAdvance = useCallback(() => {
        if (deleting.step === 1) {
            setDeleting({id: deleting.id, step: 2});
        } else {
            onDelete(deleting.id);
            setDeleting(null);
        }
    }, [deleting, onDelete]);

    const handleAutosaveEnabledChange = useCallback(e => onChangeAutosaveEnabled(e.target.checked),
        [onChangeAutosaveEnabled]);
    const handleAutosaveSecsChange = useCallback(e => onChangeAutosaveSecs(Number(e.target.value)),
        [onChangeAutosaveSecs]);

    const renderSlot = slot => {
        const isActive = slot.id === activeSlotId;

        if (deleting && deleting.id === slot.id) {
            return (
                <li
                    key={slot.id}
                    className={classNames(styles.slot, styles.confirmDelete)}
                >
                    <div className={styles.confirmMessage}>
                        {deleting.step === 1 ? (
                            <FormattedMessage
                                defaultMessage="Delete the slot “{name}”?"
                                description="First confirmation when deleting a browser save slot"
                                id="gui.browserSaves.deleteConfirm1"
                                values={{name: slot.name}}
                            />
                        ) : (
                            <FormattedMessage
                                defaultMessage="This permanently deletes “{name}” and its project. It can’t be undone. Are you absolutely sure?" // eslint-disable-line @stylistic/max-len
                                description="Second confirmation when deleting a browser save slot"
                                id="gui.browserSaves.deleteConfirm2"
                                values={{name: slot.name}}
                            />
                        )}
                    </div>
                    <div className={styles.slotActions}>
                        <button
                            className={styles.button}
                            onClick={handleDeleteCancel}
                        >
                            <FormattedMessage
                                defaultMessage="Cancel"
                                description="Button to cancel an action in the browser saves dialog"
                                id="gui.browserSaves.cancel"
                            />
                        </button>
                        <button
                            className={classNames(styles.button, styles.dangerButton)}
                            onClick={handleDeleteAdvance}
                        >
                            {deleting.step === 1 ? (
                                <FormattedMessage
                                    defaultMessage="Delete"
                                    description="Button to delete a browser save slot"
                                    id="gui.browserSaves.delete"
                                />
                            ) : (
                                <FormattedMessage
                                    defaultMessage="Yes, delete forever"
                                    description="Button to finally confirm deleting a browser save slot"
                                    id="gui.browserSaves.deleteForever"
                                />
                            )}
                        </button>
                    </div>
                </li>
            );
        }

        if (renaming && renaming.id === slot.id) {
            return (
                <li
                    key={slot.id}
                    className={styles.slot}
                >
                    <input
                        autoFocus
                        aria-label={intl.formatMessage(messages.renameLabel)}
                        className={styles.textInput}
                        maxLength={MAX_NAME_LENGTH}
                        type="text"
                        value={renaming.name}
                        onChange={handleRenameChange}
                        onKeyDown={handleRenameKeyDown}
                    />
                    <div className={styles.slotActions}>
                        <button
                            className={styles.button}
                            onClick={handleRenameCancel}
                        >
                            <FormattedMessage
                                defaultMessage="Cancel"
                                description="Button to cancel an action in the browser saves dialog"
                                id="gui.browserSaves.cancel"
                            />
                        </button>
                        <button
                            className={classNames(styles.button, styles.primaryButton)}
                            disabled={!renaming.name.trim()}
                            onClick={handleRenameCommit}
                        >
                            <FormattedMessage
                                defaultMessage="Rename"
                                description="Button to rename a browser save slot"
                                id="gui.browserSaves.rename"
                            />
                        </button>
                    </div>
                </li>
            );
        }

        return (
            <li
                key={slot.id}
                className={classNames(styles.slot, {[styles.active]: isActive})}
            >
                <button
                    className={styles.slotMain}
                    onClick={() => onLoad(slot.id)} // eslint-disable-line react/jsx-no-bind
                >
                    <span className={styles.slotName}>
                        {slot.name}
                        {isActive && (
                            <span className={styles.activeBadge}>
                                <FormattedMessage
                                    defaultMessage="Selected"
                                    description="Badge on the browser save slot that saves are written to"
                                    id="gui.browserSaves.selected"
                                />
                            </span>
                        )}
                    </span>
                    <span className={styles.slotDetails}>
                        {intl.formatDate(slot.updatedAt, {dateStyle: 'medium', timeStyle: 'short'})}
                        {' · '}
                        {intl.formatNumber(slot.size / (1024 * 1024), {
                            style: 'unit',
                            unit: 'megabyte',
                            maximumFractionDigits: 1
                        })}
                    </span>
                </button>
                <div className={styles.slotActions}>
                    <button
                        className={styles.button}
                        onClick={() => setRenaming({id: slot.id, name: slot.name})} // eslint-disable-line react/jsx-no-bind, @stylistic/max-len
                    >
                        <FormattedMessage
                            defaultMessage="Rename"
                            description="Button to rename a browser save slot"
                            id="gui.browserSaves.rename"
                        />
                    </button>
                    <button
                        className={styles.button}
                        onClick={() => setDeleting({id: slot.id, step: 1})} // eslint-disable-line react/jsx-no-bind
                    >
                        <FormattedMessage
                            defaultMessage="Delete"
                            description="Button to delete a browser save slot"
                            id="gui.browserSaves.delete"
                        />
                    </button>
                </div>
            </li>
        );
    };

    return (
        <Modal
            className={styles.modalContent}
            contentLabel={intl.formatMessage(messages.title)}
            isRtl={isRtl}
            onRequestClose={onClose}
        >
            <div className={styles.body}>
                <div className={styles.newSlot}>
                    <input
                        aria-label={intl.formatMessage(messages.newSlotPlaceholder)}
                        className={styles.textInput}
                        maxLength={MAX_NAME_LENGTH}
                        placeholder={suggestedName}
                        type="text"
                        value={newName}
                        onChange={handleNewNameChange}
                        onKeyDown={handleNewNameKeyDown}
                    />
                    <button
                        className={classNames(styles.button, styles.primaryButton)}
                        onClick={handleCreate}
                    >
                        <FormattedMessage
                            defaultMessage="New slot"
                            description="Button that creates a new browser save slot from the current project"
                            id="gui.browserSaves.newSlot"
                        />
                    </button>
                </div>

                <p className={styles.hint}>
                    {activeSlotId ? (
                        <FormattedMessage
                            defaultMessage="Saving writes to the selected slot. Click a slot to load it and select it."
                            description="Explains how browser save slots work when one is selected"
                            id="gui.browserSaves.hintSelected"
                        />
                    ) : (
                        <FormattedMessage
                            defaultMessage="No slot is selected. Create a new slot, or click one to load it. Once a slot is selected, saving writes to it." // eslint-disable-line @stylistic/max-len
                            description="Explains how browser save slots work when none is selected"
                            id="gui.browserSaves.hintNone"
                        />
                    )}
                </p>

                {slots.length === 0 ? (
                    <p className={styles.empty}>
                        <FormattedMessage
                            defaultMessage="No saved slots yet."
                            description="Shown when there are no browser save slots"
                            id="gui.browserSaves.empty"
                        />
                    </p>
                ) : (
                    <ul className={styles.slotList}>
                        {slots.map(renderSlot)}
                    </ul>
                )}

                <div className={styles.footer}>
                    <label className={styles.autosave}>
                        <input
                            checked={autosaveEnabled}
                            type="checkbox"
                            onChange={handleAutosaveEnabledChange}
                        />
                        <FormattedMessage
                            defaultMessage="Autosave every"
                            description="Label for the checkbox that turns on autosaving to the selected slot"
                            id="gui.browserSaves.autosave"
                        />
                    </label>
                    <select
                        aria-label={intl.formatMessage(messages.autosaveInterval)}
                        className={styles.select}
                        disabled={!autosaveEnabled}
                        value={autosaveSecs}
                        onChange={handleAutosaveSecsChange}
                    >
                        {AUTOSAVE_INTERVAL_SECS.map(secs => (
                            <option
                                key={secs}
                                value={secs}
                            >
                                {intl.formatMessage(intervalMessages[secs])}
                            </option>
                        ))}
                    </select>
                    <button
                        className={classNames(styles.button, styles.saveNowButton)}
                        disabled={!activeSlotId}
                        onClick={onSaveNow}
                    >
                        <FormattedMessage
                            defaultMessage="Save now"
                            description="Button that saves the project to the selected browser save slot"
                            id="gui.browserSaves.saveNow"
                        />
                    </button>
                </div>
            </div>
        </Modal>
    );
};

BrowserSavesModal.propTypes = {
    activeSlotId: PropTypes.string,
    autosaveEnabled: PropTypes.bool.isRequired,
    autosaveSecs: PropTypes.number.isRequired,
    isRtl: PropTypes.bool,
    onChangeAutosaveEnabled: PropTypes.func.isRequired,
    onChangeAutosaveSecs: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
    onCreate: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    onLoad: PropTypes.func.isRequired,
    onRename: PropTypes.func.isRequired,
    onSaveNow: PropTypes.func.isRequired,
    slots: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        size: PropTypes.number,
        updatedAt: PropTypes.number
    })).isRequired,
    suggestedName: PropTypes.string
};

export default BrowserSavesModal;
