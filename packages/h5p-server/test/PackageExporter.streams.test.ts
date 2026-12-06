import { once } from 'events';
import { PassThrough, Readable, Writable } from 'stream';
import { setImmediate } from 'timers/promises';

import LibraryManager from '../src/LibraryManager';
import PackageExporter from '../src/PackageExporter';
import type { IContentStorage } from '../src/types';
import User from './User';

function createExporter(
    location: 'content' | 'library',
    getFileStream: (filename: string) => Promise<Readable>
) {
    const library = {
        machineName: 'H5P.Sample',
        majorVersion: 1,
        minorVersion: 0
    };
    const files = ['first.txt', 'second.txt'];
    const manager = {
        getSemantics: async () => [],
        libraryStorage: { getLibrary: async () => ({}) },
        listFiles: async () => (location === 'library' ? files : []),
        getFileStream: (_owner: unknown, filename: string) =>
            getFileStream(filename)
    } as unknown as LibraryManager;
    const storage = {
        contentExists: async () => true,
        getParameters: async () => ({}),
        getMetadata: async () => ({
            mainLibrary: library.machineName,
            preloadedDependencies: [library]
        }),
        listFiles: async () => (location === 'content' ? files : []),
        getFileStream: (_owner: unknown, filename: string) =>
            getFileStream(filename)
    } as unknown as IContentStorage;
    return new PackageExporter(manager, storage, {
        exportMaxContentPathLength: 255
    });
}

it.each(['content', 'library'] as const)(
    'aborts an export when an open %s file later fails',
    async (location) => {
        const first = new PassThrough();
        const second = new PassThrough();
        const reading = once(first, 'resume');
        const exporter = createExporter(location, async (name) =>
            name === 'first.txt' ? first : second
        );
        const output = new Writable({
            write: (_data, _encoding, done) => done()
        });
        const cause = new Error('storage read failed');
        // Observe the source as well so an unhandled error cannot terminate the test.
        first.once('error', () => {});
        await exporter.createPackage('1', output, new User());
        expect(output.writableFinished).toBe(false);
        await reading;
        const observed = vi.fn();
        output.once('error', observed);
        first.write('one chunk');
        first.destroy(cause);
        await setImmediate();

        expect(observed).toHaveBeenCalledExactlyOnceWith(cause);
        expect(output.destroyed).toBe(true);
        expect(output.writableFinished).toBe(false);
        expect(second.destroyed).toBe(true);
    }
);

it('rejects setup with an entry error while another file is opening', async () => {
    const first = new PassThrough();
    first.once('error', () => {});
    const reading = once(first, 'resume');
    const second = new PassThrough();
    let finishOpening: (stream: Readable) => void;
    const pending = new Promise<Readable>((resolve) => {
        finishOpening = resolve;
    });
    const exporter = createExporter('content', async (name) =>
        name === 'first.txt' ? first : pending
    );
    const output = new Writable({ write: (_data, _encoding, done) => done() });
    const cause = new Error('storage read failed during setup');
    const rejected = vi.fn();
    const setup = exporter
        .createPackage('1', output, new User())
        .catch(rejected);
    await reading;
    first.write('one chunk');
    first.destroy(cause);
    await setImmediate();
    try {
        expect(rejected).toHaveBeenCalledExactlyOnceWith(cause);
        expect(output.destroyed).toBe(false);
    } finally {
        finishOpening(second);
        await setup;
        await setImmediate();
        output.destroy();
    }
    expect(second.destroyed).toBe(true);
});

it('cleans up queued readers if the destination closes during an export', async () => {
    const first = new PassThrough();
    const second = new PassThrough();
    const exporter = createExporter('content', async (name) =>
        name === 'first.txt' ? first : second
    );
    const output = new Writable({ write: (_data, _encoding, done) => done() });
    await exporter.createPackage('1', output, new User());
    output.destroy();
    await setImmediate();
    expect(first.destroyed).toBe(true);
    expect(second.destroyed).toBe(true);
});

it('keeps an opening failure on the setup promise', async () => {
    const cause = new Error('storage could not open file');
    const exporter = createExporter('content', async () => {
        throw cause;
    });
    const output = new Writable({ write: (_data, _encoding, done) => done() });
    await expect(exporter.createPackage('1', output, new User())).rejects.toBe(
        cause
    );
    expect(output.destroyed).toBe(false);
    output.destroy();
});
