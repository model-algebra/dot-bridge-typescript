import type { Model, ModelBridge } from "model-algebra-common";
import { toModelData } from "model-algebra-typescript";
import { DotSetBridge, type DotBridgeOptions } from "./DotSetBridge.js";

/**
 * A Graphviz DOT digraph of one model: its node, and dashed boxes for the models it references. See DotSetBridge.
 */
export class DotBridge implements ModelBridge<Model, string> {
    private readonly set: DotSetBridge;

    constructor(private readonly options: DotBridgeOptions = {}) {
        this.set = new DotSetBridge(options);
    }

    toTarget(model: Model): string {
        const data = toModelData(model);
        return this.set.graph([data], this.options.graphName ?? data.metadata.name);
    }

    toModel(_dot: string): Model {
        throw new Error("DotBridge.toModel() is not supported: DOT doesn't hold the whole model");
    }
}
