// Note: This test will be ignored by normal test runners. You must execute
// npm run test:h5p-mongos3 to run it!
// It requires a running MongoDB and S3 instance!

import { S3 } from '@aws-sdk/client-s3';
import { Db, Collection, MongoClient, ObjectId } from 'mongodb';
import path from 'path';
import { BufferWritableMock, BufferReadableMock } from 'stream-mock';
import promisepipe from 'promisepipe';
import { createReadStream } from 'fs';
import { readFile, stat } from 'fs/promises';
import { buffer } from 'stream/consumers';

import { IContentMetadata } from '@lumieducation/h5p-server';

import MongoS3ContentStorage from '../src/MongoS3ContentStorage';
import User from './User';
import initS3 from '../src/initS3';
import { emptyAndDeleteBucket } from './s3-utils';

describe('MongoS3ContentStorage', () => {
    const stubMetadata: IContentMetadata = {
        embedTypes: ['div'],
        language: 'en',
        mainLibrary: 'H5P.Test',
        preloadedDependencies: [
            {
                machineName: 'H5P.Test',
                majorVersion: 1,
                minorVersion: 0
            }
        ],
        title: 'Title',
        defaultLanguage: 'en',
        license: 'U'
    };
    const stubParameters = {
        foo: 'bar',
        baz: 1
    };
    const stubUser = new User();
    const stubImagePath = path.resolve(
        'test/data/sample-content/content/earth.jpg'
    );
    const stubJsonPath = path.resolve(
        'test/data/sample-content/content/content.json'
    );

    let mongo: Db;
    let mongoClient: MongoClient;
    let mongoCollection: Collection<any>;
    let s3: S3;
    let bucketName: string;
    let collectionName: string;
    let counter = 0;
    let testId: string;
    let storage: MongoS3ContentStorage;

    beforeAll(async () => {
        testId = new ObjectId().toHexString();
        s3 = initS3({
            credentials: {
                accessKeyId: 'minioaccesskey',
                secretAccessKey: 'miniosecret'
            },
            endpoint: 'http://localhost:9000',
            region: 'us-east-1',
            forcePathStyle: true
        });
        mongoClient = await MongoClient.connect('mongodb://localhost:27017', {
            auth: {
                username: 'root',
                password: 'h5pnodejs'
            },
            ignoreUndefined: true
        });
        mongo = mongoClient.db('h5pintegrationtest');
    });

    beforeEach(async () => {
        counter += 1;
        bucketName = `${testId}bucket${counter}`;
        await emptyAndDeleteBucket(s3, bucketName);
        await s3.createBucket({
            Bucket: bucketName
        });
        collectionName = `${testId}collection${counter}`;
        try {
            await mongo.dropCollection(collectionName);
        } catch {
            // We do nothing, as we just want to make sure the collection doesn't
            // exist.
        }
        mongoCollection = mongo.collection(collectionName);
        storage = new MongoS3ContentStorage(s3, mongoCollection, {
            s3Bucket: bucketName
        });
    });

    afterEach(async () => {
        await emptyAndDeleteBucket(s3, bucketName);
        try {
            await mongo.dropCollection(collectionName);
        } catch {
            // If a test didn't create a collection, it can't be deleted.
        }
    });

    afterAll(async () => {
        await mongoClient.close();
    });

    it.each([401, 403, 404])(
        'keeps inaccessible content files hidden for HTTP %i',
        async (status) => {
            const head = vi.spyOn(s3, 'headObject').mockRejectedValue({
                $metadata: { httpStatusCode: status }
            });
            try {
                await expect(
                    storage.fileExists('example', 'sample.jpg')
                ).resolves.toBe(false);
                await expect(
                    storage.getFileStats('example', 'sample.jpg', stubUser)
                ).rejects.toMatchObject({
                    errorId: 'content-file-missing',
                    httpStatusCode: 404
                });
            } finally {
                head.mockRestore();
            }
        }
    );

    it.each([
        { $metadata: { httpStatusCode: 503 } },
        new Error('synthetic connection error')
    ])(
        'reports a failed content file lookup without treating the file as absent',
        async (error) => {
            const head = vi.spyOn(s3, 'headObject').mockRejectedValue(error);
            const expected = {
                errorId: 'mongo-s3-content-storage:head-error',
                httpStatusCode: 500
            };
            try {
                await expect(
                    storage.fileExists('example', 'sample.jpg')
                ).rejects.toMatchObject(expected);
                await expect(
                    storage.getFileStats('example', 'sample.jpg', stubUser)
                ).rejects.toMatchObject(expected);
            } finally {
                head.mockRestore();
            }
        }
    );

    it('reports an overlong content key as absent before sending a HEAD', async () => {
        const head = vi.spyOn(s3, 'headObject');
        try {
            const filename = 'a'.repeat(1025);
            await expect(storage.fileExists('example', filename)).resolves.toBe(
                false
            );
            await expect(
                storage.getFileStats('example', filename, stubUser)
            ).rejects.toMatchObject({
                errorId: 'content-file-missing',
                httpStatusCode: 404
            });
            expect(head).not.toHaveBeenCalled();
        } finally {
            head.mockRestore();
        }
    });

    it('initializes and returns empty values or throws exceptions', async () => {
        await expect(storage.listContent()).resolves.toEqual([]);
        await expect(
            storage.contentExists(new ObjectId().toHexString())
        ).resolves.toEqual(false);
        await expect(
            storage.listFiles(new ObjectId().toHexString(), new User())
        ).resolves.toEqual([]);
        await expect(
            storage.fileExists(new ObjectId().toHexString(), 'test.jpg')
        ).resolves.toEqual(false);
        await expect(
            storage.getParameters(new ObjectId().toHexString())
        ).rejects.toThrow('mongo-s3-content-storage:content-not-found');
        await expect(
            storage.getMetadata(new ObjectId().toHexString())
        ).rejects.toThrow('mongo-s3-content-storage:content-not-found');
    });

    it('stores parameters and metadata and lets you retrieve them', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            new User()
        );
        expect(contentId).toBeDefined();

        const reads = vi.spyOn(mongoCollection, 'findOne');
        const retrievedMetadata = await storage.getMetadata(contentId);
        expect(retrievedMetadata).toEqual(stubMetadata);
        await expect(reads.mock.results[0].value).resolves.toEqual({
            metadata: stubMetadata
        });

        const retrievedParameters = await storage.getParameters(contentId);
        expect(retrievedParameters).toEqual(stubParameters);
        await expect(reads.mock.results[1].value).resolves.toEqual({
            parameters: stubParameters
        });
    });

    it('updates content objects', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const newMetadata = { ...stubMetadata, author: 'lumi' };
        const newParameters = { ...stubParameters, newProperty: true };

        const contentId2 = await storage.addContent(
            newMetadata,
            newParameters,
            stubUser,
            contentId
        );
        expect(contentId).toEqual(contentId2);

        const retrievedMetadata = await storage.getMetadata(contentId);
        expect(retrievedMetadata).toMatchObject(newMetadata);

        const retrievedParameters = await storage.getParameters(contentId);
        expect(retrievedParameters).toMatchObject(newParameters);
    });

    it.each(['insert', 'replace'])(
        'preserves the database cause of a failed content %s',
        async (operation) => {
            await mongoCollection.createIndex(
                { 'metadata.title': 1 },
                { unique: true }
            );
            await storage.addContent(stubMetadata, stubParameters, stubUser);
            const otherId =
                operation === 'replace'
                    ? await storage.addContent(
                          { ...stubMetadata, title: 'Other title' },
                          stubParameters,
                          stubUser
                      )
                    : undefined;

            const write = storage.addContent(
                stubMetadata,
                stubParameters,
                stubUser,
                otherId
            );
            await expect(write).rejects.toMatchObject({
                errorId: 'mongo-s3-content-storage:mongo-add-update-error',
                httpStatusCode: 500,
                replacements: {},
                cause: { code: 11000 }
            });
            const error = await write.catch((err) => err);
            expect(Object.keys(error)).not.toContain('cause');
            expect(error.message).toBe(
                'mongo-s3-content-storage:mongo-add-update-error'
            );
        }
    );

    it('deletes content objects', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            new User()
        );

        await expect(storage.contentExists(contentId)).resolves.toBe(true);
        await storage.deleteContent(contentId);
        await expect(storage.contentExists(contentId)).resolves.toBe(false);
    });

    it('lists added content', async () => {
        const contentId1 = await storage.addContent(
            stubMetadata,
            stubParameters,
            new User()
        );
        const contentId2 = await storage.addContent(
            stubMetadata,
            stubParameters,
            new User()
        );
        const contentId3 = await storage.addContent(
            stubMetadata,
            stubParameters,
            new User()
        );

        const list = await storage.listContent();
        expect(list).toMatchObject([contentId1, contentId2, contentId3]);
    });

    it('adds files, returns its size and a stream to them', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'testfile1.jpg';
        await expect(storage.fileExists(contentId, filename)).resolves.toEqual(
            false
        );
        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubJsonPath),
            stubUser
        );
        await expect(storage.fileExists(contentId, filename)).resolves.toEqual(
            true
        );

        const fsStats = await stat(stubJsonPath);
        const s3Stats = await storage.getFileStats(
            contentId,
            filename,
            stubUser
        );
        expect(s3Stats.size).toEqual(fsStats.size);

        const returnedStream = await storage.getFileStream(
            contentId,
            filename,
            stubUser
        );

        const mockWriteStream1 = new BufferWritableMock();
        const onFinish1 = vi.fn();
        mockWriteStream1.on('finish', onFinish1);
        await promisepipe(returnedStream, mockWriteStream1);
        expect(onFinish1).toHaveBeenCalled();
    });

    it('identifies a missing object on full and ranged reads after a successful stat', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'sample.jpg';
        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubImagePath),
            stubUser
        );
        await expect(
            storage.getFileStats(contentId, filename, stubUser)
        ).resolves.toMatchObject({
            size: (await stat(stubImagePath)).size
        });
        await storage.deleteFile(contentId, filename);

        const missing = {
            errorId: 'content-file-missing',
            httpStatusCode: 404,
            replacements: { contentId, filename }
        };
        await expect(
            storage.getFileStream(contentId, filename, stubUser)
        ).rejects.toMatchObject(missing);
        await expect(
            storage.getFileStream(contentId, filename, stubUser, 0, 9)
        ).rejects.toMatchObject(missing);
    });

    it('retains the upstream HTTP status on a rejected content upload', async () => {
        const missingBucket = new MongoS3ContentStorage(s3, mongoCollection, {
            s3Bucket: `${bucketName}-missing`
        });
        await expect(
            missingBucket.addFile(
                'example',
                'sample.jpg',
                createReadStream(stubImagePath),
                stubUser
            )
        ).rejects.toMatchObject({
            errorId: 'mongo-s3-content-storage:s3-upload-error',
            httpStatusCode: 500,
            debugMessage: 'S3 returned HTTP 404'
        });
    });

    it('keeps a local content upload read failure free of upstream status', async () => {
        await expect(
            storage.addFile(
                'example',
                'sample.jpg',
                createReadStream(`${stubImagePath}.missing`),
                stubUser
            )
        ).rejects.toMatchObject({
            errorId: 'mongo-s3-content-storage:s3-upload-error',
            httpStatusCode: 500,
            debugMessage: undefined
        });
    });

    it('preserves the S3 error when the content bucket is missing', async () => {
        await s3.deleteBucket({ Bucket: bucketName });
        await expect(
            storage.getFileStream(
                new ObjectId().toHexString(),
                'sample.jpg',
                stubUser
            )
        ).rejects.toMatchObject({
            name: 'NoSuchBucket'
        });
    });

    it('returns the requested byte ranges of a file', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'testfile1.jpg';
        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubImagePath),
            stubUser
        );
        const original = await readFile(stubImagePath);

        // a range starting at byte 0 must not be mistaken for "no range"
        const first = await buffer(
            await storage.getFileStream(contentId, filename, stubUser, 0, 9)
        );
        expect(first.equals(original.subarray(0, 10))).toBe(true);

        const middle = await buffer(
            await storage.getFileStream(contentId, filename, stubUser, 100, 199)
        );
        expect(middle.equals(original.subarray(100, 200))).toBe(true);

        const last = await buffer(
            await storage.getFileStream(
                contentId,
                filename,
                stubUser,
                original.length - 10,
                original.length - 1
            )
        );
        expect(last.equals(original.subarray(original.length - 10))).toBe(true);

        const whole = await buffer(
            await storage.getFileStream(contentId, filename, stubUser)
        );
        expect(whole.equals(original)).toBe(true);
    });

    it('lets the caller destroy a stream before it was fully read', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'testfile1.jpg';
        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubImagePath),
            stubUser
        );
        const stream = await storage.getFileStream(
            contentId,
            filename,
            stubUser,
            0,
            99
        );
        const closed = new Promise<void>((resolve) => {
            stream.on('close', () => resolve());
        });
        stream.destroy();
        await closed;
        expect(stream.destroyed).toBe(true);

        // the storage must remain usable after an aborted read
        const next = await buffer(
            await storage.getFileStream(contentId, filename, stubUser, 0, 9)
        );
        expect(next.length).toBe(10);
    });

    it('adds 1005 files and returns a list with all of them', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );

        const files = [];
        for (let number = 0; number < 1005; number += 1) {
            files.push(`file${number}.json`);
        }
        // TODO: We Should add 1001 files, because this means the S3 storage system will
        // return the list in two batches. However, the mock we're using doesn't
        // work properly with continuation tokens at this time.
        for (const file of files) {
            await storage.addFile(
                contentId,
                file,
                new BufferReadableMock([0]),
                stubUser
            );
        }

        const retrievedFiles = await storage.listFiles(contentId, stubUser);
        expect(retrievedFiles.sort()).toMatchObject(files.sort());
    }, 120000);

    // This test is sometimes a bit fragile (s.t. it works, s.t. it doesn't).
    // We need to look into this.
    it('deletes added files from S3', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'testfile1.jpg';
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).rejects.toThrow();

        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubImagePath),
            stubUser
        );
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).resolves.toBeDefined();

        await storage.deleteFile(contentId, filename, stubUser);
        await expect(storage.fileExists(contentId, filename)).resolves.toEqual(
            false
        );
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).rejects.toThrow();
    });

    it('deletes added files when the content object is deleted', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );
        const filename = 'testfile1.jpg';
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).rejects.toThrow();
        await storage.addFile(
            contentId,
            filename,
            createReadStream(stubImagePath),
            stubUser
        );
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).resolves.toBeDefined();

        await storage.deleteContent(contentId);
        await expect(
            s3.headObject({
                Bucket: bucketName,
                Key: `${contentId}/${filename}`
            })
        ).rejects.toThrow();
    });

    it('rejects illegal characters in filenames', async () => {
        const contentId = await storage.addContent(
            stubMetadata,
            stubParameters,
            stubUser
        );

        const illegalCharacters = [
            '&',
            '$',
            '=',
            ';',
            ':',
            '+',
            ' ',
            ',',
            '?',
            '\\',
            '{',
            '^',
            '}',
            '%',
            '`',
            ']',
            "'",
            '"',
            '>',
            '[',
            '~',
            '<',
            '#',
            '|'
        ];
        for (const illegalCharacter of illegalCharacters) {
            await expect(
                storage.addFile(
                    contentId,
                    illegalCharacter,
                    undefined,
                    stubUser
                )
            ).rejects.toThrow('illegal-filename');
        }
        await expect(
            storage.addFile(contentId, '../../bin/bash', undefined, stubUser)
        ).rejects.toThrow('illegal-filename');

        await expect(
            storage.addFile(contentId, '/bin/bash', undefined, stubUser)
        ).rejects.toThrow('illegal-filename');
    });

    describe('getUsage', () => {
        it(`doesn't count main libraries as dependencies`, async () => {
            await storage.addContent(stubMetadata, stubParameters, new User());
            await storage.addContent(stubMetadata, stubParameters, new User());

            const { asDependency, asMainLibrary } = await storage.getUsage({
                machineName: 'H5P.Test',
                majorVersion: 1,
                minorVersion: 0
            });

            expect(asMainLibrary).toEqual(2);
            expect(asDependency).toEqual(0);
        });

        it(`counts dependent libraries`, async () => {
            await storage.addContent(
                {
                    ...stubMetadata,
                    mainLibrary: 'H5P.Test2',
                    preloadedDependencies: [
                        {
                            machineName: 'H5P.Test',
                            majorVersion: 1,
                            minorVersion: 0
                        },
                        {
                            machineName: 'H5P.Test2',
                            majorVersion: 1,
                            minorVersion: 0
                        }
                    ]
                },
                stubParameters,
                new User()
            );
            await storage.addContent(stubMetadata, stubParameters, new User());
            const { asDependency, asMainLibrary } = await storage.getUsage({
                machineName: 'H5P.Test',
                majorVersion: 1,
                minorVersion: 0
            });
            expect(asMainLibrary).toEqual(1);
            expect(asDependency).toEqual(1);
            const {
                asDependency: asDependency2,
                asMainLibrary: asMainLibrary2
            } = await storage.getUsage({
                machineName: 'H5P.Test2',
                majorVersion: 1,
                minorVersion: 0
            });

            expect(asMainLibrary2).toEqual(1);
            expect(asDependency2).toEqual(0);
        });
    });
});
