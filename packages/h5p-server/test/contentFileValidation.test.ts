import { mkdtemp, rm, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';

import {
    extensionMatchesDetected,
    validateBufferContent,
    validateContent,
    validateFileContent
} from '../src/contentFileValidation';
import { H5PFile } from '../src/types';

describe('validateFileContent', () => {
    let tmpDir: string;

    beforeEach(async () => {
        tmpDir = await mkdtemp(path.join(os.tmpdir(), 'h5p-validator-'));
    });

    afterEach(async () => {
        await rm(tmpDir, { recursive: true, force: true });
    });

    it('accepts a valid PNG file', async () => {
        // Minimal valid PNG header
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'image.png');
        await writeFile(filePath, pngHeader);
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('accepts a valid JPEG file', async () => {
        const jpegHeader = Buffer.from([
            0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00,
            0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00
        ]);
        const filePath = path.join(tmpDir, 'photo.jpg');
        await writeFile(filePath, jpegHeader);
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('reports a recognized file type with a mismatched extension', async () => {
        const gif = Buffer.from('GIF89a', 'ascii');
        const filePath = path.join(tmpDir, 'image.jpg');
        await writeFile(filePath, gif);

        const mismatch = {
            errorId: 'upload-validation-error',
            message: 'upload-validation-error',
            httpStatusCode: 400,
            clientErrorId: 'file-type-mismatch',
            replacements: {}
        };
        await expect(validateFileContent(filePath)).rejects.toMatchObject(
            mismatch
        );
        await expect(
            validateBufferContent(gif, 'image.jpg')
        ).rejects.toMatchObject(mismatch);
        await expect(
            validateBufferContent(gif, 'image.gif')
        ).resolves.toBeUndefined();
        await expect(validateBufferContent(gif, 'image')).rejects.toMatchObject(
            {
                errorId: 'upload-validation-error',
                clientErrorId: undefined
            }
        );
    });

    it('rejects XML file renamed to .png', async () => {
        const filePath = path.join(tmpDir, 'malicious.png');
        await writeFile(filePath, '<?xml version="1.0"?><svg></svg>');
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects SVG file renamed to .jpg', async () => {
        const filePath = path.join(tmpDir, 'malicious.jpg');
        await writeFile(
            filePath,
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects HTML file renamed to .mp4', async () => {
        const filePath = path.join(tmpDir, 'malicious.mp4');
        await writeFile(
            filePath,
            '<html><body><script>alert(1)</script></body></html>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a valid JSON file', async () => {
        const filePath = path.join(tmpDir, 'content.json');
        await writeFile(filePath, JSON.stringify({ key: 'value' }));
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('accepts a valid VTT file', async () => {
        const filePath = path.join(tmpDir, 'subtitles.vtt');
        await writeFile(
            filePath,
            'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nHello'
        );
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('rejects text-based file containing <?xml with non-xml extension', async () => {
        const filePath = path.join(tmpDir, 'data.json');
        await writeFile(
            filePath,
            '<?xml version="1.0"?><root><data>test</data></root>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects HTML doctype in text-based file', async () => {
        const filePath = path.join(tmpDir, 'data.gltf');
        await writeFile(
            filePath,
            '<!DOCTYPE html><html><body>xss</body></html>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a file whose path has no extension and no originalFilename is given', async () => {
        // With no originalFilename argument, the extension falls back to
        // being derived from filePath itself. An extensionless path is
        // rejected outright, since there is nothing to validate the content
        // against.
        const filePath = path.join(tmpDir, 'noextension');
        await writeFile(filePath, 'some content');
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a file with no extension containing dangerous SVG content (simulating express-fileupload temp files)', async () => {
        // express-fileupload's temp files (useTempFiles mode, the default)
        // are always named without an extension (e.g. tmp-5000-<pid><ts>),
        // regardless of the uploaded filename. Content inspection must not
        // be skipped just because the temp path has no extension.
        const filePath = path.join(tmpDir, 'tmp-5000-1234567890');
        await writeFile(filePath, '<svg><script>alert(1)</script></svg>');
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a valid PNG whose path has no extension and no originalFilename is given', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'tmp-5000-9876543210');
        await writeFile(filePath, pngHeader);
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a valid PNG at an extensionless temp path when originalFilename carries the .png extension', async () => {
        // This is the express-fileupload useTempFiles scenario: the temp
        // path itself is extensionless, but the original filename (e.g.
        // H5PFile.name) carries the real extension and must be used to
        // derive the claimed extension.
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'tmp-5000-1122334455');
        await writeFile(filePath, pngHeader);
        await expect(
            validateFileContent(filePath, 'image.png')
        ).resolves.toBeUndefined();
    });

    it('rejects an empty string path', async () => {
        await expect(validateFileContent('')).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a whitespace-only path', async () => {
        await expect(validateFileContent('   ')).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a relative path', async () => {
        await expect(
            validateFileContent('relative/path/file.png')
        ).rejects.toThrow('upload-validation-error');
    });

    it('rejects a PNG-claimed file that is actually a GIF', async () => {
        // GIF87a header
        const gifHeader = Buffer.from([
            0x47, 0x49, 0x46, 0x38, 0x37, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x00, 0x3b
        ]);
        const filePath = path.join(tmpDir, 'fake.png');
        await writeFile(filePath, gifHeader);
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a valid GIF file', async () => {
        const gifHeader = Buffer.from([
            0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x00, 0x3b
        ]);
        const filePath = path.join(tmpDir, 'animation.gif');
        await writeFile(filePath, gifHeader);
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('rejects script tag in a .vtt file', async () => {
        const filePath = path.join(tmpDir, 'evil.vtt');
        await writeFile(
            filePath,
            '<script>document.location="http://evil.com"</script>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects .txt file with UTF-8 BOM followed by HTML', async () => {
        const filePath = path.join(tmpDir, 'bom.txt');
        await writeFile(
            filePath,
            '\ufeff<html><body><script>alert(1)</script></body></html>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects .txt file with UTF-8 BOM followed by SVG', async () => {
        const filePath = path.join(tmpDir, 'bom-svg.txt');
        await writeFile(filePath, '\ufeff<svg onload="alert(1)"></svg>');
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects .txt file with UTF-8 BOM followed by script tag', async () => {
        const filePath = path.join(tmpDir, 'bom-script.txt');
        await writeFile(
            filePath,
            '\ufeff<script>alert(document.cookie)</script>'
        );
        await expect(validateFileContent(filePath)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a plain .txt file with UTF-8 BOM', async () => {
        const filePath = path.join(tmpDir, 'legit-bom.txt');
        await writeFile(
            filePath,
            '\ufeffThis is a perfectly normal text file with a BOM.'
        );
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });

    it('accepts a plain .txt file without BOM', async () => {
        const filePath = path.join(tmpDir, 'legit.txt');
        await writeFile(filePath, 'Just a plain text file.');
        await expect(validateFileContent(filePath)).resolves.toBeUndefined();
    });
});

describe('validateBufferContent', () => {
    it('accepts a valid PNG buffer', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        await expect(
            validateBufferContent(pngHeader, 'image.png')
        ).resolves.toBeUndefined();
    });

    it('accepts an empty buffer as a no-op, matching validateFileContent for empty files', async () => {
        const emptyBuffer = Buffer.alloc(0);
        await expect(
            validateBufferContent(emptyBuffer, 'empty.png')
        ).resolves.toBeUndefined();
    });

    it('accepts a null buffer as a no-op', async () => {
        await expect(
            validateBufferContent(null as unknown as Buffer, 'null.png')
        ).resolves.toBeUndefined();
    });

    // Note: a filename with no extension at all is now always rejected,
    // regardless of its content, since there is nothing to validate the
    // content against.
    it('rejects a buffer containing XML/SVG content (no extension)', async () => {
        const svgBuffer = Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
        );
        await expect(validateBufferContent(svgBuffer, 'image')).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects a buffer containing HTML content (no extension)', async () => {
        const htmlBuffer = Buffer.from(
            '<html><body><script>alert(1)</script></body></html>'
        );
        await expect(
            validateBufferContent(htmlBuffer, 'index')
        ).rejects.toThrow('upload-validation-error');
    });

    it('rejects a valid PNG buffer whose filename has no extension', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        await expect(
            validateBufferContent(pngHeader, 'noextension')
        ).rejects.toThrow('upload-validation-error');
    });

    it('accepts a valid JSON buffer', async () => {
        const jsonBuffer = Buffer.from(JSON.stringify({ key: 'value' }));
        await expect(
            validateBufferContent(jsonBuffer, 'data.json')
        ).resolves.toBeUndefined();
    });
});

describe('validateContent', () => {
    let tmpDir: string;

    beforeEach(async () => {
        tmpDir = await mkdtemp(path.join(os.tmpdir(), 'h5p-validator-'));
    });

    afterEach(async () => {
        await rm(tmpDir, { recursive: true, force: true });
    });

    it('accepts SVGs with and without an XML prolog', async () => {
        const body =
            '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>';
        const files: H5PFile[] = [body, `<?xml version="1.0"?>\n${body}`].map(
            (content) => {
                const data = Buffer.from(content);
                return {
                    name: 'image.svg',
                    data,
                    mimetype: 'image/svg+xml',
                    size: data.length
                };
            }
        );
        for (const file of files) {
            // eslint-disable-next-line no-await-in-loop
            await expect(validateContent(file)).resolves.toBeUndefined();
        }
    });

    it('rejects real XML claiming to be .svg and prolog-less SVG claiming to be .xml', async () => {
        const makeFile = (name: string, content: string): H5PFile => {
            const data = Buffer.from(content);
            return { name, data, mimetype: 'text/xml', size: data.length };
        };
        await expect(
            validateContent(
                makeFile('data.svg', '<?xml version="1.0"?><note><to/></note>')
            )
        ).rejects.toMatchObject({ errorId: 'upload-validation-error' });
        await expect(
            validateContent(
                makeFile(
                    'data.xml',
                    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
                )
            )
        ).rejects.toMatchObject({ errorId: 'upload-validation-error' });
    });

    it('documents that an SVG with a prolog named .xml is accepted as xml', async () => {
        // Unchanged behaviour: detected as 'xml', so it matches the claimed
        // .xml directly. Not sanitized, but only reachable if 'xml' is in
        // the contentWhitelist.
        const data = Buffer.from(
            '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>'
        );
        await expect(
            validateContent({
                name: 'data.xml',
                data,
                mimetype: 'text/xml',
                size: data.length
            })
        ).resolves.toBeUndefined();
    });

    it('only accepts prolog SVGs whose root element is <svg>', async () => {
        const makeFile = (content: string): H5PFile => {
            const data = Buffer.from(content);
            return {
                name: 'image.svg',
                data,
                mimetype: 'image/svg+xml',
                size: data.length
            };
        };
        const accepted = [
            '<?xml version="1.0"?><svg/>',
            '<?xml version="1.0"?><!-- c --><!DOCTYPE svg><svg width="1"/>',
            '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg/>',
            '<?xml version="1.0"?><svg:svg xmlns:svg="http://www.w3.org/2000/svg"/>'
        ];
        const rejected = [
            // <svg> only inside a comment / not the root
            '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script><!-- <svg> --></html>',
            '<?xml version="1.0"?><html><svg></svg></html>',
            // comment/PI delimiters that confuse multi-pass stripping
            '<?xml version="1.0"?><!--<?--><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script><!--?>--><svg/></html>',
            // internal DTD subset is not supported
            '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x.dtd" [<!ENTITY a "b">]><svg/>',
            // non-breaking space is not XML whitespace
            '<?xml version="1.0"?>\u00a0<svg/>',
            // XML is case-sensitive
            '<?xml version="1.0"?><SVG/>',
            // '>' / ']>' in doctype literals or subset must not end the doctype
            '<?xml version="1.0"?><!DOCTYPE x SYSTEM "a><svg "><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script></html>',
            '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e "]><svg ">]><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script></html>',
            '<?xml version="1.0"?><!DOCTYPE x [<!-- ]><svg  -->]><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script></html>'
        ];
        for (const content of accepted) {
            // eslint-disable-next-line no-await-in-loop
            await expect(
                validateContent(makeFile(content))
            ).resolves.toBeUndefined();
        }
        for (const content of rejected) {
            // eslint-disable-next-line no-await-in-loop
            await expect(
                validateContent(makeFile(content))
            ).rejects.toMatchObject({ errorId: 'upload-validation-error' });
        }
    });

    it('validates file.data when buffer is present', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const file: H5PFile = {
            name: 'image.png',
            data: pngHeader,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        await expect(validateContent(file)).resolves.toBeUndefined();
    });

    it('validates file.tempFilePath when no buffer but path is present', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'image.png');
        await writeFile(filePath, pngHeader);
        const file: H5PFile = {
            name: 'image.png',
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        await expect(validateContent(file)).resolves.toBeUndefined();
    });

    it('follows file.tempFilePath when file.data is a truthy-but-empty buffer, as produced by express-fileupload in useTempFiles mode', async () => {
        // express-fileupload's useTempFiles mode (the default/documented
        // configuration) sets file.data to Buffer.concat([]) -- an empty
        // but still truthy Buffer -- alongside a real file.tempFilePath.
        // validateContent must not mistake this for a buffer upload.
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'image.png');
        await writeFile(filePath, pngHeader);
        const file: H5PFile = {
            name: 'image.png',
            data: Buffer.concat([]),
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        await expect(validateContent(file)).resolves.toBeUndefined();
    });

    it('rejects malicious content via file.tempFilePath even when file.data is a truthy-but-empty buffer', async () => {
        const filePath = path.join(tmpDir, 'malicious.png');
        await writeFile(filePath, '<svg><script>alert(1)</script></svg>');
        const file: H5PFile = {
            name: 'malicious.png',
            data: Buffer.concat([]),
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: 1024
        };
        await expect(validateContent(file)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a temp-file upload with an extensionless tempFilePath but a proper file.name', async () => {
        // Simulates express-fileupload's useTempFiles mode: the temp path
        // itself is extensionless, but file.name carries the real
        // extension, which must be used to derive the claimed extension.
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'tmp-5000-1029384756');
        await writeFile(filePath, pngHeader);
        const file: H5PFile = {
            name: 'image.png',
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        await expect(validateContent(file)).resolves.toBeUndefined();
    });

    it('rejects a temp-file upload whose original filename has no extension', async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'tmp-5000-2938475610');
        await writeFile(filePath, pngHeader);
        const file: H5PFile = {
            name: 'noextension',
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        await expect(validateContent(file)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('accepts a genuine 0-byte buffer-only upload (no tempFilePath)', async () => {
        const file: H5PFile = {
            name: 'empty.png',
            data: Buffer.alloc(0),
            mimetype: 'image/png',
            size: 0
        };
        await expect(validateContent(file)).resolves.toBeUndefined();
    });

    it('rejects when file has neither data nor tempFilePath', async () => {
        const file: H5PFile = {
            name: 'orphan.png',
            mimetype: 'image/png',
            size: 1024
        };
        await expect(validateContent(file)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    // Note: validateBufferContent always inspects the buffer's content,
    // regardless of whether file.name carries an extension. Malicious
    // content is rejected via file.data just as it would be via
    // file.tempFilePath.
    it('rejects malicious buffer content via file.data (no extension)', async () => {
        const file: H5PFile = {
            name: 'malicious',
            data: Buffer.from('<svg><script>alert(1)</script></svg>'),
            mimetype: 'image/png',
            size: 1024
        };
        await expect(validateContent(file)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('rejects malicious file content via file.tempFilePath', async () => {
        const filePath = path.join(tmpDir, 'malicious.png');
        await writeFile(filePath, '<svg><script>alert(1)</script></svg>');
        const file: H5PFile = {
            name: 'malicious.png',
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: 1024
        };
        await expect(validateContent(file)).rejects.toThrow(
            'upload-validation-error'
        );
    });

    it('prefers file.data over file.tempFilePath when both are present', async () => {
        // file.data is valid PNG, file.tempFilePath points to malicious content
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00,
            0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
            0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
            0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63,
            0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0xe2, 0x21,
            0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
            0x42, 0x60, 0x82
        ]);
        const filePath = path.join(tmpDir, 'malicious.png');
        await writeFile(filePath, '<svg><script>alert(1)</script></svg>');
        const file: H5PFile = {
            name: 'image.png',
            data: pngHeader,
            tempFilePath: filePath,
            mimetype: 'image/png',
            size: pngHeader.length
        };
        // Should pass because file.data (valid PNG) is checked, not tempFilePath
        await expect(validateContent(file)).resolves.toBeUndefined();
    });
});

describe('extensionMatchesDetected', () => {
    it('matches direct extension', () => {
        expect(extensionMatchesDetected('png', ['png'])).toBe(true);
    });

    it('matches MIME alias (jpg ↔ jpeg)', () => {
        expect(extensionMatchesDetected('jpg', ['jpeg'])).toBe(true);
        expect(extensionMatchesDetected('jpeg', ['jpg'])).toBe(true);
    });

    it('matches MIME subtype (mp4 ↔ m4a)', () => {
        expect(extensionMatchesDetected('mp4', ['m4a'])).toBe(true);
        expect(extensionMatchesDetected('m4a', ['mp4'])).toBe(true);
    });

    it('matches MIME subtype (ogg ↔ ogv)', () => {
        expect(extensionMatchesDetected('ogg', ['ogv'])).toBe(true);
        expect(extensionMatchesDetected('ogv', ['ogg'])).toBe(true);
    });

    it('matches residual equivalents (webm ↔ mkv)', () => {
        expect(extensionMatchesDetected('webm', ['mkv'])).toBe(true);
        expect(extensionMatchesDetected('mkv', ['webm'])).toBe(true);
    });

    it('matches residual equivalents (png ↔ apng)', () => {
        expect(extensionMatchesDetected('png', ['apng'])).toBe(true);
        expect(extensionMatchesDetected('apng', ['png'])).toBe(true);
    });

    it('does not treat svg and xml as generic equivalents', () => {
        expect(extensionMatchesDetected('svg', ['xml'])).toBe(false);
        expect(extensionMatchesDetected('xml', ['svg'])).toBe(false);
    });

    it('rejects unrelated extensions', () => {
        expect(extensionMatchesDetected('png', ['gif'])).toBe(false);
        expect(extensionMatchesDetected('mp4', ['png'])).toBe(false);
    });
});
