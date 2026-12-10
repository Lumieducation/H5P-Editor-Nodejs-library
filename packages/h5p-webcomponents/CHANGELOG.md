# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [11.0.10](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.9...v11.0.10) (2026-12-10)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [11.0.6](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.5...v11.0.6) (2026-12-06)

### Bug Fixes

- **webcomponents:** wait for editor script dependencies ([#4708](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4708)) ([269f6b9](https://github.com/Lumieducation/H5P-Nodejs-library/commit/269f6b952cddb074037dcdd8bcbc6b2743fab7ba))

## [11.0.5](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.4...v11.0.5) (2026-12-05)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [11.0.4](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.3...v11.0.4) (2026-12-04)

### Bug Fixes

- **webcomponents:** preserve editor frame height across opaque origins ([#4703](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4703)) ([75ca9f1](https://github.com/Lumieducation/H5P-Nodejs-library/commit/75ca9f11884075778fafa0d4b66fa04fabba4f5a))
- **webcomponents:** show reload guidance when editor scripts fail ([#4704](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4704)) ([c00c472](https://github.com/Lumieducation/H5P-Nodejs-library/commit/c00c47205147bedaa93850bd0f80ae26f9b6d87d))

## [11.0.3](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.2...v11.0.3) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [11.0.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.1...v11.0.2) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [11.0.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v11.0.0...v11.0.1) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [11.0.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v10.0.4...v11.0.0) (2026-12-02)

### Bug Fixes

- declare minimum supported Node.js version on publishable packages ([1fc77a1](https://github.com/Lumieducation/h5p-webcomponents/commit/1fc77a1faed5aefbd4ed6e75f8af713a0ca84df6)), closes [#4588](https://github.com/Lumieducation/h5p-webcomponents/issues/4588)
- **h5p-webcomponents:** handle an empty editor load result ([#4679](https://github.com/Lumieducation/h5p-webcomponents/issues/4679)) ([fdaf435](https://github.com/Lumieducation/h5p-webcomponents/commit/fdaf43577a71ecf6e393faca430a03cf96fa9327))
- **h5p-webcomponents:** handle failed script dependencies ([#4680](https://github.com/Lumieducation/h5p-webcomponents/issues/4680)) ([5d7fff9](https://github.com/Lumieducation/h5p-webcomponents/commit/5d7fff91ee9ad0fe3bb50038b2d42b3d1ea85894))
- **h5p-webcomponents:** pass empty JSON parameters to new editors ([#4687](https://github.com/Lumieducation/h5p-webcomponents/issues/4687)) ([3bf6254](https://github.com/Lumieducation/h5p-webcomponents/commit/3bf625461e411f8ccf37aa09c073ecd0b0c37f8c))

### BREAKING CHANGES

- published packages now declare engines.node >=22.12.0.
  Installing on an older Node version will be flagged by npm/pnpm/yarn at
  install time instead of failing at runtime. (#4588)

## [10.0.4](https://github.com/Lumieducation/h5p-webcomponents/compare/v10.0.3...v10.0.4) (2025-03-08)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [10.0.3](https://github.com/Lumieducation/h5p-webcomponents/compare/v10.0.2...v10.0.3) (2025-03-08)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [10.0.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v10.0.1...v10.0.2) (2025-03-07)

### Bug Fixes

- fix package publish ([4817bcf](https://github.com/Lumieducation/h5p-webcomponents/commit/4817bcf648ce5325610262579c7ab540a167544c))

## [10.0.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v10.0.0...v10.0.1) (2025-03-06)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [10.0.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.3.2...v10.0.0) (2025-03-05)

### Bug Fixes

- **deps:** update dependency simple-redis-mutex to v2 ([#3822](https://github.com/Lumieducation/h5p-webcomponents/issues/3822)) ([535df73](https://github.com/Lumieducation/h5p-webcomponents/commit/535df73e4ecb988d78c139f5a1e9f7d391351453))

### BREAKING CHANGES

- **deps:** packaged build files are now ES2022, h5p-redis-lock now uses redis instead of ioredis

## [9.3.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.3.1...v9.3.2) (2023-09-20)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.3.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.3.0...v9.3.1) (2023-09-01)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [9.3.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.2.2...v9.3.0) (2023-07-31)

### Features

- content user data with context ([#3011](https://github.com/Lumieducation/h5p-webcomponents/issues/3011)) ([798975e](https://github.com/Lumieducation/h5p-webcomponents/commit/798975eb94a2ac99244401e21b1f852f529c7131))

## [9.2.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.2.1...v9.2.2) (2023-06-11)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.2.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.2.0...v9.2.1) (2023-05-31)

### Bug Fixes

- **deps:** update dependency deepmerge to v4.3.1 ([e09b5a8](https://github.com/Lumieducation/h5p-webcomponents/commit/e09b5a88b750b7495c13fa41a80a381c2b2a334e))
- **deps:** update dependency i18next to v22 ([a748407](https://github.com/Lumieducation/h5p-webcomponents/commit/a748407dd864556641b97c920626da291f2c8f66))

# [9.2.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.1.2...v9.2.0) (2022-06-14)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.1.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.1.1...v9.1.2) (2022-03-19)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.1.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.1.0...v9.1.1) (2022-03-12)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [9.1.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.10...v9.1.0) (2022-03-05)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.0.10](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.9...v9.0.10) (2022-02-23)

### Bug Fixes

- **deps:** update dependency dotenv to v16 ([#2083](https://github.com/Lumieducation/h5p-webcomponents/issues/2083)) ([2a1ef79](https://github.com/Lumieducation/h5p-webcomponents/commit/2a1ef7901adb6900430c86b12be04ae2b8acb60b))

## [9.0.9](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.8...v9.0.9) (2022-02-18)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.1058.0 ([5777dc5](https://github.com/Lumieducation/h5p-webcomponents/commit/5777dc50284795d1085e4862636d8d6d5b633ddf))

## [9.0.8](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.7...v9.0.8) (2022-01-14)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.0.7](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.6...v9.0.7) (2021-12-13)

### Bug Fixes

- **h5p-webcomponents:** corrected external dispatcher check in player ([6cd5cb8](https://github.com/Lumieducation/h5p-webcomponents/commit/6cd5cb8c531c7b63b9909267d9a25c815f3a81e9))

## [9.0.6](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.5...v9.0.6) (2021-12-13)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.1034.0 ([515b851](https://github.com/Lumieducation/h5p-webcomponents/commit/515b851177e584b068a075788f4041493b8c7d72))
- **h5p-webcomponents:** corrected external dispatcher check ([1faf2de](https://github.com/Lumieducation/h5p-webcomponents/commit/1faf2dedac7c18b3bcc33ec5d8b199560a28097f))

## [9.0.5](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.4...v9.0.5) (2021-11-22)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [9.0.4](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.3...v9.0.4) (2021-11-17)

### Bug Fixes

- **deps:** update dependency react-bootstrap to v1.6.4 ([89e8ed0](https://github.com/Lumieducation/h5p-webcomponents/commit/89e8ed0cf74848d9a4856e35444027866c20c305))
- **h5p-webcomponents:** fallback for right metadata ([#1898](https://github.com/Lumieducation/h5p-webcomponents/issues/1898)) ([c46a4bc](https://github.com/Lumieducation/h5p-webcomponents/commit/c46a4bc62f00b7177773cf615cade7faffd9835c))

## [9.0.3](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.2...v9.0.3) (2021-09-24)

### Bug Fixes

- **ui components:** added resize method ([#1788](https://github.com/Lumieducation/h5p-webcomponents/issues/1788)) ([46915ad](https://github.com/Lumieducation/h5p-webcomponents/commit/46915ad0e8a16b8e7f6b71373b9043d1918448a5))

## [9.0.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.1...v9.0.2) (2021-09-21)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.990.0 ([8bbc194](https://github.com/Lumieducation/h5p-webcomponents/commit/8bbc19445bb486c4408572a171b897b2494a5ae1))
- **h5p-webcomponents:** contents not deleted from integration on merge ([c381e2e](https://github.com/Lumieducation/h5p-webcomponents/commit/c381e2ecb5dca2d21b24c48e32e96c8f296bc1f6))

## [9.0.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v9.0.0...v9.0.1) (2021-09-16)

### Bug Fixes

- **h5p-server:** license html now complete ([#1754](https://github.com/Lumieducation/h5p-webcomponents/issues/1754)) ([539c3bd](https://github.com/Lumieducation/h5p-webcomponents/commit/539c3bdb0ccf13ed4c04d536d34be156f2280cc8))

# [9.0.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.2.0...v9.0.0) (2021-09-11)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.987.0 ([48788a3](https://github.com/Lumieducation/h5p-webcomponents/commit/48788a3080366ef05472710925b70c9dbfbece64))
- **h5p-webcomponents:** fixed getCopyrightHtml bug ([fac213c](https://github.com/Lumieducation/h5p-webcomponents/commit/fac213cf70108bbab298d00c7c63a40cc184c848))

# [8.2.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.7...v8.2.0) (2021-09-10)

### Features

- **all:** improved handling of native H5P app bar ([#1743](https://github.com/Lumieducation/h5p-webcomponents/issues/1743)) ([45c3de7](https://github.com/Lumieducation/h5p-webcomponents/commit/45c3de7c6a89d4f0ae5a9d64581e70dbf57b8771))

## [8.1.7](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.6...v8.1.7) (2021-08-31)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.1.6](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.5...v8.1.6) (2021-08-18)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.1.5](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.4...v8.1.5) (2021-08-18)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.1.4](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.3...v8.1.4) (2021-07-22)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.945.0 ([5708677](https://github.com/Lumieducation/h5p-webcomponents/commit/570867763538590c6102071115499634447d75cf))

## [8.1.3](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.2...v8.1.3) (2021-07-13)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.1.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.1...v8.1.2) (2021-07-11)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.1.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.1.0...v8.1.1) (2021-07-08)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [8.1.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.0.1...v8.1.0) (2021-06-05)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [8.0.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v8.0.0...v8.0.1) (2021-05-11)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [8.0.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.5.2...v8.0.0) (2021-05-07)

### Bug Fixes

- **deps:** update dependency http-proxy-middleware to v1.3.0 ([8344b6c](https://github.com/Lumieducation/h5p-webcomponents/commit/8344b6ce54b2124a55bee6cbfdafa69f80bde107))

### Features

- **h5p-server:** core update ([#1366](https://github.com/Lumieducation/h5p-webcomponents/issues/1366)) ([75e1d96](https://github.com/Lumieducation/h5p-webcomponents/commit/75e1d96d8415e9485d33f4a690e71311ff7a5a4b))

### BREAKING CHANGES

- **h5p-server:** IH5PConfig type has new configuration values for the H5P Content Hub. Implementions need to extend their implementation accordingly and set default values. H5PAjaxEndpoint.postAjax has a new parameter for the query parameter "hubId". If implementations don't use the h5p-express package, you must change your code accordingly.

## [7.5.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.5.1...v7.5.2) (2021-04-25)

### Bug Fixes

- **deps:** update dependency ajv to v8 ([#1248](https://github.com/Lumieducation/h5p-webcomponents/issues/1248)) ([90fcabd](https://github.com/Lumieducation/h5p-webcomponents/commit/90fcabda1cb756c4842de54a72095364183974fe))
- **h5p-webcomponent:** h5p integration object performs deep merge ([#1340](https://github.com/Lumieducation/h5p-webcomponents/issues/1340)) ([841c360](https://github.com/Lumieducation/h5p-webcomponents/commit/841c360599998a52032eef073fa2d4c3bf148dba)), closes [#1296](https://github.com/Lumieducation/h5p-webcomponents/issues/1296)

## [7.5.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.5.0...v7.5.1) (2021-04-01)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [7.5.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.3.1...v7.5.0) (2021-03-27)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [7.4.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.3.1...v7.4.0) (2021-03-21)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [7.3.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.3.0...v7.3.1) (2021-03-14)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [7.3.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.2.0...v7.3.0) (2021-03-14)

### Bug Fixes

- **deps:** pin dependencies ([e1420f6](https://github.com/Lumieducation/h5p-webcomponents/commit/e1420f6c63cb4a667d5ce53409392164cc4b7c54))

# [7.2.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.1.0...v7.2.0) (2021-03-04)

### Bug Fixes

- **deps:** pin dependencies ([f01d554](https://github.com/Lumieducation/h5p-webcomponents/commit/f01d554143cbbf2c5ed832ca2f360cd8cf2324be))

# [7.1.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v6.2.0...v7.1.0) (2021-02-25)

### Features

- **h5p-react:** added xAPI collector to player ([5802e6f](https://github.com/Lumieducation/h5p-webcomponents/commit/5802e6fa287c743a7be638f06404d13f5444dd19))

## [7.0.2](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.0.1...v7.0.2) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

## [7.0.1](https://github.com/Lumieducation/h5p-webcomponents/compare/v7.0.0...v7.0.1) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents

# [7.0.0](https://github.com/Lumieducation/h5p-webcomponents/compare/v6.2.0...v7.0.0) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-webcomponents
