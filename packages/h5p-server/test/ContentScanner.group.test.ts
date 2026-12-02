import { ContentFileScanner } from '../src/ContentFileScanner';
import { ContentScanner } from '../src/ContentScanner';
import FileLibraryStorage from '../src/implementation/fs/FileLibraryStorage';
import LibraryManager from '../src/LibraryManager';
import { ISemanticsEntry } from '../src/types';

const host = { machineName: 'Example.Host', majorVersion: 1, minorVersion: 0 };
const manager = new LibraryManager(
    new FileLibraryStorage('test/data/libraries')
);
const getSemantics = vi.spyOn(manager, 'getSemantics');
const file: ISemanticsEntry = { name: 'image', type: 'image' };
const text: ISemanticsEntry = { name: 'caption', type: 'text' };
const files = new ContentFileScanner(manager);

it.each([[file], [file, text]].map((fields) => ({ fields })))(
    'reports the location of a null group with $fields.length field(s)',
    async ({ fields }) => {
        getSemantics.mockResolvedValue([
            {
                name: 'items',
                type: 'list',
                field: { name: 'item', type: 'group', fields }
            }
        ]);
        await expect(
            files.scanForFiles({ items: [null] }, host)
        ).rejects.toMatchObject({
            errorId: 'content-group-null',
            httpStatusCode: 400,
            replacements: { path: '$.items[0]' }
        });
    }
);

it('lets callbacks prune a group before inspecting its children', async () => {
    getSemantics.mockResolvedValue([
        { name: 'media', type: 'group', fields: [file, text] }
    ]);
    const stop = vi.fn(() => true);
    await new ContentScanner(manager).scanContent({ media: null }, host, stop);
    expect(stop).toHaveBeenCalledTimes(1);
});

it('scans a populated multi-field group and a flattened single-field group', async () => {
    getSemantics.mockResolvedValue([
        { name: 'media', type: 'group', fields: [file, text] },
        { name: 'cover', type: 'group', fields: [file] },
        { name: 'absent', type: 'group', fields: [file] }
    ]);
    const references = await files.scanForFiles(
        {
            media: { image: { path: 'images/first.png' }, caption: 'Hello' },
            cover: { path: 'images/second.png' }
        },
        host
    );
    expect(references.map(({ filePath }) => filePath)).toEqual([
        'images/first.png',
        'images/second.png'
    ]);
});
