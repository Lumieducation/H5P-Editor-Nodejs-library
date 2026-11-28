import { fstat } from 'fs';
import path from 'path';
import { promisify } from 'util';
import * as yauzl from 'yauzl-promise';

import H5PConfig from '../src/implementation/H5PConfig';
import PackageValidator from '../src/PackageValidator';

vi.mock('yauzl-promise', { spy: true });

const fixture = (name: string) => path.resolve('test/data/validator', name);

describe('archive file ownership during package validation', () => {
    it.each([
        ['corrupt_archive.h5p', 'unable-to-unzip'],
        ['valid2.h5p', 'package-validation-failed']
    ])('releases %s after rejection', async (filename, errorId) => {
        const config = new H5PConfig(null);
        config.maxFileSize = 1024;
        const validator = new PackageValidator(config, null);

        await expect(
            validator.validateFileSizes(fixture(filename))
        ).rejects.toMatchObject({
            errorId,
            httpStatusCode: 400
        });
        const [fd] = vi.mocked(yauzl.fromFd).mock.lastCall;
        await expect(promisify(fstat)(fd)).rejects.toMatchObject({
            code: 'EBADF'
        });
    });

    it('reports a filesystem open failure without exposing the server path in the public error', async () => {
        const validator = new PackageValidator(new H5PConfig(null), null);
        const missing = fixture('no-such-archive.h5p');
        await expect(
            validator.validateFileSizes(missing)
        ).rejects.toMatchObject({
            httpStatusCode: 500,
            message: 'package-file-unavailable',
            cause: expect.objectContaining({ code: 'ENOENT' })
        });
    });
});
