# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [11.0.10](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.9...v11.0.10) (2026-12-10)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.6](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.5...v11.0.6) (2026-12-06)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.5](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.4...v11.0.5) (2026-12-05)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.4](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.3...v11.0.4) (2026-12-04)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.3](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.2...v11.0.3) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.1...v11.0.2) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [11.0.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v11.0.0...v11.0.1) (2026-12-03)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [11.0.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v10.0.4...v11.0.0) (2026-12-02)

- feat(h5p-server)!: reject packages with unsatisfied library dependencies (#4625) ([13f700a](https://github.com/Lumieducation/H5P-Nodejs-library/commit/13f700aebbe4fa68f4c065645d3abf1a2f5b7ef3)), closes [#4625](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4625)

### Bug Fixes

- declare minimum supported Node.js version on publishable packages ([1fc77a1](https://github.com/Lumieducation/H5P-Nodejs-library/commit/1fc77a1faed5aefbd4ed6e75f8af713a0ca84df6)), closes [#4588](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4588)
- **deps:** update dependency esbuild to ^0.27.0 ([#4403](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4403)) ([7c0ad6c](https://github.com/Lumieducation/H5P-Nodejs-library/commit/7c0ad6c2179ecad11da308ad3f12f023a36c40ff))
- **deps:** update dependency esbuild to ^0.28.0 ([#4452](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4452)) ([9e693fb](https://github.com/Lumieducation/H5P-Nodejs-library/commit/9e693fb978580d5761c9e14528c41f56ffed0339))
- **deps:** update dependency mime-types to v3 ([#3994](https://github.com/Lumieducation/H5P-Nodejs-library/issues/3994)) ([543e885](https://github.com/Lumieducation/H5P-Nodejs-library/commit/543e88541d4b2e07074bcbd0bc0693b4660bd5f7))
- **h5p-html-exporter:** stop dropping modern CSS when minifying styles ([#4621](https://github.com/Lumieducation/H5P-Nodejs-library/issues/4621)) ([2037c5c](https://github.com/Lumieducation/H5P-Nodejs-library/commit/2037c5c78f24105144473c53cbde652ea980cafa))

### BREAKING CHANGES

- Packages whose libraries declare preloaded, editor or
  dynamic dependencies that are neither shipped inside the package nor
  already installed are now refused at import time instead of installing
  and failing later in the browser. As a direct consequence,
  H5P.BranchingScenario is no longer installable from the content-type
  hub on a fresh system, since it depends on a version of
  H5P.InteractiveVideo the hub does not ship alongside it. Integrators
  who need the previous behaviour (e.g. because they only import content
  to view or export it) can set validateLibraryDependencies to false.
  IH5PConfig gains a required validateLibraryDependencies member, which
  is itself a breaking change for anyone implementing IH5PConfig
  directly rather than using the bundled H5PConfig.
- published packages now declare engines.node >=22.12.0.
  Installing on an older Node version will be flagged by npm/pnpm/yarn at
  install time instead of failing at runtime. (#4588)

## [10.0.4](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v10.0.3...v10.0.4) (2025-03-08)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [10.0.3](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v10.0.2...v10.0.3) (2025-03-08)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [10.0.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v10.0.1...v10.0.2) (2025-03-07)

### Bug Fixes

- fix package publish ([4817bcf](https://github.com/Lumieducation/H5P-Nodejs-library/commit/4817bcf648ce5325610262579c7ab540a167544c))

## [10.0.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v10.0.0...v10.0.1) (2025-03-06)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [10.0.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.3.2...v10.0.0) (2025-03-05)

### Bug Fixes

- adaptions for changes in H5P core and H5P.SingleChoiceSet ([ac6b720](https://github.com/Lumieducation/H5P-Nodejs-library/commit/ac6b7209c95f27578d66fa87b7cfcd3fa1155823))
- **deps:** update dependency aws-sdk to v2.1460.0 ([cd5cc52](https://github.com/Lumieducation/H5P-Nodejs-library/commit/cd5cc5236cb7fc0209c5c6e64b10e698435677c5))
- **deps:** update dependency express-fileupload to v1.4.1 ([fd7b835](https://github.com/Lumieducation/H5P-Nodejs-library/commit/fd7b8354503a9597dbbbb4b21338be5d6dc33b6a))
- **deps:** update dependency fs-extra to v11.2.0 ([c9d8c8b](https://github.com/Lumieducation/H5P-Nodejs-library/commit/c9d8c8b2786352427b7d70a8bc0bf9d056c9267c))
- **deps:** update dependency fs-extra to v11.3.0 ([#3871](https://github.com/Lumieducation/H5P-Nodejs-library/issues/3871)) ([15b79aa](https://github.com/Lumieducation/H5P-Nodejs-library/commit/15b79aa6722e01344cae3be7d119a2d1559b0c90))
- **deps:** update dependency postcss to v8.4.30 ([5c54669](https://github.com/Lumieducation/H5P-Nodejs-library/commit/5c546691c91cca106c9fba7c7185a3245a6dc748))
- **deps:** update dependency postcss to v8.4.31 ([36ed132](https://github.com/Lumieducation/H5P-Nodejs-library/commit/36ed132b66818c7693bf23f3ef6e69cc8040f220))
- **deps:** update dependency postcss to v8.4.32 ([c8b62b1](https://github.com/Lumieducation/H5P-Nodejs-library/commit/c8b62b1c3a8495a009c3f6965c191556b054387a))
- **deps:** update dependency postcss to v8.4.33 ([59422af](https://github.com/Lumieducation/H5P-Nodejs-library/commit/59422afcdc350fb91c44d44164c31d13111b4508))
- **deps:** update dependency postcss to v8.4.34 ([199eccb](https://github.com/Lumieducation/H5P-Nodejs-library/commit/199eccb3855143c49c56d82efadba794a5a93de0))
- **deps:** update dependency postcss to v8.4.35 ([78f997c](https://github.com/Lumieducation/H5P-Nodejs-library/commit/78f997c8acde7b8515cd27f8b81eb7697c311a3c))
- **deps:** update dependency postcss to v8.4.36 ([b60323f](https://github.com/Lumieducation/H5P-Nodejs-library/commit/b60323f422d10530eb4e82986d2434265cb053dc))
- **deps:** update dependency postcss to v8.4.38 ([bda804d](https://github.com/Lumieducation/H5P-Nodejs-library/commit/bda804d2ec8c00d50b1bc50573e47c0b580537a3))
- **deps:** update dependency postcss to v8.4.39 ([c49eed5](https://github.com/Lumieducation/H5P-Nodejs-library/commit/c49eed55d2fcc2820ab0c39a8308cb02813418ee))
- **deps:** update dependency postcss to v8.4.40 ([2888a4b](https://github.com/Lumieducation/H5P-Nodejs-library/commit/2888a4bafe86b853125ed882f5df6065d628be43))
- **deps:** update dependency postcss to v8.4.49 ([803da31](https://github.com/Lumieducation/H5P-Nodejs-library/commit/803da31b0b0d6e060e72aa29bfa8467c0bc94708))
- **deps:** update dependency postcss-import to v16 ([3d3a8a5](https://github.com/Lumieducation/H5P-Nodejs-library/commit/3d3a8a514865ee7d2d708b0861181e7dcc2659e5))
- **deps:** update dependency postcss-safe-parser to v7 ([491df08](https://github.com/Lumieducation/H5P-Nodejs-library/commit/491df083278c1f37248fbadd051d01cc7dbfaa1b))
- **deps:** update dependency postcss-safe-parser to v7.0.1 ([75e0583](https://github.com/Lumieducation/H5P-Nodejs-library/commit/75e0583bcc844214d9b81053d7a2f3cfdf296897))
- **deps:** update dependency simple-redis-mutex to v2 ([#3822](https://github.com/Lumieducation/H5P-Nodejs-library/issues/3822)) ([535df73](https://github.com/Lumieducation/H5P-Nodejs-library/commit/535df73e4ecb988d78c139f5a1e9f7d391351453))
- **deps:** update dependency uglify-js to v3.18.0 ([a608b41](https://github.com/Lumieducation/H5P-Nodejs-library/commit/a608b416f53b66c3d0aaa08fd455aefc21059e97))
- **deps:** update dependency uglify-js to v3.19.3 ([c007b9a](https://github.com/Lumieducation/H5P-Nodejs-library/commit/c007b9ab90a2e947ffbba03a047fe2273904f518))
- uglified scripts aren't emitted as modules ([b0d7e4d](https://github.com/Lumieducation/H5P-Nodejs-library/commit/b0d7e4d13fd27b5cd627def6803d7d412821c001))

### BREAKING CHANGES

- **deps:** packaged build files are now ES2022, h5p-redis-lock now uses redis instead of ioredis

## [9.3.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.3.1...v9.3.2) (2023-09-20)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.3.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.3.0...v9.3.1) (2023-09-01)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.1437.0 ([a1a9d68](https://github.com/Lumieducation/H5P-Nodejs-library/commit/a1a9d68d30817f75be0c5576b3cf039c2df6d4df))
- **deps:** update dependency postcss to v8.4.28 ([1670a50](https://github.com/Lumieducation/H5P-Nodejs-library/commit/1670a50975d861ee5931e19657684615b1d75803))
- **deps:** update dependency postcss to v8.4.29 ([76d5693](https://github.com/Lumieducation/H5P-Nodejs-library/commit/76d569356113fb5fe93194a4c03ef2aee9169d9f))

# [9.3.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.2.2...v9.3.0) (2023-07-31)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.1415.0 ([5af96c0](https://github.com/Lumieducation/H5P-Nodejs-library/commit/5af96c02f470cb921b4e263478096d0100a0094e))
- **deps:** update dependency postcss to v8.4.25 ([f65e323](https://github.com/Lumieducation/H5P-Nodejs-library/commit/f65e323a08c8e15fbf7f9011444c4caae2fdbc23))
- **deps:** update dependency postcss to v8.4.26 ([9e79690](https://github.com/Lumieducation/H5P-Nodejs-library/commit/9e796900ad08ebbc874905d4c84f49e8ffddaf84))
- **deps:** update dependency postcss to v8.4.27 ([11777d2](https://github.com/Lumieducation/H5P-Nodejs-library/commit/11777d27c0668a8e0a792202e479b8e47207a6bb))

## [9.2.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.2.1...v9.2.2) (2023-06-11)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.2.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.2.0...v9.2.1) (2023-05-31)

### Bug Fixes

- **deps:** update dependency fs-extra to v11 ([298235f](https://github.com/Lumieducation/H5P-Nodejs-library/commit/298235f79e61e4f922cba3cd520d47d1eea6d04d))
- **deps:** update dependency i18next to v22 ([a748407](https://github.com/Lumieducation/H5P-Nodejs-library/commit/a748407dd864556641b97c920626da291f2c8f66))
- **deps:** update dependency postcss to v8.4.23 ([75535f0](https://github.com/Lumieducation/H5P-Nodejs-library/commit/75535f08f03750d44ad46284fe514e03b7c712a8))
- **deps:** update dependency postcss to v8.4.24 ([2355859](https://github.com/Lumieducation/H5P-Nodejs-library/commit/235585985708bd37ac11ea61e3580c19ec59ed19))
- html exporter compatible with [@import](https://github.com/import) ([dbc3ab9](https://github.com/Lumieducation/H5P-Nodejs-library/commit/dbc3ab9561529260cfc067351fa3f41b00d62a15))

# [9.2.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.1.2...v9.2.0) (2022-06-14)

### Bug Fixes

- **deps:** update dependency fs-extra to v10.0.1 ([3e4b063](https://github.com/Lumieducation/H5P-Nodejs-library/commit/3e4b0638a2b84a1cdde1a79ff575bfba10a17dfd))

## [9.1.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.1.1...v9.1.2) (2022-03-19)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.1.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.1.0...v9.1.1) (2022-03-12)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [9.1.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.10...v9.1.0) (2022-03-05)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.0.10](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.9...v9.0.10) (2022-02-23)

### Bug Fixes

- **deps:** update dependency dotenv to v16 ([#2083](https://github.com/Lumieducation/H5P-Nodejs-library/issues/2083)) ([2a1ef79](https://github.com/Lumieducation/H5P-Nodejs-library/commit/2a1ef7901adb6900430c86b12be04ae2b8acb60b))

## [9.0.9](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.8...v9.0.9) (2022-02-18)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.0.8](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.7...v9.0.8) (2022-01-14)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.0.6](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.5...v9.0.6) (2021-12-13)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.1034.0 ([515b851](https://github.com/Lumieducation/H5P-Nodejs-library/commit/515b851177e584b068a075788f4041493b8c7d72))

## [9.0.5](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.4...v9.0.5) (2021-11-22)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.0.4](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.3...v9.0.4) (2021-11-17)

### Bug Fixes

- **deps:** update dependency tmp-promise to v3.0.3 ([acb33f1](https://github.com/Lumieducation/H5P-Nodejs-library/commit/acb33f1f20a17eba8c92715806dbf386930613db))

## [9.0.3](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.2...v9.0.3) (2021-09-24)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [9.0.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.1...v9.0.2) (2021-09-21)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.990.0 ([8bbc194](https://github.com/Lumieducation/H5P-Nodejs-library/commit/8bbc19445bb486c4408572a171b897b2494a5ae1))

## [9.0.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v9.0.0...v9.0.1) (2021-09-16)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [9.0.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.2.0...v9.0.0) (2021-09-11)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.987.0 ([48788a3](https://github.com/Lumieducation/H5P-Nodejs-library/commit/48788a3080366ef05472710925b70c9dbfbece64))

# [8.2.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.7...v8.2.0) (2021-09-10)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [8.1.7](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.6...v8.1.7) (2021-08-31)

### Bug Fixes

- **h5p-html-exporter:** turkish characters in current working dir work ([#1720](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1720)) ([9632877](https://github.com/Lumieducation/H5P-Nodejs-library/commit/9632877022dd4075c5339c80a2acb669615fb525))
- **h5p-server:** improved file upload error message ([#1667](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1667)) ([3434133](https://github.com/Lumieducation/H5P-Nodejs-library/commit/3434133ddb862d301e93e2051debbb0a545617c8))

## [8.1.6](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.5...v8.1.6) (2021-08-18)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [8.1.5](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.4...v8.1.5) (2021-08-18)

### Bug Fixes

- **h5p-html-exporter:** YouTube links now work in exported files ([#1678](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1678)) ([a4d5f27](https://github.com/Lumieducation/H5P-Nodejs-library/commit/a4d5f276697a7cf60aa20b7defd7b6d9fcdd71a8))

## [8.1.4](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.3...v8.1.4) (2021-07-22)

### Bug Fixes

- **deps:** update dependency aws-sdk to v2.945.0 ([5708677](https://github.com/Lumieducation/H5P-Nodejs-library/commit/570867763538590c6102071115499634447d75cf))
- **h5p-html-exporter:** fix resource paths in Windows ([#1606](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1606)) ([e8fceeb](https://github.com/Lumieducation/H5P-Nodejs-library/commit/e8fceeb73eff692b859569798b9e99f740aa59ce))

## [8.1.3](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.2...v8.1.3) (2021-07-13)

### Bug Fixes

- **h5p-exporter:** already internalized URLs are kept as they are ([f9d7290](https://github.com/Lumieducation/H5P-Nodejs-library/commit/f9d729012c9d6f2cb04aae4d86af86c5b188a150))

## [8.1.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.1...v8.1.2) (2021-07-11)

### Bug Fixes

- **deps:** update dependency postcss-safe-parser to v6 ([#1505](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1505)) ([f2a596e](https://github.com/Lumieducation/H5P-Nodejs-library/commit/f2a596eb36789b3762aa657646d483d52d469d64))

## [8.1.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.1.0...v8.1.1) (2021-07-08)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [8.1.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.0.1...v8.1.0) (2021-06-05)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [8.0.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v8.0.0...v8.0.1) (2021-05-11)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [8.0.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.5.2...v8.0.0) (2021-05-07)

### Bug Fixes

- **deps:** update dependency http-proxy-middleware to v1.3.0 ([8344b6c](https://github.com/Lumieducation/H5P-Nodejs-library/commit/8344b6ce54b2124a55bee6cbfdafa69f80bde107))
- **html-exporter:** lazy loaded JS and CSS files work ([#1362](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1362)) ([450775b](https://github.com/Lumieducation/H5P-Nodejs-library/commit/450775be1a4922ca527863abfff5e4416d3f1381))

## [7.5.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.5.1...v7.5.2) (2021-04-25)

### Bug Fixes

- **deps:** update dependency ajv to v8 ([#1248](https://github.com/Lumieducation/H5P-Nodejs-library/issues/1248)) ([90fcabd](https://github.com/Lumieducation/H5P-Nodejs-library/commit/90fcabda1cb756c4842de54a72095364183974fe))

## [7.5.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.5.0...v7.5.1) (2021-04-01)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.5.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.3.1...v7.5.0) (2021-03-27)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.4.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.3.1...v7.4.0) (2021-03-21)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [7.3.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.3.0...v7.3.1) (2021-03-14)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.3.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.2.0...v7.3.0) (2021-03-14)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.2.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.1.0...v7.2.0) (2021-03-04)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.1.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v6.2.0...v7.1.0) (2021-02-25)

### Features

- **h5p-react:** added xAPI collector to player ([5802e6f](https://github.com/Lumieducation/H5P-Nodejs-library/commit/5802e6fa287c743a7be638f06404d13f5444dd19))

## [7.0.2](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.0.1...v7.0.2) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

## [7.0.1](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v7.0.0...v7.0.1) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter

# [7.0.0](https://github.com/Lumieducation/H5P-Nodejs-library/compare/v6.2.0...v7.0.0) (2021-02-18)

**Note:** Version bump only for package @lumieducation/h5p-html-exporter
