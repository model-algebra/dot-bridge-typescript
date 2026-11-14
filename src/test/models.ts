import * as fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

export const readExample = (name: string) => JSON.parse(fs.readFileSync(`src/examples/${name}`, 'utf-8'));

/** Models of src/examples/shop_database. */
export const shopJson = ['user', 'delivery_type', 'discount', 'product', 'order'].map(name => readExample(`shop_database/${name}.json`));

/** Whether Graphviz dot is installed, to check that it reads the output. */
export const hasDot = (() => {
    try {
        execFileSync('dot', ['-V'], { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
})();

/**
 * Renders DOT with Graphviz as plain text, which lists the nodes, their labels and the edges. Throws on errors and
 * on warnings, such as an edge to a port that doesn't exist.
 */
export function renderPlain(dot: string): string {
    return render(dot, 'plain');
}

/** Renders DOT as SVG, which has the text Graphviz shows; throws on errors and warnings. */
export function renderSvg(dot: string): string {
    return render(dot, 'svg');
}

function render(dot: string, format: string): string {
    const result = spawnSync('dot', [`-T${format}`], { input: dot, encoding: 'utf-8' });
    if (result.status !== 0 || result.stderr !== '')
        throw new Error(`dot failed: ${result.stderr}`);
    return result.stdout;
}
