import { createWriteStream } from 'fs';
import { readFile, stat } from 'fs/promises';
import path from 'path';
import promisepipe from 'promisepipe';
import { BufferWritableMock } from 'stream-mock';
import { withDir, withFile } from 'tmp-promise';

import LibraryName from '../src/LibraryName';
import {
    FileSanitizerResult,
    H5PFile,
    IContentMetadata,
    IContentStorage,
    IEditorModel,
    IFileMalwareScanner,
    IFileSanitizer,
    IH5PConfig,
    IH5PEditorOptions,
    IKeyValueStorage,
    ILibraryFileUrlResolver,
    ILibraryStorage,
    ITemporaryFileStorage,
    MalwareScanResult
} from '../src/types';

import { fsImplementations, H5PEditor } from '../src';
import H5PConfig from '../src/implementation/H5PConfig';
import UrlGenerator from '../src/UrlGenerator';
import { validatePackage } from './helpers/PackageValidatorHelper';
import User from './User';

import MockContentUserDataStorage from './__mocks__/ContentUserDataStorage';

describe('H5PEditor', () => {
    const mockContentUserDataStorage = new MockContentUserDataStorage();
    function createH5PEditor(
        tempPath: string,
        options?: { withUrlGenerator?: boolean },
        editorOptions?: IH5PEditorOptions
    ): {
        config: IH5PConfig;
        contentStorage: IContentStorage;
        h5pEditor: H5PEditor;
        keyValueStorage: IKeyValueStorage;
        libraryFileUrlResolver: ILibraryFileUrlResolver;
        libraryStorage: ILibraryStorage;
        temporaryStorage: ITemporaryFileStorage;
    } {
        const keyValueStorage = new fsImplementations.InMemoryStorage();
        const config = new H5PConfig(keyValueStorage);
        const libraryStorage = new fsImplementations.FileLibraryStorage(
            path.join(tempPath, 'libraries')
        );
        const contentStorage = new fsImplementations.FileContentStorage(
            path.join(tempPath, 'content')
        );
        const libraryFileUrlResolver = (): string => '';
        const temporaryStorage =
            new fsImplementations.DirectoryTemporaryFileStorage(
                path.join(tempPath, 'tmp')
            );

        const h5pEditor = new H5PEditor(
            keyValueStorage,
            config,
            libraryStorage,
            contentStorage,
            temporaryStorage,
            undefined,
            options?.withUrlGenerator
                ? new UrlGenerator(config, {
                      protectAjax: true,
                      protectContentUserData: true,
                      protectSetFinished: true,
                      queryParamGenerator: (user) => ({
                          name: '_csrf',
                          value: 'token'
                      })
                  })
                : undefined,
            editorOptions,
            mockContentUserDataStorage
        );

        return {
            config,
            contentStorage,
            h5pEditor,
            keyValueStorage,
            libraryFileUrlResolver,
            libraryStorage,
            temporaryStorage
        };
    }

    const mockupMetadata: IContentMetadata = {
        embedTypes: ['div'],
        language: 'und',
        license: 'U',
        mainLibrary: 'H5P.GreetingCard',
        preloadedDependencies: [
            {
                machineName: 'H5P.GreetingCard',
                majorVersion: 1,
                minorVersion: 0
            }
        ],
        title: 'Greeting card',
        defaultLanguage: 'en'
    };

    const mockupMainLibraryName = LibraryName.toUberName(
        mockupMetadata.preloadedDependencies[0],
        {
            useWhitespace: true
        }
    );

    const mockupParametersWithoutImage = {
        greeting: 'Hello world!'
    };

    const mockupParametersWithImage = {
        greeting: 'Hello world!',
        image: {
            copyright: { license: 'U' },
            height: 300,
            path: 'earth.jpg',
            width: 300
        }
    };

    it('rejects an excluded editor upload extension as a client error', async () => {
        await withDir(
            async ({ path: tempPath }) => {
                const { config, h5pEditor, temporaryStorage } =
                    createH5PEditor(tempPath);
                config.contentWhitelist = 'png';
                const data = await readFile(
                    'test/data/sample-content/content/earth.jpg'
                );
                const store = vi.spyOn(temporaryStorage, 'saveFile');
                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        { name: 'image', type: 'image' },
                        {
                            name: 'sample.jpg',
                            mimetype: 'image/jpeg',
                            data,
                            size: data.length
                        },
                        new User()
                    )
                ).rejects.toMatchObject({
                    errorId: 'not-in-whitelist',
                    httpStatusCode: 400,
                    replacements: {
                        filename: 'sample.jpg',
                        'files-allowed': 'png'
                    }
                });
                expect(store).not.toHaveBeenCalled();
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('stores content files for unsaved content and returns it', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                expect(savedFilePath).toBeDefined();
                expect(savedFilePath.endsWith('#tmp')).toBeTruthy();
                const cleanSavedFilePath = savedFilePath.substr(
                    0,
                    savedFilePath.length - 4
                );

                const returnedStream = await h5pEditor.getContentFileStream(
                    undefined,
                    cleanSavedFilePath,
                    user
                );

                expect(returnedStream).toBeDefined();

                const mockWriteStream1 = new BufferWritableMock();
                const onFinish1 = vi.fn();
                mockWriteStream1.on('finish', onFinish1);
                await promisepipe(returnedStream, mockWriteStream1);
                expect(onFinish1).toHaveBeenCalled();
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('stores content files with UPPERCASE extensions', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.JPG',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                expect(savedFilePath).toBeDefined();
                expect(savedFilePath.endsWith('#tmp')).toBeTruthy();
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('sanitizes uploaded files when configured to do so', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockSanitizer: IFileSanitizer = {
                    name: 'Mock sanitizer',
                    sanitize: async () => FileSanitizerResult.Sanitized
                };
                const sanitizeSpy = vi.spyOn(mockSanitizer, 'sanitize');

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    fileSanitizers: [mockSanitizer]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const file: H5PFile = {
                    data: undefined,
                    mimetype: 'image/jpeg',
                    name: 'earth.JPG',
                    tempFilePath: originalPath,
                    size: (await stat(originalPath)).size
                };

                // perform action
                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    file,
                    new User()
                );

                // check result: sanitizers only implementing the path-based
                // `sanitize` method are called with the temp file path (not
                // the whole file object) plus the original filename.
                expect(sanitizeSpy).toHaveBeenCalledWith(
                    originalPath,
                    'earth.JPG'
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('sanitizes file.data (not the stale tempFilePath) when both are present on the upload', async () => {
        // Regression test: if an upload middleware populates both
        // file.data and file.tempFilePath, the sanitizer must operate on
        // file.data, since that is what actually gets persisted
        // (saveContentFile prefers file.data whenever it carries content).
        // Sanitizing only the temp file while storing the buffer would let
        // unsanitized content slip through.
        await withDir(
            async ({ path: tempDirPath }) => {
                const sanitizeBufferCalls: string[] = [];
                const mockSanitizer: IFileSanitizer = {
                    name: 'Mock buffer sanitizer',
                    sanitize: async () => {
                        throw new Error(
                            'sanitize(path) should not be called when file.data is present'
                        );
                    },
                    sanitizeBuffer: async (file) => {
                        sanitizeBufferCalls.push(file.name);
                        return FileSanitizerResult.Sanitized;
                    }
                };

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    fileSanitizers: [mockSanitizer]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const file: H5PFile = {
                    data: fileBuffer,
                    // A tempFilePath pointing at a different, stale file is
                    // also present, as some upload middlewares do.
                    tempFilePath: originalPath,
                    mimetype: 'image/jpeg',
                    name: 'earth.jpg',
                    size: fileBuffer.length
                };

                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    file,
                    new User()
                );

                expect(sanitizeBufferCalls).toEqual(['earth.jpg']);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('checks if all sanitizers are called', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockSanitizer1: IFileSanitizer = {
                    name: 'Mock sanitizer 1',
                    sanitize: async () => FileSanitizerResult.Sanitized
                };
                const mockSanitizer2: IFileSanitizer = {
                    name: 'Mock sanitizer 2',
                    sanitize: async () => FileSanitizerResult.Sanitized
                };
                const sanitizeSpy1 = vi.spyOn(mockSanitizer1, 'sanitize');
                const sanitizeSpy2 = vi.spyOn(mockSanitizer2, 'sanitize');

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    fileSanitizers: [mockSanitizer1, mockSanitizer2]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );

                // perform action
                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        mimetype: 'image/jpeg',
                        name: 'earth.JPG',
                        tempFilePath: originalPath,
                        size: (await stat(originalPath)).size
                    },
                    new User()
                );

                // check result
                expect(sanitizeSpy1).toHaveBeenCalled();
                expect(sanitizeSpy2).toHaveBeenCalled();
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects SVG content disguised as a JPEG file (via buffer)', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                const maliciousContent = Buffer.from(
                    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
                );

                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        {
                            name: 'image',
                            type: 'image'
                        },
                        {
                            data: maliciousContent,
                            mimetype: 'image/jpeg',
                            name: 'malicious.jpg',
                            size: maliciousContent.length
                        },
                        user
                    )
                ).rejects.toThrow('upload-validation-error');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects HTML content disguised as a PNG file (via buffer)', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                const maliciousContent = Buffer.from(
                    '<html><body><script>alert(1)</script></body></html>'
                );

                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        {
                            name: 'image',
                            type: 'image'
                        },
                        {
                            data: maliciousContent,
                            mimetype: 'image/png',
                            name: 'malicious.png',
                            size: maliciousContent.length
                        },
                        user
                    )
                ).rejects.toThrow('upload-validation-error');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects SVG content disguised as a JPEG file (via tempFilePath)', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                // Create a temp file with malicious content
                await withFile(
                    async ({ path: maliciousFilePath }) => {
                        const maliciousContent =
                            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
                        const writeStream =
                            createWriteStream(maliciousFilePath);
                        await new Promise<void>((resolve, reject) => {
                            writeStream.on('error', reject);
                            writeStream.on('finish', resolve);
                            writeStream.end(maliciousContent);
                        });

                        await expect(
                            h5pEditor.saveContentFile(
                                undefined,
                                {
                                    name: 'image',
                                    type: 'image'
                                },
                                {
                                    mimetype: 'image/jpeg',
                                    name: 'malicious.jpg',
                                    tempFilePath: maliciousFilePath,
                                    size: maliciousContent.length
                                },
                                user
                            )
                        ).rejects.toThrow('upload-validation-error');
                    },
                    { postfix: '.jpg' }
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects GIF content disguised as a PNG file', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                // GIF87a header - valid GIF but claimed as PNG
                const gifContent = Buffer.from([
                    0x47, 0x49, 0x46, 0x38, 0x37, 0x61, 0x01, 0x00, 0x01, 0x00,
                    0x00, 0x00, 0x00, 0x3b
                ]);

                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        {
                            name: 'image',
                            type: 'image'
                        },
                        {
                            data: gifContent,
                            mimetype: 'image/png',
                            name: 'fake.png',
                            size: gifContent.length
                        },
                        user
                    )
                ).rejects.toThrow('upload-validation-error');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects file with neither data nor tempFilePath', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        {
                            name: 'image',
                            type: 'image'
                        },
                        {
                            mimetype: 'image/jpeg',
                            name: 'orphan.jpg',
                            size: 100
                        },
                        user
                    )
                ).rejects.toThrow('upload-validation-error');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('scans uploaded files for malware when configured', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockMalwareScanner: IFileMalwareScanner = {
                    name: 'Mock malware scanner',
                    scan: async () => ({ result: MalwareScanResult.Clean })
                };
                const scanSpy = vi.spyOn(mockMalwareScanner, 'scan');

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    malwareScanners: [mockMalwareScanner]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const file: H5PFile = {
                    data: fileBuffer,
                    mimetype: 'image/jpeg',
                    name: 'earth.jpg',
                    size: (await stat(originalPath)).size
                };

                // perform action
                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    file,
                    new User()
                );

                // check result: scanners only implementing the path-based
                // `scan` method receive a temporary file the buffer was
                // written to (with the original extension), not the file
                // object itself.
                expect(scanSpy).toHaveBeenCalledWith(
                    expect.stringMatching(/\.jpg$/)
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('scans file.data (not a stale tempFilePath) via scanBuffer when both are present on the upload', async () => {
        // Regression test: scanForMalware must agree with saveContentFile's
        // persistence precedence (file.data wins whenever present), so a
        // scanner implementing scanBuffer must receive the real buffer
        // rather than being skipped in favor of a stale tempFilePath.
        await withDir(
            async ({ path: tempDirPath }) => {
                const scanBufferCalls: string[] = [];
                const mockMalwareScanner: IFileMalwareScanner = {
                    name: 'Mock buffer malware scanner',
                    scan: async () => {
                        throw new Error(
                            'scan(path) should not be called when file.data is present'
                        );
                    },
                    scanBuffer: async (file) => {
                        scanBufferCalls.push(file.name);
                        return { result: MalwareScanResult.Clean };
                    }
                };

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    malwareScanners: [mockMalwareScanner]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const file: H5PFile = {
                    data: fileBuffer,
                    // A tempFilePath pointing at a different, stale file is
                    // also present, as some upload middlewares do.
                    tempFilePath: originalPath,
                    mimetype: 'image/jpeg',
                    name: 'earth.jpg',
                    size: fileBuffer.length
                };

                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    file,
                    new User()
                );

                expect(scanBufferCalls).toEqual(['earth.jpg']);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('rejects files when malware is found', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockMalwareScanner: IFileMalwareScanner = {
                    name: 'Mock malware scanner',
                    scan: async () => ({
                        result: MalwareScanResult.MalwareFound,
                        viruses: 'TestVirus'
                    })
                };

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    malwareScanners: [mockMalwareScanner]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);

                await expect(
                    h5pEditor.saveContentFile(
                        undefined,
                        {
                            name: 'image',
                            type: 'image'
                        },
                        {
                            data: fileBuffer,
                            mimetype: 'image/jpeg',
                            name: 'infected.jpg',
                            size: (await stat(originalPath)).size
                        },
                        new User()
                    )
                ).rejects.toThrow('upload-malware-found');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('checks if all malware scanners are called', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockScanner1: IFileMalwareScanner = {
                    name: 'Mock scanner 1',
                    scan: async () => ({ result: MalwareScanResult.Clean })
                };
                const mockScanner2: IFileMalwareScanner = {
                    name: 'Mock scanner 2',
                    scan: async () => ({ result: MalwareScanResult.Clean })
                };
                const scanSpy1 = vi.spyOn(mockScanner1, 'scan');
                const scanSpy2 = vi.spyOn(mockScanner2, 'scan');

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    malwareScanners: [mockScanner1, mockScanner2]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);

                // perform action
                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    new User()
                );

                // check result
                expect(scanSpy1).toHaveBeenCalled();
                expect(scanSpy2).toHaveBeenCalled();

                // Both scanners only implement the path-based `scan` method
                // and are given a buffer-only upload, so they must share a
                // single temporary file instead of each writing their own
                // copy of the same buffer.
                const scannedPath1 = scanSpy1.mock.calls[0][0];
                const scannedPath2 = scanSpy2.mock.calls[0][0];
                expect(scannedPath1).toEqual(scannedPath2);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('lets malware scanners implementing scanBuffer use the buffer directly while scanners without it share a single temporary file', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                // setup
                const mockScannerWithBuffer: IFileMalwareScanner = {
                    name: 'Mock scanner with scanBuffer',
                    scan: async () => ({ result: MalwareScanResult.Clean }),
                    scanBuffer: async () => ({
                        result: MalwareScanResult.Clean
                    })
                };
                const mockScannerWithoutBuffer1: IFileMalwareScanner = {
                    name: 'Mock scanner without scanBuffer 1',
                    scan: async () => ({ result: MalwareScanResult.Clean })
                };
                const mockScannerWithoutBuffer2: IFileMalwareScanner = {
                    name: 'Mock scanner without scanBuffer 2',
                    scan: async () => ({ result: MalwareScanResult.Clean })
                };
                const scanBufferSpy = vi.spyOn(
                    mockScannerWithBuffer,
                    'scanBuffer'
                );
                const scanSpyWithBuffer = vi.spyOn(
                    mockScannerWithBuffer,
                    'scan'
                );
                const scanSpy1 = vi.spyOn(mockScannerWithoutBuffer1, 'scan');
                const scanSpy2 = vi.spyOn(mockScannerWithoutBuffer2, 'scan');

                const { h5pEditor } = createH5PEditor(tempDirPath, undefined, {
                    malwareScanners: [
                        mockScannerWithBuffer,
                        mockScannerWithoutBuffer1,
                        mockScannerWithoutBuffer2
                    ]
                });

                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);

                // perform action
                await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    new User()
                );

                // check result: the scanner implementing scanBuffer never
                // falls back to a temporary file...
                expect(scanBufferSpy).toHaveBeenCalled();
                expect(scanSpyWithBuffer).not.toHaveBeenCalled();

                // ...while the scanners without scanBuffer are both called
                // and share the same temporary file.
                expect(scanSpy1).toHaveBeenCalled();
                expect(scanSpy2).toHaveBeenCalled();
                const scannedPath1 = scanSpy1.mock.calls[0][0];
                const scannedPath2 = scanSpy2.mock.calls[0][0];
                expect(scannedPath1).toEqual(scannedPath2);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('saves content and returns the data', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save the content
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    LibraryName.toUberName(
                        mockupMetadata.preloadedDependencies[0],
                        {
                            useWhitespace: true
                        }
                    ),
                    user
                );

                // check if contentId is valid
                expect(contentId).toBeDefined();
                expect(contentId).not.toEqual('');

                // get data we've stored previously and check if everything is in order
                const { h5p, library, params } = await h5pEditor.getContent(
                    contentId,
                    user
                );
                expect(library).toEqual(mockupMainLibraryName);
                expect(params.params).toEqual(mockupParametersWithoutImage);
                expect(params.metadata).toEqual(mockupMetadata);
                expect(h5p).toEqual(mockupMetadata);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('adds files to previously existing content and deletes them again', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save content without an image
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // save image
                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                // put path of image into parameters (like the H5P editor client would)
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object
                await h5pEditor.saveOrUpdateContent(
                    contentId,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // get data we've stored and check if the #tmp tag has been removed from the image
                const { h5p, library, params } = await h5pEditor.getContent(
                    contentId,
                    user
                );
                const newFilename = savedFilePath.substr(
                    0,
                    savedFilePath.length - 4
                );
                expect(params.params.image.path).toEqual(newFilename);

                // check if image is now in permanent storage
                await expect(
                    contentStorage.fileExists(contentId, newFilename)
                ).resolves.toEqual(true);

                // update content type without image
                await h5pEditor.saveOrUpdateContent(
                    contentId,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // check if file was deleted from storage
                await expect(
                    contentStorage.fileExists(contentId, newFilename)
                ).resolves.toEqual(false);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('adds files to previously existing content and deletes them again', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save content without an image
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // save the H5P content object
                await h5pEditor.saveOrUpdateContent(
                    contentId,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                expect(
                    mockContentUserDataStorage.deleteInvalidatedContentUserData
                ).toHaveBeenCalledWith(contentId);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('produces two identical copies with dependent files if the user presses "save" twice on unsaved content', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save image
                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                // put path of image into parameters (like the H5P editor client would)
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object
                const contentId1 = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // we write the filename into the path again as it was modified by the previous call to saveH5P
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object a second time
                const contentId2 = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // we pressed save twice, so the content should have been saved to two different places
                expect(contentId1).not.toEqual(contentId2);

                // expect the image to be present in both pieces of content
                const cleanFilePath = savedFilePath.substr(
                    0,
                    savedFilePath.length - 4
                );
                await expect(
                    contentStorage.fileExists(contentId1, cleanFilePath)
                ).resolves.toEqual(true);
                await expect(
                    contentStorage.fileExists(contentId2, cleanFilePath)
                ).resolves.toEqual(true);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('gracefully changes temporary paths to regular paths if the user presses "save" twice on already saved content', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save content without an image
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // save image
                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                // check if the temporary file can be read
                const cleanFilePath = savedFilePath.substr(
                    0,
                    savedFilePath.length - 4
                );
                const fileStream =
                    await h5pEditor.temporaryFileManager.getFileStream(
                        cleanFilePath,
                        user
                    );
                await expect(fileStream).toBeDefined();
                if ((fileStream as any).close) {
                    (fileStream as any).close();
                }

                // put path of image into parameters (like the H5P editor client would)
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object
                await h5pEditor.saveOrUpdateContent(
                    contentId,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // the temporary file must have been deleted
                await expect(
                    h5pEditor.temporaryFileManager.getFileStream(
                        cleanFilePath,
                        user
                    )
                ).rejects.toThrow();

                // we write the filename into the path again as it was modified by the previous call to saveH5P
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object a second time
                await h5pEditor.saveOrUpdateContent(
                    contentId,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );
                // expect the image to be exist in the content
                await expect(
                    contentStorage.fileExists(contentId, cleanFilePath)
                ).resolves.toEqual(true);

                // the temporary file marker must not be present in the content parameters
                const { params } = await h5pEditor.getContent(contentId, user);
                expect(params.params.image.path).toEqual(cleanFilePath);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('copies pasted image from saved content', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save image
                const originalPath = path.resolve(
                    'test/data/sample-content/content/earth.jpg'
                );
                const fileBuffer = await readFile(originalPath);
                const { path: savedFilePath } = await h5pEditor.saveContentFile(
                    undefined,
                    {
                        name: 'image',
                        type: 'image'
                    },
                    {
                        data: fileBuffer,
                        mimetype: 'image/jpeg',
                        name: 'earth.jpg',
                        size: (await stat(originalPath)).size
                    },
                    user
                );

                // put path of image into parameters (like the H5P editor client would)
                mockupParametersWithImage.image.path = savedFilePath;

                // save the H5P content object
                const contentId1 = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // remove the #tmp tag
                const cleanSavedFilePath = savedFilePath.substr(
                    0,
                    savedFilePath.length - 4
                );

                // save pasted content
                const pastedMockupParametersWithImage = {
                    greeting: 'Hello pasted!',
                    image: {
                        copyright: { license: 'U' },
                        height: 300,
                        path: `../content/${contentId1}/${cleanSavedFilePath}`,
                        width: 300
                    }
                };
                const contentId2 = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    pastedMockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                // check if newly saved content has a different file name than the original (to prevent collisions)
                const { params: params2 } = await h5pEditor.getContent(
                    contentId2,
                    user
                );
                expect(params2.params.image.path).not.toEqual(
                    cleanSavedFilePath
                );
                // check if the relative path was removed
                expect(params2.params.image.path.startsWith('../')).toBeFalsy();

                // check if first saved content still has content file
                await expect(
                    contentStorage.fileExists(contentId1, cleanSavedFilePath)
                ).resolves.toEqual(true);

                // check if second saved content has copy of content file
                await expect(
                    contentStorage.fileExists(
                        contentId2,
                        params2.params.image.path
                    )
                ).resolves.toEqual(true);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('ignores relative paths in content', async () => {
        // This tests deals with the unlikely case that something went
        // wrong after pasting a file into the new content. For example the
        // source could have been deleted after the image was pasted. This can
        // lead to unresolved relative paths remaining in the "path" property of
        // images, videos, etc. The library should remove references to relative
        // paths it can't resolve.
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, contentStorage } =
                    createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                mockupParametersWithImage.image.path =
                    '../deletedContent/images/image.jpg';

                // save the H5P content object
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithImage,
                    mockupMetadata,
                    mockupMainLibraryName,
                    user
                );

                const newParameters = await h5pEditor.getContent(contentId);
                expect(newParameters.params.params.image.path).toEqual('');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('returns a helpful error if libraryName is invalid', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath);
                const user = new User();

                // save the content
                await expect(
                    h5pEditor.saveOrUpdateContent(
                        undefined,
                        mockupParametersWithoutImage,
                        mockupMetadata,
                        'abc',
                        user
                    )
                ).rejects.toThrow('invalid-main-library-name');
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it.each([
        [
            {},
            {
                schemaPath: '#/required',
                keyword: 'required',
                missingProperty: 'title'
            }
        ],
        [
            { title: 'Example', authors: [{ name: 'Example' }] },
            {
                schemaPath: '#/properties/authors/items/required',
                keyword: 'required',
                missingProperty: 'role'
            }
        ],
        [
            { title: 'Example', license: 'synthetic-invalid-license' },
            { schemaPath: '#/properties/license/pattern', keyword: 'pattern' }
        ]
    ])(
        'reports the violated metadata rule before storage',
        async (metadata, cause) => {
            await withDir(
                async ({ path: tempDirPath }) => {
                    const { contentStorage, h5pEditor } =
                        createH5PEditor(tempDirPath);
                    const store = vi.spyOn(contentStorage, 'addContent');
                    const saving = h5pEditor.saveOrUpdateContent(
                        undefined,
                        mockupParametersWithoutImage,
                        metadata as IContentMetadata,
                        'H5P.GreetingCard 1.0',
                        new User()
                    );
                    await expect(saving).rejects.toThrow(
                        'Metadata does not conform to schema.'
                    );
                    await expect(saving).rejects.toHaveProperty('cause', cause);
                    expect(store).not.toHaveBeenCalled();
                },
                { keep: false, unsafeCleanup: true }
            );
        }
    );

    it('saving content returns a valid H5P package', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor, config } = createH5PEditor(tempDirPath);
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save the content
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    {
                        embedTypes: ['iframe'],
                        language: 'und',
                        mainLibrary: 'H5P.GreetingCard',
                        preloadedDependencies: [
                            {
                                machineName: 'H5P.GreetingCard',
                                majorVersion: 1,
                                minorVersion: 0
                            }
                        ],
                        title: 'Greeting card',
                        defaultLanguage: 'en',
                        license: 'U'
                    },
                    'H5P.GreetingCard 1.0',
                    user
                );

                // export to H5P package in a temporary file
                await withFile(
                    async ({ path: h5pFilePath }) => {
                        const writeStream = createWriteStream(h5pFilePath);
                        const packageFinishedPromise = new Promise<void>(
                            (resolve) => {
                                writeStream.on('close', () => {
                                    resolve();
                                });
                            }
                        );
                        await h5pEditor.exportContent(
                            contentId,
                            writeStream,
                            user
                        );
                        await packageFinishedPromise;
                        writeStream.close();

                        // check if saved H5P package is valid
                        await expect(
                            validatePackage(
                                h5pEditor.libraryManager,
                                config,
                                h5pFilePath,
                                true,
                                true
                            )
                        ).resolves.toEqual(true);
                    },
                    { keep: false, postfix: '.h5p' }
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('generates AJAX urls with CSRF token', async () => {
        await withDir(
            async ({ path: tempDirPath }) => {
                const { h5pEditor } = createH5PEditor(tempDirPath, {
                    withUrlGenerator: true
                });
                const user = new User();

                // install the test library so that we can work with the test content we want to upload
                await h5pEditor.libraryManager.installFromDirectory(
                    path.resolve(
                        'test/data/sample-content/H5P.GreetingCard-1.0'
                    )
                );

                // save the content
                const contentId = await h5pEditor.saveOrUpdateContent(
                    undefined,
                    mockupParametersWithoutImage,
                    mockupMetadata,
                    LibraryName.toUberName(
                        mockupMetadata.preloadedDependencies[0],
                        {
                            useWhitespace: true
                        }
                    ),
                    user
                );

                h5pEditor.setRenderer((model) => model);
                const editorModel: IEditorModel = await h5pEditor.render(
                    contentId,
                    'en',
                    user
                );
                expect(editorModel.integration.ajaxPath).toEqual(
                    '/h5p/ajax?_csrf=token&action='
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });
});
