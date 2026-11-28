import { S3 } from '@aws-sdk/client-s3';

import S3TemporaryFileStorage from '../src/S3TemporaryFileStorage';
import User from './User';

describe('reading temporary file metadata', () => {
    const user = new User();
    const s3 = new S3({});
    const storage = new S3TemporaryFileStorage(s3, { s3Bucket: 'test' });

    afterEach(() => vi.restoreAllMocks());
    afterAll(() => s3.destroy());

    it.each([401, 403, 404])(
        'keeps inaccessible files hidden for S3 HTTP %i',
        async (status) => {
            vi.spyOn(s3, 'headObject').mockRejectedValue({
                $metadata: { httpStatusCode: status }
            });

            await expect(storage.fileExists('sample.png', user)).resolves.toBe(
                false
            );
            await expect(
                storage.getFileStats('sample.png', user)
            ).rejects.toMatchObject({
                httpStatusCode: 404,
                errorId: 'file-not-found'
            });
        }
    );

    it.each([
        { $metadata: { httpStatusCode: 503 }, message: 'service detail' },
        new Error('transport detail')
    ])(
        'reports a failed lookup instead of accepting the filename as available',
        async (error) => {
            vi.spyOn(s3, 'headObject').mockRejectedValue(error);
            const expected = {
                httpStatusCode: 500,
                message: 's3-temporary-storage:head-error'
            };

            await expect(
                storage.fileExists('sample.png', user)
            ).rejects.toMatchObject(expected);
            await expect(
                storage.getFileStats('sample.png', user)
            ).rejects.toMatchObject(expected);
        }
    );
});
