/**
 * Persistence for browser save slots.
 *
 * Project data lives in IndexedDB because a project with assets easily exceeds localStorage quotas.
 * The small preferences (selected slot, autosave settings) live in localStorage.
 */

const DB_NAME = 'scratch-gui-browser-saves';
const DB_VERSION = 1;
const STORE_NAME = 'slots';
const SETTINGS_KEY = 'scratch-gui:browser-saves:settings';

const AUTOSAVE_INTERVAL_SECS = [30, 60, 180, 300, 600];

const defaultSettings = {
    activeSlotId: null,
    autosaveEnabled: false,
    autosaveSecs: 60
};

let databasePromise = null;

const openDatabase = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME, {keyPath: 'id'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});

const getDatabase = () => {
    if (!databasePromise) {
        databasePromise = openDatabase().catch(error => {
            databasePromise = null;
            throw error;
        });
    }
    return databasePromise;
};

/**
 * Run `operation` against the slot store inside one transaction.
 * @param {'readonly'|'readwrite'} mode - transaction mode
 * @param {function(IDBObjectStore): *} operation - receives the store; may return an IDBRequest or a plain value
 * @returns {Promise} resolves with the request's result (or the plain value) once the transaction completes
 */
const withStore = (mode, operation) => getDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const result = operation(transaction.objectStore(STORE_NAME));
    transaction.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
}));

const toSummary = ({id, name, title, createdAt, updatedAt, size}) => ({id, name, title, createdAt, updatedAt, size});

/**
 * @returns {Promise<Array<object>>} slot summaries (no project data), oldest first
 */
const listSlots = () => withStore('readonly', store => store.getAll())
    .then(slots => slots.map(toSummary).sort((a, b) => a.createdAt - b.createdAt));

/**
 * @param {string} id - slot id
 * @returns {Promise<?{name: string, title: string, data: Blob}>} the full slot record, or undefined if missing
 */
const getSlot = id => withStore('readonly', store => store.get(id));

/**
 * @param {object} slot - new slot contents
 * @param {string} slot.name - slot name
 * @param {string} slot.title - project title
 * @param {Blob} slot.data - serialized .sb3 project
 * @returns {Promise<object>} the new slot's summary
 */
const createSlot = ({name, title, data}) => {
    const now = Date.now();
    const slot = {
        id: crypto.randomUUID(),
        name,
        title,
        data,
        size: data.size,
        createdAt: now,
        updatedAt: now
    };
    return withStore('readwrite', store => store.add(slot)).then(() => toSummary(slot));
};

/**
 * Replace a slot's project data, keeping its name.
 * @param {string} id - slot id
 * @param {object} contents - new project contents
 * @param {string} contents.title - project title
 * @param {Blob} contents.data - serialized .sb3 project
 * @returns {Promise} resolves when written; rejects if the slot no longer exists
 */
const saveSlotData = (id, {title, data}) => getDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
        const slot = getRequest.result;
        if (!slot) {
            reject(new Error(`Browser save slot ${id} no longer exists`));
            return;
        }
        store.put({...slot, title, data, size: data.size, updatedAt: Date.now()});
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
}));

const renameSlot = (id, name) => getDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
        if (getRequest.result) {
            store.put({...getRequest.result, name});
        }
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
}));

const deleteSlot = id => withStore('readwrite', store => store.delete(id));

const loadSettings = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        const settings = {...defaultSettings, ...stored};
        if (!AUTOSAVE_INTERVAL_SECS.includes(settings.autosaveSecs)) {
            settings.autosaveSecs = defaultSettings.autosaveSecs;
        }
        return settings;
    } catch {
        return {...defaultSettings};
    }
};

const storeSettings = settings => {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
        console.warn('storeSettings: could not persist browser save settings', error);
    }
};

// Registered by the mounted save-slot manager so that the menu bar's existing save
// controls (File > Save now, Ctrl+S) can trigger a save without knowing about slots.
let saveHandler = null;

const setBrowserSaveHandler = handler => {
    saveHandler = handler;
};

const requestBrowserSave = () => {
    if (!saveHandler) {
        console.warn('requestBrowserSave: no browser save handler is registered');
        return;
    }
    saveHandler();
};

export {
    AUTOSAVE_INTERVAL_SECS,
    createSlot,
    deleteSlot,
    getSlot,
    listSlots,
    loadSettings,
    renameSlot,
    requestBrowserSave,
    saveSlotData,
    setBrowserSaveHandler,
    storeSettings
};
