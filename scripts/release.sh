#!/usr/bin/env bash
set -euo pipefail

# CI holds the release concurrency group and has tested SOURCE_SHA. Refresh
# master after acquiring the group because another push can land during CI.
git fetch --tags origin refs/heads/master:refs/remotes/origin/master
master=$(git rev-parse origin/master)
previous_tag=$(git describe --tags --first-parent --abbrev=0 --match 'v[0-9]*' "$master")

if [[ -n ${PUBLISH_TAG:-} ]]; then
    if [[ $PUBLISH_TAG != "$previous_tag" || $(git rev-parse "$previous_tag^{commit}") != "$SOURCE_SHA" ]]; then
        echo "Recovery requires a build of the latest release tag on master ($previous_tag)." >&2
        exit 1
    fi
    git switch --detach "$SOURCE_SHA"
    tag=$previous_tag
else
    if [[ $master != "$GITHUB_SHA" ]]; then
        echo "Skipping release because master advanced beyond this run."
        exit 0
    fi
    if [[ $(git rev-parse HEAD) != "$SOURCE_SHA" || $SOURCE_SHA != "$master" ]]; then
        echo "The release checkout must match the tested master commit." >&2
        exit 1
    fi
    # A GitHub release is the final step after npm publication. Finish any
    # interrupted publication before creating another version.
    if [[ $(gh release view "$previous_tag" --json isDraft --jq '.isDraft') != false ]]; then
        echo "Confirm the GitHub release for $previous_tag or dispatch CI with publish_tag=$previous_tag to finish it." >&2
        exit 1
    fi
    npx --no-install lerna version --yes --conventional-commits --no-push
    if [[ $(git rev-parse HEAD) == "$SOURCE_SHA" ]]; then
        echo "Lerna found no changes to release."
        exit 0
    fi
    tag="v$(node -p "require('./lerna.json').version")"
    test "$(git rev-parse "$tag^{commit}")" = "$(git rev-parse HEAD)"
    # If master advances now, Git rejects BOTH refs. Lerna's default push
    # retries without --atomic and can leave an orphaned tag.
    git push --atomic origin HEAD:refs/heads/master "refs/tags/$tag"
fi

test "$tag" = "v$(node -p "require('./lerna.json').version")"
# libnpmpublish takes its source dependency from these two variables. Keep
# the workflow identity and run URL, and identify the actual tagged source.
GITHUB_REF="refs/tags/$tag" GITHUB_SHA="$(git rev-parse HEAD)" \
    npx --no-install lerna publish from-package --yes

if draft=$(gh release view "$tag" --json isDraft --jq '.isDraft'); then
    if [[ $draft == true ]]; then
        echo "Publish the existing GitHub draft release for $tag." >&2
        exit 1
    fi
else
    notes=$(mktemp)
    trap 'rm -f "$notes"' EXIT
    awk -v version="${tag#v}" '
        /^#+ \[[0-9]+\./ {
            if (found) exit
            found = index($0, "[" version "](") > 0
        }
        found { print }
    ' CHANGELOG.md > "$notes"
    test -s "$notes"
    gh release create "$tag" --verify-tag --title "$tag" --notes-file "$notes"
fi
