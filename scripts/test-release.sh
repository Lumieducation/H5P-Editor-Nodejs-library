#!/usr/bin/env bash
# Exercise the release entry point against a real Git remote and fake npm/GitHub.
set -euo pipefail

release_script=$(cd "$(dirname "$0")" && pwd)/release.sh
fixture=$(mktemp -d)
trap 'rm -rf "$fixture"' EXIT
cd "$fixture"
mkdir bin state
export RELEASE_TEST_STATE="$fixture/state" COMPETING_CLONE="$fixture/competitor"
export PATH="$fixture/bin:$PATH" GIT_ALLOW_PROTOCOL=file
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=Test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=Test GIT_COMMITTER_EMAIL=test@example.invalid
export GITHUB_REF=refs/heads/master PUBLISH_TAG=''

cat > bin/npx <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ $1 == --no-install && $2 == lerna ]]
case $3 in
    version)
        [[ " $* " == *' --no-push '* ]]
        echo version >> "$RELEASE_TEST_STATE/version"
        echo '{"version":"11.0.1"}' > lerna.json
        git commit -qam 'v11.0.1'
        git tag -a v11.0.1 -m v11.0.1
        git -C "$COMPETING_CLONE" commit -q --allow-empty -m 'Concurrent master update'
        git -C "$COMPETING_CLONE" push -q origin master
        ;;
    publish)
        [[ " $* " == *' from-package '* ]]
        [[ $GITHUB_SHA == "$(git rev-parse HEAD)" ]]
        [[ $GITHUB_REF == "refs/tags/$(git describe --exact-match HEAD)" ]]
        echo "$GITHUB_SHA" >> "$RELEASE_TEST_STATE/publish"
        ;;
    *) exit 2 ;;
esac
MOCK
cat > bin/gh <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ $1 == release ]]
case $2 in
    view)
        [[ -f "$RELEASE_TEST_STATE/release-$3" ]] || exit 1
        echo false # An existing public release has isDraft=false.
        ;;
    create)
        [[ " $* " == *' --verify-tag '* ]]
        [[ ! -e "$RELEASE_TEST_STATE/release-$3" ]]
        git ls-remote --exit-code origin "refs/tags/$3" >/dev/null
        touch "$RELEASE_TEST_STATE/release-$3"
        echo "$3" >> "$RELEASE_TEST_STATE/create"
        ;;
    *) exit 2 ;;
esac
MOCK
chmod +x bin/npx bin/gh

git init -q --bare --initial-branch=master origin.git
git init -q --initial-branch=master runner
cd runner
git remote add origin "$fixture/origin.git"
echo '{"version":"11.0.0"}' > lerna.json
echo '# [11.0.0](https://example.invalid/compare/v10.0.4...v11.0.0)' > CHANGELOG.md
git add .
git commit -qm v11.0.0
git tag -a v11.0.0 -m v11.0.0
tag_sha=$(git rev-parse HEAD)
git commit -q --allow-empty -m 'fix: a new change'
git push -q --follow-tags origin master
git clone -q "$fixture/origin.git" "$COMPETING_CLONE"

# An older CI build finishes after master advances. No release work can run.
export SOURCE_SHA="$tag_sha" GITHUB_SHA="$tag_sha"
git switch -q --detach "$SOURCE_SHA"
bash "$release_script"
[[ ! -e "$RELEASE_TEST_STATE/version" && ! -e "$RELEASE_TEST_STATE/publish" ]]

# Advance master after local versioning. The remote must accept neither ref.
git switch -q master
SOURCE_SHA=$(git rev-parse HEAD)
GITHUB_SHA=$SOURCE_SHA
touch "$RELEASE_TEST_STATE/release-v11.0.0"
if bash "$release_script"; then
    echo 'Expected the release push to fail' >&2
    exit 1
fi
[[ -s "$RELEASE_TEST_STATE/version" && ! -e "$RELEASE_TEST_STATE/publish" && ! -e "$RELEASE_TEST_STATE/create" ]]
[[ $(git --git-dir="$fixture/origin.git" rev-parse master) == "$(git -C "$COMPETING_CLONE" rev-parse HEAD)" ]]
if git --git-dir="$fixture/origin.git" show-ref --verify --quiet refs/tags/v11.0.1; then
    echo 'Rejected branch push left a remote version tag' >&2
    exit 1
fi

# Start a fresh runner for the recovery dispatch, carrying artifacts for the tag.
git clone -q "$fixture/origin.git" "$fixture/recovery"
cd "$fixture/recovery"
rm "$RELEASE_TEST_STATE/release-v11.0.0"
GITHUB_SHA=$(git rev-parse HEAD)
PUBLISH_TAG=v11.0.0
SOURCE_SHA=$GITHUB_SHA
if bash "$release_script"; then
    echo 'Expected recovery to reject artifacts from a different commit' >&2
    exit 1
fi
[[ ! -e "$RELEASE_TEST_STATE/publish" ]]
SOURCE_SHA=$tag_sha
bash "$release_script"
bash "$release_script"
[[ $(sort -u "$RELEASE_TEST_STATE/publish") == "$tag_sha" ]]
[[ $(cat "$RELEASE_TEST_STATE/create") == v11.0.0 ]]
[[ $(cat "$RELEASE_TEST_STATE/version") == version ]]
echo 'Release regression checks passed.'
