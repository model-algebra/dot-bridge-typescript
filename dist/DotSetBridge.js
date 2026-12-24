import { toModelData } from "model-algebra-typescript";
import { attributeList, isPortName, quoteId, recordText } from "./dot.js";
/** Saturation and lightness of colored edges, in HSL. */
export const EDGE_SATURATION = 0.85;
export const EDGE_LIGHTNESS = 0.4;
/** Words of foreign key actions, as the model format names them. */
const FK_ACTIONS = {
    cascade: 'cascade',
    setNull: 'set null',
    setDefault: 'set default',
    restrict: 'restrict',
    noAction: 'no action',
};
/**
 * A Graphviz DOT digraph of a set of models, e.g. the tables of a database: one Mrecord node per model with the model
 * name on top and the fields below it, and edges from fields to what they reference.
 *
 * - **Fields:** `name : TYPE * [PK, FK, UQ]`, where `*` means not null; PK is a primary key (of the field or of a
 *   table constraint), FK a foreign key, UQ a unique field.
 * - **Foreign keys:** solid edges from the field to the referenced field, labelled with their on delete / on update
 *   actions.
 * - **OBJECT fields** and **ARRAYs of OBJECTs:** dashed edges from the field to the referenced model, with a crow's
 *   foot for arrays.
 * - **References outside the set** go to dashed boxes with the name of the referenced model.
 *
 * Render it with e.g. `dot -Tsvg models.dot -o models.svg`. DOT is a picture of the models and can't be read back:
 * toModel() throws.
 */
export class DotSetBridge {
    options;
    constructor(options = {}) {
        this.options = options;
    }
    toTarget(models) {
        return this.graph(models.models.map(model => toModelData(model)), this.options.graphName ?? 'models');
    }
    toModel(_dot) {
        throw new Error("DotSetBridge.toModel() is not supported: DOT doesn't hold the whole model");
    }
    /** The digraph of models in JSON form. */
    graph(models, graphName) {
        const rankdir = this.options.rankdir ?? 'LR';
        const fontname = this.options.fontname ?? 'Helvetica';
        const byName = new Map(models.map(model => [model.metadata.name, model]));
        const references = models.flatMap(model => this.references(model, byName));
        const missing = [...new Set(references.map(reference => reference.to).filter(name => !byName.has(name)))];
        const lines = [
            `digraph ${quoteId(graphName)} {`,
            `\tgraph${attributeList({ rankdir, fontname, nodesep: 0.4, ranksep: 1.2, ...this.options.graphAttributes })};`,
            `\tnode${attributeList({ shape: 'Mrecord', fontname, fontsize: 10, ...this.options.nodeAttributes })};`,
            `\tedge${attributeList({ fontname, fontsize: 8, ...this.options.edgeAttributes })};`,
            '',
            ...models.map(model => `\t${this.node(model, rankdir)};`),
            ...missing.map(name => `\t${quoteId(name)}${attributeList({ shape: 'box', style: 'dashed' })};`),
        ];
        const colors = this.options.coloredEdges ? edgeColors(references) : [];
        if (references.length > 0)
            lines.push('', ...references.map((reference, index) => `\t${this.edge(reference, colors[index])};`));
        lines.push('}', '');
        return lines.join('\n');
    }
    /**
     * The node of a model. Fields of a record are laid out across the graph direction, so in LR and RL graphs the
     * top level of the label is vertical, and in TB and BT graphs it is wrapped in braces to make it vertical.
     */
    node(model, rankdir = this.options.rankdir ?? 'LR') {
        const { name, schema, description } = model.metadata;
        const keys = primaryKeyFields(model);
        const rows = [
            recordText(schema !== undefined ? `${schema}.${name}` : name),
            ...model.fields.map((field, index) => `<${portName(field, index)}> ${recordText(this.fieldText(field, keys))}\\l`),
        ];
        const label = rankdir === 'LR' || rankdir === 'RL' ? rows.join('|') : `{${rows.join('|')}}`;
        return `${quoteId(name)}${attributeList({ label: { escaped: label }, tooltip: description })}`;
    }
    /** The row of a field: name, type, not null and key markers. */
    fieldText(field, primaryKeys = new Set()) {
        const constraints = field.constraints ?? {};
        const primaryKey = constraints.primaryKey === true || primaryKeys.has(field.name);
        const markers = [
            primaryKey ? 'PK' : undefined,
            foreignKeyOf(field) !== undefined ? 'FK' : undefined,
            constraints.unique === true && !primaryKey ? 'UQ' : undefined,
        ].filter(marker => marker !== undefined);
        let text = field.name;
        if (this.options.types ?? true)
            text += ` : ${typeText(field)}`;
        if (primaryKey || constraints.nullable === false)
            text += ' *';
        if (markers.length > 0)
            text += ` [${markers.join(', ')}]`;
        return text;
    }
    references(model, byName) {
        const from = model.metadata.name;
        return model.fields.flatMap((field, index) => {
            const port = portName(field, index);
            const foreignKey = foreignKeyOf(field);
            if (foreignKey?.ref !== undefined) {
                const target = byName.get(foreignKey.ref);
                const targetIndex = target?.fields.findIndex(other => other.name === foreignKey.field) ?? -1;
                const actions = [['onDelete', 'on delete'], ['onUpdate', 'on update']]
                    .filter(([key]) => foreignKey[key] !== undefined)
                    .map(([key, words]) => `${words} ${FK_ACTIONS[foreignKey[key]] ?? foreignKey[key]}`);
                return [{
                        from, port, to: foreignKey.ref,
                        field: targetIndex >= 0 ? portName(target.fields[targetIndex], targetIndex) : undefined,
                        attributes: { label: actions.length > 0 ? actions.join(', ') : undefined },
                    }];
            }
            const objectRef = objectRefOf(field);
            if (objectRef !== undefined)
                return [{
                        from, port, to: objectRef.ref,
                        attributes: { style: 'dashed', arrowhead: objectRef.many ? 'crow' : undefined },
                    }];
            return [];
        });
    }
    edge(reference, color) {
        const target = reference.field !== undefined
            ? `${quoteId(reference.to)}:${quoteId(reference.field)}`
            : quoteId(reference.to);
        return `${quoteId(reference.from)}:${quoteId(reference.port)} -> ${target}${attributeList({ ...reference.attributes, color, fontcolor: color })}`;
    }
}
/** Foreign key of the field; `foreign_key` is accepted as a legacy alias of `foreignKey`. */
function foreignKeyOf(field) {
    const constraints = field.constraints;
    return constraints?.foreignKey ?? constraints?.foreign_key;
}
/** The model an OBJECT field, or an ARRAY of OBJECTs, holds. */
function objectRefOf(field) {
    const parameters = field.parameters;
    if (field.type === 'OBJECT' && typeof parameters?.ref === 'string')
        return { ref: parameters.ref, many: false };
    const items = parameters?.items;
    if (field.type === 'ARRAY' && items?.type === 'OBJECT' && typeof items.parameters?.ref === 'string')
        return { ref: items.parameters.ref, many: true };
    return undefined;
}
/** Fields of primary key table constraints. */
function primaryKeyFields(model) {
    return new Set((model.constraints ?? [])
        .filter(constraint => constraint.type === 'primaryKey')
        .flatMap(constraint => constraint.fields ?? []));
}
/** The port of a field: its name, or f<index> for names that can't be ports. */
function portName(field, index) {
    return isPortName(field.name) ? field.name : `f${index}`;
}
/** A type with its parameters: STRING(100), DECIMAL(10,2), OBJECT(Address), ARRAY(INT32). */
export function typeText(field) {
    const parameters = field.parameters ?? {};
    switch (field.type) {
        case 'STRING':
            return parameters.length !== undefined ? `STRING(${parameters.length})` : 'STRING';
        case 'DECIMAL':
            return parameters.precision !== undefined
                ? `DECIMAL(${[parameters.precision, parameters.scale].filter(value => value !== undefined).join(',')})`
                : 'DECIMAL';
        case 'TIME':
        case 'DATETIME':
        case 'TIMESTAMP':
        case 'TIMESTAMP_TZ':
        case 'DURATION':
            return parameters.precision !== undefined ? `${field.type}(${parameters.precision})` : field.type;
        case 'OBJECT':
            return typeof parameters.ref === 'string' ? `OBJECT(${parameters.ref})` : 'OBJECT';
        case 'ARRAY':
        case 'RANGE':
            return parameters.items?.type !== undefined ? `${field.type}(${typeText(parameters.items)})` : field.type;
        default:
            return field.type;
    }
}
/**
 * Colors of N edges, in the order of the edges: the edges are sorted by a hash of their source and target model
 * names, and the i-th of them gets the hue i/N of the color wheel, with EDGE_SATURATION and EDGE_LIGHTNESS. The hash
 * spreads the edges of one model over the wheel, so neighbouring edges seldom get neighbouring hues, and the colors
 * depend only on the edges, not on the order of the models. Edges with the same hash keep their order.
 */
export function edgeColors(edges) {
    const order = edges
        .map((edge, index) => ({ index, hash: fnv1a(`${edge.from}\u0000${edge.to}`) }))
        .sort((a, b) => a.hash - b.hash || a.index - b.index);
    const colors = new Array(edges.length);
    order.forEach(({ index }, rank) => {
        colors[index] = hslToHex(rank / edges.length, EDGE_SATURATION, EDGE_LIGHTNESS);
    });
    return colors;
}
/** 32-bit FNV-1a hash of the UTF-16 code units of a string. */
function fnv1a(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}
/** An HSL color, hue in turns and saturation and lightness from 0 to 1, as #rrggbb. */
export function hslToHex(hue, saturation, lightness) {
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const channel = (n) => {
        const k = (n + hue * 12) % 12;
        const value = lightness - chroma / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(value * 255).toString(16).padStart(2, '0');
    };
    return `#${channel(0)}${channel(8)}${channel(4)}`;
}
//# sourceMappingURL=DotSetBridge.js.map