import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';
import { buffer } from 'stream/consumers';
import { withDir } from 'tmp-promise';
import yauzl from 'yauzl-promise';
import yazl from 'yazl';

import PackageImporter from '../src/PackageImporter';

const fixture = 'test/data/validator/valid2.h5p';
const options = {
    includeContent: true,
    includeLibraries: false,
    includeMetadata: false
};

afterEach(() => vi.restoreAllMocks());

it('closes the archive after a failed entry read and reports the stream error', async () => {
    await withDir(
        async ({ path: directory }) => {
            const archive = await yauzl.open(fixture);
            vi.spyOn(yauzl, 'open').mockResolvedValueOnce(archive);
            const error = new Error('unexpected end of file');
            vi.spyOn(
                yauzl.Entry.prototype,
                'openReadStream'
            ).mockResolvedValueOnce(
                new Readable({
                    read() {
                        this.destroy(error);
                    }
                })
            );
            try {
                await expect(
                    PackageImporter.extractPackage(fixture, directory, options)
                ).rejects.toThrow(error.message);
                expect(archive.isOpen).toBe(false);
            } finally {
                await archive.close();
            }
        },
        { unsafeCleanup: true }
    );
});

it.each([
    Object.assign(new Error('invalid compressed data'), {
        code: 'Z_DATA_ERROR'
    }),
    new Error('Too many bytes in the stream. Expected 2, got at least 3.')
])(
    'reports an invalid compressed entry as a package error: %s',
    async (cause) => {
        await withDir(
            async ({ path: directory }) => {
                const archive = await yauzl.open(fixture);
                vi.spyOn(yauzl, 'open').mockResolvedValueOnce(archive);
                vi.spyOn(
                    yauzl.Entry.prototype,
                    'openReadStream'
                ).mockResolvedValueOnce(
                    new Readable({
                        read() {
                            this.destroy(cause);
                        }
                    })
                );
                try {
                    await expect(
                        PackageImporter.extractPackage(
                            fixture,
                            directory,
                            options
                        )
                    ).rejects.toMatchObject({
                        errorId: 'unable-to-unzip',
                        httpStatusCode: 400,
                        cause
                    });
                    expect(archive.isOpen).toBe(false);
                } finally {
                    await archive.close();
                }
            },
            { unsafeCleanup: true }
        );
    }
);

it('reports a truncated DEFLATE entry as an invalid package', async () => {
    await withDir(
        async ({ path: directory }) => {
            const zip = new yazl.ZipFile();
            zip.addBuffer(Buffer.from('{}'), 'content/content.json');
            zip.end();
            const archive = await buffer(zip.outputStream);
            // Shorten the compressed stream without truncating the directory.
            const centralHeader = archive.readUInt32LE(archive.length - 6);
            const compressedSizeOffset = centralHeader + 20;
            const compressedSize = archive.readUInt32LE(compressedSizeOffset);
            archive.writeUInt32LE(compressedSize - 1, compressedSizeOffset);
            const archivePath = path.join(directory, 'truncated-entry.h5p');
            await writeFile(archivePath, archive);

            await expect(
                PackageImporter.extractPackage(archivePath, directory, options)
            ).rejects.toMatchObject({
                errorId: 'unable-to-unzip',
                httpStatusCode: 400,
                cause: { code: 'Z_BUF_ERROR' }
            });
        },
        { unsafeCleanup: true }
    );
});

it('reports a short decompressed entry as an invalid package', async () => {
    await withDir(
        async ({ path: directory }) => {
            const zip = new yazl.ZipFile();
            zip.addBuffer(Buffer.from('{}'), 'content/content.json');
            zip.end();
            const archive = await buffer(zip.outputStream);
            // One entry, no archive comment: the end record points to its central header.
            const centralHeader = archive.readUInt32LE(archive.length - 6);
            archive.writeUInt32LE(12, centralHeader + 24);
            const archivePath = path.join(directory, 'short.h5p');
            await writeFile(archivePath, archive);

            await expect(
                PackageImporter.extractPackage(archivePath, directory, options)
            ).rejects.toMatchObject({
                errorId: 'unable-to-unzip',
                httpStatusCode: 400,
                cause: {
                    message:
                        'Not enough bytes in the stream. Expected 12, got only 2.'
                }
            });
        },
        { unsafeCleanup: true }
    );
});

it('prepares the destination before opening an entry reader', async () => {
    await withDir(
        async ({ path: directory }) => {
            const archive = await yauzl.open(fixture);
            vi.spyOn(yauzl, 'open').mockResolvedValueOnce(archive);
            const openEntry = vi
                .spyOn(yauzl.Entry.prototype, 'openReadStream')
                .mockResolvedValue(Readable.from([]));
            await writeFile(path.join(directory, 'content'), 'existing file');
            try {
                await expect(
                    PackageImporter.extractPackage(fixture, directory, options)
                ).rejects.toMatchObject({ code: 'EEXIST' });
                expect(openEntry).not.toHaveBeenCalled();
                expect(archive.isOpen).toBe(false);
            } finally {
                await archive.close();
            }
        },
        { unsafeCleanup: true }
    );
});

it('closes the archive when a destination file cannot be opened', async () => {
    await withDir(
        async ({ path: directory }) => {
            const archive = await yauzl.open(fixture);
            vi.spyOn(yauzl, 'open').mockResolvedValueOnce(archive);
            await mkdir(path.join(directory, 'content', 'earth.jpg'), {
                recursive: true
            });
            try {
                await expect(
                    PackageImporter.extractPackage(fixture, directory, options)
                ).rejects.toThrow(/EISDIR/);
                expect(archive.isOpen).toBe(false);
                expect(
                    await readFile(
                        path.join(directory, 'content', 'content.json'),
                        'utf8'
                    )
                ).toContain('greeting');
            } finally {
                await archive.close();
            }
        },
        { unsafeCleanup: true }
    );
});
