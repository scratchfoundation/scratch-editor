const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const isScalar = value => value === null || ['string', 'number', 'boolean'].includes(typeof value);

/**
 * Keep only the scalar entries of an item's `data`.
 *
 * Everything the editor reads from `data` is a flag, number or string, and
 * `data` is copied from the SVG's data-paper-data, so nothing else needs to
 * reach importJSON.
 * @param {unknown} data - an item's serialized `data`.
 * @returns {object|undefined} the scalar entries, or undefined to drop `data`.
 */
const scalarData = data => {
    if (!isPlainObject(data)) return;
    const kept = {};
    for (const [key, value] of Object.entries(data)) {
        if (isScalar(value)) kept[key] = value;
    }
    return kept;
};

const clean = node => {
    if (Array.isArray(node)) {
        node.forEach(clean);
    } else if (isPlainObject(node)) {
        for (const [key, value] of Object.entries(node)) {
            if (key === 'data') {
                const kept = scalarData(value);
                if (kept) node.data = kept;
                else delete node.data;
            } else {
                clean(value);
            }
        }
    }
};

/**
 * Prepare Paper.js JSON exported by the import sandbox for importJSON in the
 * editor, by keeping only the scalar entries of every item's `data`.
 * @param {string|Array} json - the exported JSON, as a string or parsed.
 *   Parsed JSON is cleaned in place.
 * @returns {Array} the cleaned JSON, parsed.
 */
const sanitizePaperJSON = json => {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json;
    clean(parsed);
    return parsed;
};

export {sanitizePaperJSON};
