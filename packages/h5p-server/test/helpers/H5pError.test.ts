import AggregateH5pError from '../../src/helpers/AggregateH5pError';
import H5pError from '../../src/helpers/H5pError';

describe('HTTP error status', () => {
    it.each([
        new H5pError('missing-file', {}, 404),
        new AggregateH5pError('invalid-upload', {}, 400),
        new H5pError('storage-error')
    ])('exposes the SDK status to HTTP middleware', (error) => {
        expect(error).toHaveProperty('statusCode', error.httpStatusCode);
    });
});
