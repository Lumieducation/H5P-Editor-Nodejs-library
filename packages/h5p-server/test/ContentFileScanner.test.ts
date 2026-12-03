import jsonpath from 'jsonpath';
import * as path from 'path';
import { withDir } from 'tmp-promise';
import { mkdir } from 'fs/promises';

import { ContentFileScanner } from '../src/ContentFileScanner';
import ContentManager from '../src/ContentManager';
import H5PConfig from '../src/implementation/H5PConfig';
import FileContentStorage from '../src/implementation/fs/FileContentStorage';
import FileLibraryStorage from '../src/implementation/fs/FileLibraryStorage';
import LibraryManager from '../src/LibraryManager';
import PackageImporter from '../src/PackageImporter';
import { ContentId, IUser } from '../src/types';
import ContentStorer from '../src/ContentStorer';
import { LaissezFairePermissionSystem } from '../src/implementation/LaissezFairePermissionSystem';

import User from './User';
import { getContentDetails } from './ContentScanner.test';

describe('ContentFileScanner', () => {
    async function createContentFileScanner(
        file: string,
        user: IUser,
        tmpDirPath: string
    ): Promise<{
        contentId: ContentId;
        contentManager: ContentManager;
        contentScanner: ContentFileScanner;
    }> {
        // create required dependencies
        const contentDir = path.join(tmpDirPath, 'content');
        const libraryDir = path.join(tmpDirPath, 'libraries');
        await mkdir(contentDir, { recursive: true });
        await mkdir(libraryDir, { recursive: true });

        const contentManager = new ContentManager(
            new FileContentStorage(contentDir),
            new LaissezFairePermissionSystem()
        );
        const libraryManager = new LibraryManager(
            new FileLibraryStorage(libraryDir)
        );

        // install content & libraries
        const packageImporter = new PackageImporter(
            libraryManager,
            new H5PConfig(null),
            new LaissezFairePermissionSystem(),
            contentManager,
            new ContentStorer(contentManager, libraryManager, undefined)
        );
        const contentId = (
            await packageImporter.addPackageLibrariesAndContent(file, user)
        ).id;

        // create ContentScanner
        return {
            contentId,
            contentManager,
            contentScanner: new ContentFileScanner(libraryManager)
        };
    }

    it('skips empty file selections and keeps sibling references', async () => {
        const manager = new LibraryManager(
            new FileLibraryStorage('test/data/libraries')
        );
        vi.spyOn(manager, 'getSemantics').mockResolvedValue([
            { name: 'file', type: 'file' },
            { name: 'image', type: 'image' },
            { name: 'audio', type: 'audio' },
            { name: 'video', type: 'video' },
            { name: 'cover', type: 'image' }
        ]);
        const scanner = new ContentFileScanner(manager);
        const references = await scanner.scanForFiles(
            {
                file: null,
                image: null,
                audio: [null, { path: 'audio/track.mp3#tmp' }],
                video: [null, { path: 'video/clip.mp4' }],
                cover: { originalImage: { path: 'images/original.png' } }
            },
            { machineName: 'Example.Media', majorVersion: 1, minorVersion: 0 }
        );

        expect(
            references.map((ref) => [
                ref.filePath,
                ref.context.jsonPath,
                ref.temporary
            ])
        ).toEqual([
            ['audio/track.mp3', '$.audio[1]', true],
            ['video/clip.mp4', '$.video[1]', false],
            ['images/original.png', '$.cover.originalImage', false]
        ]);
    });

    it('finds the image in H5P.Blanks example', async () => {
        await withDir(
            async ({ path: tmpDirPath }) => {
                const user = new User();

                const { contentScanner, contentId, contentManager } =
                    await createContentFileScanner(
                        path.resolve('test/data/hub-content/H5P.Blanks.h5p'),
                        user,
                        tmpDirPath
                    );

                const { params, mainLibraryName } = await getContentDetails(
                    contentId,
                    user,
                    contentManager
                );

                const foundImages = await contentScanner.scanForFiles(
                    params,
                    mainLibraryName
                );

                expect(foundImages.length).toEqual(1);
                expect(path.normalize(foundImages[0].filePath)).toEqual(
                    path.normalize('images/file-5885c18261805.jpg')
                );
                const parameters = await contentManager.getContentParameters(
                    contentId,
                    user
                );
                expect(
                    jsonpath.query(
                        parameters,
                        foundImages[0].context.jsonPath
                    )[0].path
                ).toEqual(foundImages[0].filePath);
            },
            { keep: false, unsafeCleanup: true }
        );
    });

    it('finds the image in H5P.Questionnaire example (= weird group single fields entry behaviour)', async () => {
        await withDir(
            async ({ path: tmpDirPath }) => {
                const user = new User();

                const { contentScanner, contentId, contentManager } =
                    await createContentFileScanner(
                        path.resolve(
                            'test/data/hub-content/H5P.Questionnaire.h5p'
                        ),
                        user,
                        tmpDirPath
                    );

                const { params, mainLibraryName } = await getContentDetails(
                    contentId,
                    user,
                    contentManager
                );

                const foundImages = await contentScanner.scanForFiles(
                    params,
                    mainLibraryName
                );

                expect(foundImages.length).toEqual(1);
                expect(path.normalize(foundImages[0].filePath)).toEqual(
                    path.normalize('images/file-5a4d06a8cbabc.jpg')
                );
            },
            { keep: false, unsafeCleanup: true }
        );
    });
});
