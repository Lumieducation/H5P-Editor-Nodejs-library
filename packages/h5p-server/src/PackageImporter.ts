import path from 'path';
import promisepipe from 'promisepipe';
import { dir } from 'tmp-promise';
import yauzl from 'yauzl-promise';
import { mkdir, readdir, readFile, rm } from 'fs/promises';
import { createWriteStream } from 'fs';

import AggregateH5pError from './helpers/AggregateH5pError';
import ContentManager from './ContentManager';
import { ContentMetadata } from './ContentMetadata';
import ContentStorer from './ContentStorer';
import H5pError from './helpers/H5pError';
import LibraryManager from './LibraryManager';
import PackageValidator from './PackageValidator';
import {
    ContentId,
    IContentMetadata,
    IH5PConfig,
    ILibraryInstallResult,
    ILibraryName,
    IPermissionSystem,
    IUser,
    GeneralPermission
} from './types';
import Logger from './helpers/Logger';
import LibraryName from './LibraryName';

const log = new Logger('PackageImporter');

/**
 * Indicates what to do with content.
 */
enum ContentCopyModes {
    /**
     * "Install" means that the content should be permanently added to the
     * system (i.e. added through ContentManager)
     */
    Install,
    /**
     * "Temporary" means that the content should not be permanently added to the
     * system. Instead only the content files (images etc.) are added to
     * temporary storage.
     */
    Temporary,
    /**
     * "NoCopy" means that content is ignored.
     */
    NoCopy
}

/**
 * Handles the installation of libraries and saving of content from a H5P package.
 */
export default class PackageImporter {
    /**
     * @param libraryManager
     * @param config
     * @param contentStorer
     */
    constructor(
        private libraryManager: LibraryManager,
        private config: IH5PConfig,
        private permissionSystem: IPermissionSystem,
        private contentManager: ContentManager = null,
        private contentStorer: ContentStorer = null
    ) {
        log.info(`initialize`);
    }

    /**
     * Extracts a H5P package to the specified directory.
     * @param packagePath The full path to the H5P package file on the local
     * disk
     * @param directoryPath The full path of the directory to which the package
     * should be extracted
     * @param options.includeLibraries If true, the library directories inside
     * the package will be extracted.
     * @param options.includeContent If true, the content folder inside the
     * package will be extracted.
     * @param options.includeMetadata If true, the h5p.json file inside the
     * package will be extracted.
     * @returns
     */
    public static async extractPackage(
        packagePath: string,
        directoryPath: string,
        options: {
            includeContent: boolean;
            includeLibraries: boolean;
            includeMetadata: boolean;
        } = {
            includeLibraries: false,
            includeContent: false,
            includeMetadata: false
        }
    ): Promise<void> {
        log.info(`extracting package ${packagePath} to ${directoryPath}`);
        const zipFile = await yauzl.open(packagePath);
        try {
            for await (const entry of zipFile) {
                const basename = path.basename(entry.filename);
                if (
                    !entry.filename.endsWith('/') &&
                    !basename.startsWith('.') &&
                    !basename.startsWith('_') &&
                    ((options.includeContent &&
                        entry.filename.startsWith('content/')) ||
                        (options.includeLibraries &&
                            entry.filename.includes('/') &&
                            !entry.filename.startsWith('content/')) ||
                        (options.includeMetadata &&
                            entry.filename === 'h5p.json'))
                ) {
                    const writePath = path.join(directoryPath, entry.filename);
                    await mkdir(path.dirname(writePath), { recursive: true });
                    const readStream = await entry.openReadStream();
                    const writeStream = createWriteStream(writePath);
                    try {
                        await promisepipe(readStream, writeStream);
                    } catch (error) {
                        const cause = error?.originalError;
                        if (
                            error?.source === readStream &&
                            (cause?.code === 'Z_DATA_ERROR' ||
                                (cause?.code === 'Z_BUF_ERROR' &&
                                    cause.message ===
                                        'unexpected end of file') ||
                                /^Not enough bytes in the stream\. Expected \d+, got only \d+\.$/.test(
                                    cause?.message
                                ) ||
                                /^Too many bytes in the stream\. Expected \d+, got at least \d+\.$/.test(
                                    cause?.message
                                ))
                        ) {
                            const invalidPackage = new H5pError(
                                'unable-to-unzip',
                                {},
                                400
                            );
                            Object.defineProperty(invalidPackage, 'cause', {
                                value: cause,
                                configurable: true,
                                writable: true
                            });
                            throw invalidPackage;
                        }
                        throw error;
                    }
                }
            }
        } finally {
            await zipFile.close();
        }
    }

    /**
     * Permanently adds content from a H5P package to the system. This means
     * that content is __permanently__ added to storage and necessary libraries
     * are installed from the package if they are not already installed.
     *
     * This is __NOT__ what you want if the user is just uploading a package in
     * the editor client!
     *
     * Throws errors if something goes wrong.
     * @deprecated The method should not be used as it anymore, as there might
     * be issues with invalid filenames!
     * @param packagePath The full path to the H5P package file on the local
     * disk.
     * @param user The user who wants to upload the package.
     * @param contentId (optional) the content id to use for the package
     * @returns the newly assigned content id, the metadata (=h5p.json) and
     * parameters (=content.json) inside the package and a list of installed
     * libraries.
     */
    public async addPackageLibrariesAndContent(
        packagePath: string,
        user: IUser,
        contentId?: ContentId
    ): Promise<{
        id: ContentId;
        installedLibraries: ILibraryInstallResult[];
        metadata: IContentMetadata;
        parameters: any;
    }> {
        log.info(`adding content from ${packagePath} to system`);
        const { id, metadata, parameters, installedLibraries } =
            await this.processPackage(
                packagePath,
                {
                    copyMode: ContentCopyModes.Install,
                    installLibraries:
                        await this.permissionSystem.checkForGeneralAction(
                            user,
                            GeneralPermission.UpdateAndInstallLibraries
                        )
                },
                user,
                contentId
            );
        if (id === undefined) {
            throw new H5pError('import-package-no-id-assigned');
        }
        return { id, metadata, parameters, installedLibraries };
    }

    /**
     * Copies files inside the package into temporary storage and installs the
     * necessary libraries from the package if they are not already installed.
     * (This is what you want to do if the user uploads a package in the editor
     * client.) Pass the information returned about the content back to the
     * editor client. Throws errors if something goes wrong.
     * @param packagePath The full path to the H5P package file on the local
     * disk.
     * @param user The user who wants to upload the package.
     * @returns the metadata and parameters inside the package and a list of
     * installed libraries
     */
    public async addPackageLibrariesAndTemporaryFiles(
        packagePath: string,
        user: IUser
    ): Promise<{
        installedLibraries: ILibraryInstallResult[];
        metadata: IContentMetadata;
        parameters: any;
    }> {
        log.info(`adding content from ${packagePath} to system`);
        return this.processPackage(
            packagePath,
            {
                copyMode: ContentCopyModes.Temporary,
                installLibraries:
                    await this.permissionSystem.checkForGeneralAction(
                        user,
                        GeneralPermission.UpdateAndInstallLibraries
                    )
            },
            user
        );
    }

    /**
     * Installs all libraries from the package. Assumes that the user calling
     * this has the permission to install libraries! Throws errors if something
     * goes wrong.
     * @param packagePath The full path to the H5P package file on the local
     * disk.
     * @returns a list of the installed libraries
     */
    public async installLibrariesFromPackage(
        packagePath: string
    ): Promise<ILibraryInstallResult[]> {
        log.info(`installing libraries from package ${packagePath}`);
        return (
            await this.processPackage(packagePath, {
                copyMode: ContentCopyModes.NoCopy,
                installLibraries: true
            })
        ).installedLibraries;
    }

    /**
     * Generic method to process a H5P package. Can install libraries and copy
     * content.
     * @param packagePath The full path to the H5P package file on the local
     * disk
     * @param installLibraries If true, try installing libraries from package.
     * Defaults to false.
     * @param copyMode indicates if and how content should be installed
     * @param user (optional) the user who wants to copy content (only needed
     * when copying content)
     * @returns the newly assigned content id (undefined if not saved
     * permanently), the metadata (=h5p.json) and parameters (=content.json)
     * inside the package. Also includes a list of libraries that were
     * installed.
     */
    private async processPackage(
        packagePath: string,
        {
            installLibraries = false,
            copyMode = ContentCopyModes.NoCopy
        }: { copyMode: ContentCopyModes; installLibraries: boolean },
        user?: IUser,
        contentId?: ContentId
    ): Promise<{
        id?: ContentId;
        installedLibraries: ILibraryInstallResult[];
        metadata: IContentMetadata;
        parameters: any;
    }> {
        log.info(`processing package ${packagePath}`);

        const packageValidator = new PackageValidator(
            this.config,
            this.libraryManager
        );
        // no need to check result as the validator throws an exception if there
        // is an error
        await packageValidator.validateFileSizes(packagePath);
        // we don't use withDir here, to have better error handling (catch &
        // finally block below)
        const { path: tempDirPath } = await dir();

        let installedLibraries: ILibraryInstallResult[] = [];

        try {
            await PackageImporter.extractPackage(packagePath, tempDirPath, {
                includeContent:
                    copyMode === ContentCopyModes.Install ||
                    copyMode === ContentCopyModes.Temporary,
                includeLibraries: installLibraries,
                includeMetadata:
                    copyMode === ContentCopyModes.Install ||
                    copyMode === ContentCopyModes.Temporary
            });

            await packageValidator.validateExtractedPackage(
                tempDirPath,
                copyMode === ContentCopyModes.Install ||
                    copyMode === ContentCopyModes.Temporary,
                installLibraries
            );
            const dirContent = await readdir(tempDirPath);

            // install all libraries
            if (installLibraries) {
                installedLibraries = (
                    await Promise.all(
                        dirContent
                            .filter(
                                (dirEntry: string) =>
                                    dirEntry !== 'h5p.json' &&
                                    dirEntry !== 'content'
                            )
                            .sort() // prevents deadlocks when installing libraries
                            .map((dirEntry: string) =>
                                this.libraryManager.installFromDirectory(
                                    path.join(tempDirPath, dirEntry),
                                    false
                                )
                            )
                    )
                ).filter(
                    (installResult) =>
                        installResult !== undefined &&
                        installResult.type !== 'none'
                );
            }

            let metadata: IContentMetadata;
            if (
                copyMode === ContentCopyModes.Install ||
                copyMode === ContentCopyModes.Temporary
            ) {
                metadata = JSON.parse(
                    await readFile(path.join(tempDirPath, 'h5p.json'), 'utf-8')
                );

                // Check if all libraries needed for the content are installed.
                const requiredLibraries = this.getRequiredLibraries(metadata);
                const missingLibraries =
                    await this.libraryManager.getNotInstalledLibraries(
                        requiredLibraries
                    );
                if (missingLibraries.length > 0) {
                    // ContentMetadata.toUbername uses a whitespace separator
                    // (e.g. "H5P.Example 1.0"), whereas the ubernames used in
                    // the error messages below use a hyphen (e.g.
                    // "H5P.Example-1.0", the LibraryName.toUberName default).
                    // Compare using the whitespace format on both sides so
                    // the check doesn't silently fail because of the separator.
                    const mainLibraryUbername =
                        ContentMetadata.toUbername(metadata);
                    const missingLibrariesReplacement = {
                        libraries: missingLibraries
                            .map((l) => LibraryName.toUberName(l))
                            .join(', ')
                    };
                    const error = new AggregateH5pError(
                        'install-missing-libraries',
                        missingLibrariesReplacement,
                        400,
                        undefined,
                        'VALIDATION_FAILED'
                    );
                    for (const missingLibrary of [...missingLibraries].sort(
                        (a, b) =>
                            LibraryName.toUberName(a).localeCompare(
                                LibraryName.toUberName(b)
                            )
                    )) {
                        const missingLibraryUbername =
                            LibraryName.toUberName(missingLibrary);
                        const isMainLibrary =
                            LibraryName.toUberName(missingLibrary, {
                                useWhitespace: true,
                                useHyphen: false
                            }) === mainLibraryUbername;
                        error.addError(
                            new H5pError(
                                isMainLibrary
                                    ? 'missing-main-library'
                                    : 'missing-required-library',
                                { library: missingLibraryUbername },
                                400
                            )
                        );
                    }
                    throw error;
                }
            }

            // Copy content files to the repository
            if (copyMode === ContentCopyModes.Install) {
                if (!this.contentManager) {
                    throw new Error(
                        'PackageImporter was initialized without a ContentManager, but you want to copy content from a package. Pass a ContentManager object to the the constructor!'
                    );
                }
                return {
                    ...(await this.contentStorer.copyFromDirectoryToStorage(
                        metadata,
                        tempDirPath,
                        user,
                        contentId
                    )),
                    installedLibraries
                };
            }

            // Copy temporary files to the repository
            if (copyMode === ContentCopyModes.Temporary) {
                if (!this.contentStorer) {
                    throw new Error(
                        'PackageImporter was initialized without a ContentStorer, but you want to copy content from a package. Pass a ContentStorer object to the the constructor!'
                    );
                }
                return {
                    ...(await this.contentStorer.copyFromDirectoryToTemporary(
                        metadata,
                        tempDirPath,
                        user
                    )),
                    installedLibraries
                };
            }
            // eslint-disable-next-line no-useless-catch
        } catch (error) {
            // if we don't do this, finally weirdly just swallows the errors
            throw error;
        } finally {
            // clean up temporary files in any case
            await rm(tempDirPath, { recursive: true, force: true });
        }

        return {
            id: undefined,
            installedLibraries,
            metadata: undefined,
            parameters: undefined
        };
    }

    /**
     * Gets all libraries referenced in the metadata
     * @param metadata
     * @returns the libraries
     */
    private getRequiredLibraries = (
        metadata: IContentMetadata
    ): ILibraryName[] =>
        (metadata.editorDependencies ?? [])
            .concat(metadata.dynamicDependencies ?? [])
            .concat(metadata.preloadedDependencies);
}
