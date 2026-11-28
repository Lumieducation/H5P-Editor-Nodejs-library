import { ContentScanner } from '../src/ContentScanner';
import FileLibraryStorage from '../src/implementation/fs/FileLibraryStorage';
import LibraryManager from '../src/LibraryManager';
import LibraryName from '../src/LibraryName';
import { ISemanticsEntry } from '../src/types';

const host = LibraryName.fromUberName('Test.Host-1.0');
const field = (name: string): ISemanticsEntry => ({ name, type: 'text' });
const semantics: Record<string, ISemanticsEntry[]> = {
    'Test.Host-1.0': [
        {
            name: 'items',
            type: 'list',
            field: { name: 'item', type: 'library' }
        }
    ],
    'Test.Child-1.0': [field('first')],
    'Test.Child-1.1': [field('second')]
};
const params = {
    items: ['1.0', '1.1', '1.0'].map((version, i) => ({
        library: `Test.Child ${version}`,
        params: { first: i, second: i, updated: i }
    }))
};

it('reads each version once per scan and refreshes it on the next scan', async () => {
    const storage = new FileLibraryStorage('test/data/libraries');
    const files = structuredClone(semantics);
    const read = vi
        .spyOn(storage, 'getFileAsJson')
        .mockImplementation(async (library) =>
            structuredClone(files[LibraryName.toUberName(library)])
        );
    const scanner = new ContentScanner(new LibraryManager(storage));
    const scan = async () => {
        const fields: string[] = [];
        await scanner.scanContent(params, host, (entry, _value, path) => {
            if (entry.type === 'text') {
                fields.push(path);
                entry.type = 'number';
            }
            return false;
        });
        return fields;
    };
    const paths = [
        '$.items[0].params.first',
        '$.items[1].params.second',
        '$.items[2].params.first'
    ];
    expect(await scan()).toEqual(paths);
    expect(read).toHaveBeenCalledTimes(3);

    files['Test.Child-1.0'] = [field('updated')];
    const updatedPaths = paths.map((path) => path.replace('first', 'updated'));
    expect(await Promise.all([scan(), scan()])).toEqual([
        updatedPaths,
        updatedPaths
    ]);
    expect(read).toHaveBeenCalledTimes(9);
});

it('runs dynamic semantics hooks on independent inputs for each occurrence', async () => {
    const storage = new FileLibraryStorage('test/data/libraries');
    const read = vi
        .spyOn(storage, 'getFileAsJson')
        .mockImplementation(async (library) =>
            structuredClone(semantics[LibraryName.toUberName(library)])
        );
    const originals: string[] = [];
    const manager = new LibraryManager(
        storage,
        undefined,
        (library, entries) => {
            if (library.machineName === 'Test.Child') {
                originals.push(entries[0].name);
                entries[0].name = 'updated';
            }
            return entries;
        }
    );
    const scanner = new ContentScanner(manager);
    const visited: number[] = [];
    await scanner.scanContent(params, host, (entry, value) => {
        if (entry.type === 'text') visited.push(value);
        return false;
    });
    expect(originals).toEqual(['first', 'second', 'first']);
    expect(visited).toEqual([0, 1, 2]);
    expect(read).toHaveBeenCalledTimes(3);
});
