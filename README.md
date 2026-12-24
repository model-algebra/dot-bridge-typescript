# dot-bridge-typescript

[Graphviz](https://graphviz.org) diagrams of [model-algebra](https://github.com/model-algebra/model-algebra) models,
in the [DOT language](https://graphviz.org/doc/info/lang.html).

- **`DotBridge`**: one model → the DOT of its table
- **`DotSetBridge`**: a `ModelSet` → one DOT graph of all of the tables and the references between them

## Installation

```sh
pnpm add github:model-algebra/dot-bridge-typescript
```

The built package is in the repository, so nothing is built when it is installed.

## Models to DOT

```ts
import { DotSetBridge } from 'dot-bridge-typescript'

fs.writeFileSync('models.dot', new DotSetBridge().toTarget(models))   // a ModelSet
```

```sh
dot -Tsvg models.dot -o models.svg
```

For the `Order` model of the shop example:

```dot
"Order" [label="Order|<id> id\ :\ INT32\ *\ [PK]\l|<userId> userId\ :\ INT32\ *\ [FK]\l|..."];
"Order":"userId" -> "User":"id";
```

- **Tables** are [`Mrecord`](https://graphviz.org/doc/info/shapes.html#record) nodes, drawn vertically: the model
  name on top (with its schema, `shop.Order`), then one row per field. The model description is the tooltip.
- **Fields** are `name : TYPE * [PK, FK, UQ]`:
  - the type with its parameters: `STRING(100)`, `DECIMAL(10,2)`, `TIMESTAMP(3)`, `OBJECT(Address)`, `ARRAY(INT32)`, `RANGE(DATE)`
  - `*`: not null (`nullable: false`, or a primary key)
  - `PK`: primary key, of the field or of a table constraint; `FK`: foreign key; `UQ`: unique
- **Foreign keys** are edges from the field to the referenced field, labelled with their actions:
  `on delete cascade, on update no action`.
- **OBJECT fields** are dashed edges from the field to the referenced model; ARRAYs of OBJECTs end with a crow's foot.
- **Models outside the set** that fields reference are dashed boxes with their name. `DotBridge` draws them for every
  model one model references.

Every field row is a port named after the field (or `f<position>` when the name isn't an identifier), so other
edges can be added to the output, e.g. `"Order":"status" -> ...`.

Records are laid out across the direction of the graph, so the label is wrapped in braces in `TB`/`BT` graphs and not
in `LR`/`RL` graphs; either way the tables are vertical.

DOT is a picture of the models and can't be read back: `toModel()` throws.

### Options

```ts
new DotSetBridge({
    graphName: 'shop',          // digraph name; default "models", or the model name for DotBridge
    rankdir: 'TB',              // direction of the graph: LR (default), RL, TB, BT
    fontname: 'Arial',          // default Helvetica
    types: false,               // field names and markers without types
    coloredEdges: true,         // every edge in its own color
    graphAttributes: { splines: 'ortho' },   // added to or replacing the defaults
    nodeAttributes: { fontsize: 12 },
    edgeAttributes: { color: 'gray' },
})
```

Defaults: `graph [rankdir=LR, nodesep=0.4, ranksep=1.2]`, `node [shape=Mrecord, fontsize=10]`,
`edge [fontsize=8]`.

### Colored edges

With `coloredEdges: true`, each of the N edges gets its own color, and its label the same one, so edges that cross
can be told apart. The edges are sorted by a hash of their source and target model names, and the i-th of them gets
the hue i/N of the color wheel. Saturation (0.85) and lightness (0.4) are the same for all, so every edge is equally
visible on white. Because of the hash, the edges of one model seldom get neighbouring hues, and colors don't depend on
the order of the models. `edgeColors()` gives the colors for other uses.

| Plain | Colored |
|---|---|
| ![](docs/shop_database.svg) | ![](docs/shop_database_colored.svg) |

## Development

```sh
pnpm install
pnpm test            # vitest
pnpm test:coverage   # with a coverage report
pnpm type-check
pnpm build
```

Tests that render the output need Graphviz (`dot` on the `PATH`); they fail on any Graphviz warning, such as an edge
to a port that doesn't exist. Without Graphviz they are skipped.

`dist/` is committed, because other projects install the package from GitHub without building it. Enable the
pre-commit hook once per clone; it rebuilds `dist/` and adds it to every commit that changes the sources:

```sh
git config core.hooksPath .githooks
```

CI fails when the committed `dist/` differs from a build of the sources.
