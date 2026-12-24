import { Model, ModelSet } from 'model-algebra-common';
import { DotBridge, DotSetBridge, typeText, recordText, quoteId, edgeColors, hslToHex } from './index.js';
import { hasDot, readExample, renderPlain, renderSvg, shopJson } from './test/models.js';

const set = (...json: any[]) => ModelSet.fromJSON(json);

const eventsJson: any[] = [
    {
        metadata: { name: 'Venue', version: '1.0.0', schema: 'events', description: 'Places "events" happen at' },
        fields: [
            { name: 'id', type: 'INT32', constraints: { primaryKey: true, identity: 'byDefault' } },
            { name: 'name', type: 'STRING', parameters: { length: 100 }, constraints: { nullable: false, unique: true } },
            { name: 'address', type: 'OBJECT', parameters: { ref: 'Address' } },
            { name: 'tags', type: 'ARRAY', parameters: { items: { type: 'OBJECT', parameters: { ref: 'Tag' } } } },
            { name: 'parentId', type: 'INT32', constraints: { foreignKey: { ref: 'Venue', field: 'id', onDelete: 'setNull' } } },
        ],
    },
    {
        metadata: { name: 'Seat', version: '1.0.0' },
        fields: [
            { name: 'venueId', type: 'INT32', constraints: { foreignKey: { ref: 'Venue', field: 'id', onDelete: 'cascade', onUpdate: 'noAction' } } },
            { name: 'number', type: 'INT16' },
            { name: 'price range', type: 'DECIMAL', parameters: { precision: 8, scale: 2 } },
        ],
        constraints: [{ name: 'seat_pk', type: 'primaryKey', fields: ['venueId', 'number'] }],
    },
    {
        metadata: { name: 'Address', version: '1.0.0' },
        fields: [{ name: 'city', type: 'STRING' }],
    },
];

describe('DotSetBridge', () => {
    test('draws the shop database', () => {
        const dot = new DotSetBridge().toTarget(set(...shopJson));
        expect(dot).toContain('digraph "models" {');
        expect(dot).toContain('node [shape="Mrecord"');
        expect(dot).toContain('"Order" [label="Order|<id> id\\ :\\ INT32\\ *\\ [PK]\\l|<userId> userId\\ :\\ INT32\\ *\\ [FK]\\l|');
        expect(dot).toContain('<discountId> discountId\\ :\\ INT32\\ [FK]\\l');
        expect(dot).toContain('<totalPrice> totalPrice\\ :\\ DECIMAL(10,2)\\ *\\l');
        expect(dot).toContain('"Order":"userId" -> "User":"id";');
        expect(dot).toContain('"Order":"deliveryTypeId" -> "DeliveryType":"id";');
        expect(dot).toMatchSnapshot();
    });

    test('puts the table name on top and the fields below it in every direction', () => {
        const models = set(eventsJson[2]);
        expect(new DotSetBridge({ rankdir: 'LR' }).toTarget(models)).toContain('label="Address|<city> city\\ :\\ STRING\\l"');
        expect(new DotSetBridge({ rankdir: 'RL' }).toTarget(models)).toContain('label="Address|<city>');
        expect(new DotSetBridge({ rankdir: 'TB' }).toTarget(models)).toContain('label="{Address|<city> city\\ :\\ STRING\\l}"');
        expect(new DotSetBridge({ rankdir: 'BT' }).toTarget(models)).toContain('label="{Address|');
    });

    test('marks keys and not null fields', () => {
        const dot = new DotSetBridge().toTarget(set(...eventsJson));
        expect(dot).toContain('"Venue" [label="events.Venue|<id> id\\ :\\ INT32\\ *\\ [PK]\\l|<name> name\\ :\\ STRING(100)\\ *\\ [UQ]\\l');
        expect(dot).toContain('<venueId> venueId\\ :\\ INT32\\ *\\ [PK,\\ FK]\\l|<number> number\\ :\\ INT16\\ *\\ [PK]\\l');
    });

    test('draws foreign keys with their actions, and references of OBJECT fields', () => {
        const dot = new DotSetBridge().toTarget(set(...eventsJson));
        expect(dot).toContain('"Venue":"parentId" -> "Venue":"id" [label="on delete set null"];');
        expect(dot).toContain('"Seat":"venueId" -> "Venue":"id" [label="on delete cascade, on update no action"];');
        expect(dot).toContain('"Venue":"address" -> "Address" [style="dashed"];');
        expect(dot).toContain('"Venue":"tags" -> "Tag" [style="dashed", arrowhead="crow"];');
        expect(dot).toContain('<address> address\\ :\\ OBJECT(Address)\\l|<tags> tags\\ :\\ ARRAY(OBJECT(Tag))\\l');
    });

    test('draws models outside the set as dashed boxes', () => {
        const dot = new DotSetBridge().toTarget(set(...eventsJson));
        expect(dot).toContain('\t"Tag" [shape="box", style="dashed"];');
        expect(dot).not.toContain('"Address" [shape="box"');
    });

    test('names fields that cannot be ports by their position', () => {
        const dot = new DotSetBridge().toTarget(set(...eventsJson));
        expect(dot).toContain('<f2> price\\ range\\ :\\ DECIMAL(8,2)\\l');
    });

    test('keeps the description as a tooltip', () => {
        expect(new DotSetBridge().toTarget(set(...eventsJson))).toContain('tooltip="Places \\"events\\" happen at"');
    });

    test('takes options', () => {
        const dot = new DotSetBridge({
            graphName: 'shop', fontname: 'Arial', types: false,
            graphAttributes: { ranksep: 2, splines: 'ortho' }, nodeAttributes: { fontsize: 12 }, edgeAttributes: { color: 'gray' },
        }).toTarget(set(...shopJson));
        expect(dot).toContain('digraph "shop" {');
        expect(dot).toContain('graph [rankdir="LR", fontname="Arial", nodesep=0.4, ranksep=2, splines="ortho"];');
        expect(dot).toContain('node [shape="Mrecord", fontname="Arial", fontsize=12];');
        expect(dot).toContain('edge [fontname="Arial", fontsize=8, color="gray"];');
        expect(dot).toContain('<id> id\\ *\\ [PK]\\l|<userName> userName\\ *\\l');
    });

    test('draws every example model', () => {
        const names = ['all_types_model.json', 'person_search_model.json', 'user_core_model.json', 'user_db_model.json',
            'user_extended_model.json', 'user_core_add_extended.json'];
        for (const name of names) {
            const dot = new DotBridge().toTarget(Model.fromJSON(readExample(name)));
            expect(dot).toContain('Mrecord');
            if (hasDot) renderPlain(dot);
        }
    });

    test.skipIf(!hasDot)('writes DOT that Graphviz reads without warnings', () => {
        for (const rankdir of ['LR', 'TB'] as const) {
            for (const models of [set(...shopJson), set(...eventsJson)]) {
                const plain = renderPlain(new DotSetBridge({ rankdir }).toTarget(models));
                expect(plain).toMatch(/^node Order |^node Venue /m);
                expect(plain).toMatch(/^edge /m);
            }
        }
    });

    test('cannot read DOT back', () => {
        expect(() => new DotSetBridge().toModel('digraph {}')).toThrow(/not supported/);
        expect(() => new DotBridge().toModel('digraph {}')).toThrow(/not supported/);
    });
});

describe('colored edges', () => {
    test('are off by default', () => {
        expect(new DotSetBridge().toTarget(set(...eventsJson))).not.toContain('color=');
    });

    test('give every edge its own color, also to its label', () => {
        const dot = new DotSetBridge({ coloredEdges: true }).toTarget(set(...eventsJson));
        const edges = dot.split('\n').filter(line => line.includes(' -> '));
        expect(edges).toHaveLength(4);
        const colors = edges.map(line => line.match(/ color="(#[0-9a-f]{6})", fontcolor="\1"/)?.[1]);
        expect(colors.every(color => color !== undefined)).toBe(true);
        expect(new Set(colors).size).toBe(4);
        expect(dot).toContain('"Seat":"venueId" -> "Venue":"id" [label="on delete cascade, on update no action", color="#');
    });

    test('spread hues evenly, in the order of the hashes, with the same saturation and lightness', () => {
        const edges = Array.from({ length: 6 }, (_, i) => ({ from: `M${i}`, to: 'T' }));
        const colors = edgeColors(edges);
        const hues = [0, 1, 2, 3, 4, 5].map(i => hslToHex(i / 6, 0.85, 0.4));
        expect([...colors].sort()).toEqual([...hues].sort());
        expect(edgeColors([...edges].reverse())).toEqual([...colors].reverse());
        expect(edgeColors([])).toEqual([]);
    });

    test('give edges between the same models different colors', () => {
        const colors = edgeColors([{ from: 'A', to: 'B' }, { from: 'A', to: 'B' }]);
        expect(colors).toEqual([hslToHex(0, 0.85, 0.4), hslToHex(0.5, 0.85, 0.4)]);
    });

    test('hslToHex', () => {
        expect(hslToHex(0, 1, 0.5)).toBe('#ff0000');
        expect(hslToHex(1 / 3, 1, 0.5)).toBe('#00ff00');
        expect(hslToHex(2 / 3, 1, 0.5)).toBe('#0000ff');
        expect(hslToHex(0, 0, 1)).toBe('#ffffff');
        expect(hslToHex(0.5, 0.85, 0.4)).toBe('#0fbdbd');
    });

    test.skipIf(!hasDot)('Graphviz reads them without warnings', () => {
        renderPlain(new DotSetBridge({ coloredEdges: true }).toTarget(set(...shopJson)));
    });
});

describe('DotBridge', () => {
    test('draws one model, named after it', () => {
        const dot = new DotBridge().toTarget(Model.fromJSON(shopJson[4]));
        expect(dot).toContain('digraph "Order" {');
        expect(dot).toContain('"User" [shape="box", style="dashed"];');
        expect(dot).toContain('"Order":"userId" -> "User";');
        expect(new DotBridge({ graphName: 'g' }).toTarget(Model.fromJSON(shopJson[0]))).toContain('digraph "g" {');
    });
});

describe('typeText', () => {
    test.each([
        [{ type: 'STRING' }, 'STRING'],
        [{ type: 'STRING', parameters: { length: 20 } }, 'STRING(20)'],
        [{ type: 'DECIMAL' }, 'DECIMAL'],
        [{ type: 'DECIMAL', parameters: { precision: 12 } }, 'DECIMAL(12)'],
        [{ type: 'TIMESTAMP_TZ', parameters: { precision: 3 } }, 'TIMESTAMP_TZ(3)'],
        [{ type: 'TIME' }, 'TIME'],
        [{ type: 'OBJECT' }, 'OBJECT'],
        [{ type: 'ARRAY' }, 'ARRAY'],
        [{ type: 'ARRAY', parameters: { items: { type: 'STRING', parameters: { length: 5 } } } }, 'ARRAY(STRING(5))'],
        [{ type: 'RANGE', parameters: { items: { type: 'DATE' } } }, 'RANGE(DATE)'],
        [{ type: 'ENUM', parameters: { values: ['A'] } }, 'ENUM'],
    ])('%j is %s', (field, text) => {
        expect(typeText(field)).toBe(text);
    });
});

describe('escaping', () => {
    test('escapes what structures records', () => {
        expect(recordText('a {b} | <c> "d" \\e\nf')).toBe('a\\ \\{b\\}\\ \\|\\ \\<c\\>\\ \\"d\\"\\ \\\\e\\ f');
    });

    test('quotes IDs', () => {
        expect(quoteId('a "b" \\c\nd')).toBe('"a \\"b\\" \\\\c\\nd"');
    });

    test.skipIf(!hasDot)('Graphviz shows escaped text as it is', () => {
        const dot = new DotSetBridge().toTarget(set({
            metadata: { name: 'Odd {name}', version: '1' },
            fields: [{ name: 'a|b <c> "d" \\e', type: 'TEXT' }],
        }));
        const svg = renderSvg(dot);
        expect(svg).toContain('>Odd {name}</text>');
        expect(svg).toContain('>a|b &lt;c&gt; &quot;d&quot; \\e : TEXT</text>');
    });
});
