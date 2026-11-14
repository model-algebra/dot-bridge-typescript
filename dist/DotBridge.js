import { toModelData } from "model-algebra-typescript";
import { DotSetBridge } from "./DotSetBridge.js";
/**
 * A Graphviz DOT digraph of one model: its node, and dashed boxes for the models it references. See DotSetBridge.
 */
export class DotBridge {
    options;
    set;
    constructor(options = {}) {
        this.options = options;
        this.set = new DotSetBridge(options);
    }
    toTarget(model) {
        const data = toModelData(model);
        return this.set.graph([data], this.options.graphName ?? data.metadata.name);
    }
    toModel(_dot) {
        throw new Error("DotBridge.toModel() is not supported: DOT doesn't hold the whole model");
    }
}
//# sourceMappingURL=DotBridge.js.map