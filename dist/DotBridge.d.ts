import type { Model, ModelBridge } from "model-algebra-common";
import { type DotBridgeOptions } from "./DotSetBridge.js";
/**
 * A Graphviz DOT digraph of one model: its node, and dashed boxes for the models it references. See DotSetBridge.
 */
export declare class DotBridge implements ModelBridge<Model, string> {
    private readonly options;
    private readonly set;
    constructor(options?: DotBridgeOptions);
    toTarget(model: Model): string;
    toModel(_dot: string): Model;
}
//# sourceMappingURL=DotBridge.d.ts.map