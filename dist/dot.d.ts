/** A string already escaped for a quoted DOT string, such as a record label; it is only put in quotes. */
export interface Escaped {
    escaped: string;
}
/**
 * Value of a DOT attribute: strings are quoted and escaped, Escaped strings only quoted, numbers and booleans written
 * as they are.
 */
export type AttributeValue = string | number | boolean | Escaped;
export type Attributes = Record<string, AttributeValue | undefined>;
/**
 * A DOT ID as a quoted string, which allows any name. Backslashes are doubled, so labels and tooltips, which interpret
 * escapes such as \N, show them as they are.
 */
export declare function quoteId(id: string): string;
/** An attribute list, e.g. [shape="Mrecord", fontsize=10]; empty when there are no attributes. */
export declare function attributeList(attributes: Attributes): string;
/**
 * Text of a record field: the characters that structure records ({ } | < >), spaces, which separate tokens,
 * backslashes and quotes are escaped; line breaks become spaces. The result goes into a quoted label as it is, as an
 * Escaped value.
 */
export declare function recordText(text: string): string;
/** Port names are written without escapes, so only identifiers can be ports. */
export declare function isPortName(name: string): boolean;
//# sourceMappingURL=dot.d.ts.map