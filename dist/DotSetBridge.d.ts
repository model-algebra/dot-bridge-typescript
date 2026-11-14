import type { ModelSet, ModelSetBridge } from "model-algebra-common";
import { type FieldData, type ModelData } from "model-algebra-typescript";
import { type Attributes } from "./dot.js";
/** Direction of the graph: the way edges go from rank to rank. */
export type RankDir = 'LR' | 'RL' | 'TB' | 'BT';
export interface DotBridgeOptions {
    /** Name of the digraph; default "models", or the model name for one model. */
    graphName?: string;
    /** Direction of the graph (default LR). Tables are drawn vertically in every direction. */
    rankdir?: RankDir;
    /** Font of the whole graph (default Helvetica). */
    fontname?: string;
    /** Show field types (default true). */
    types?: boolean;
    /** Extra attributes of the graph, of all nodes and of all edges, added to or replacing the defaults. */
    graphAttributes?: Attributes;
    nodeAttributes?: Attributes;
    edgeAttributes?: Attributes;
    /**
     * Give every edge its own color (default false): hues are spread evenly around the color wheel, with the same
     * high saturation and lightness, so edges are distinguishable and stand out on white. See edgeColors().
     */
    coloredEdges?: boolean;
}
/** Saturation and lightness of colored edges, in HSL. */
export declare const EDGE_SATURATION = 0.85;
export declare const EDGE_LIGHTNESS = 0.4;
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
export declare class DotSetBridge implements ModelSetBridge<string> {
    private readonly options;
    constructor(options?: DotBridgeOptions);
    toTarget(models: ModelSet): string;
    toModel(_dot: string): ModelSet;
    /** The digraph of models in JSON form. */
    graph(models: ModelData[], graphName: string): string;
    /**
     * The node of a model. Fields of a record are laid out across the graph direction, so in LR and RL graphs the
     * top level of the label is vertical, and in TB and BT graphs it is wrapped in braces to make it vertical.
     */
    node(model: ModelData, rankdir?: RankDir): string;
    /** The row of a field: name, type, not null and key markers. */
    fieldText(field: FieldData, primaryKeys?: Set<string>): string;
    private references;
    private edge;
}
/** A type with its parameters: STRING(100), DECIMAL(10,2), OBJECT(Address), ARRAY(INT32). */
export declare function typeText(field: {
    type: string;
    parameters?: Record<string, any>;
}): string;
/**
 * Colors of N edges, in the order of the edges: the edges are sorted by a hash of their source and target model
 * names, and the i-th of them gets the hue i/N of the color wheel, with EDGE_SATURATION and EDGE_LIGHTNESS. The hash
 * spreads the edges of one model over the wheel, so neighbouring edges seldom get neighbouring hues, and the colors
 * depend only on the edges, not on the order of the models. Edges with the same hash keep their order.
 */
export declare function edgeColors(edges: Array<{
    from: string;
    to: string;
}>): string[];
/** An HSL color, hue in turns and saturation and lightness from 0 to 1, as #rrggbb. */
export declare function hslToHex(hue: number, saturation: number, lightness: number): string;
//# sourceMappingURL=DotSetBridge.d.ts.map