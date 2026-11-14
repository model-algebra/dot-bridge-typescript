/*
 * Pieces of the DOT language (https://graphviz.org/doc/info/lang.html) and of record labels
 * (https://graphviz.org/doc/info/shapes.html#record).
 */
/**
 * A DOT ID as a quoted string, which allows any name. Backslashes are doubled, so labels and tooltips, which interpret
 * escapes such as \N, show them as they are.
 */
export function quoteId(id) {
    return `"${id.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')}"`;
}
/** An attribute list, e.g. [shape="Mrecord", fontsize=10]; empty when there are no attributes. */
export function attributeList(attributes) {
    const items = Object.entries(attributes)
        .filter((entry) => entry[1] !== undefined)
        .map(([name, value]) => `${name}=${valueText(value)}`);
    return items.length > 0 ? ` [${items.join(', ')}]` : '';
}
function valueText(value) {
    if (typeof value === 'string')
        return quoteId(value);
    if (typeof value === 'object')
        return `"${value.escaped}"`;
    return String(value);
}
/**
 * Text of a record field: the characters that structure records ({ } | < >), spaces, which separate tokens,
 * backslashes and quotes are escaped; line breaks become spaces. The result goes into a quoted label as it is, as an
 * Escaped value.
 */
export function recordText(text) {
    return text.replace(/\s+/g, ' ').replace(/[\\{}|<>" ]/g, char => `\\${char}`);
}
/** Port names are written without escapes, so only identifiers can be ports. */
export function isPortName(name) {
    return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name);
}
//# sourceMappingURL=dot.js.map