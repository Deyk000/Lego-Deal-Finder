# Portability and backup

The owner-only recovery package preserves original Git IDs, the approved screenshots, official reference photographs, project specification and a consistent snapshot of the ignored SQLite database. Store it privately offline. It includes the personal-use photographs. The separate GitHub bundle preserves the complete source, specification, research, original CC BY-SA references and credits, and the same sequence of commits, branches and tags. It omits 47 official photographs and 59 derived screenshot/overview files throughout history. The approved design implementation and provenance remain in both copies. Commits descending from the first excluded file have different IDs in the GitHub lineage. Original hashes in historical documentation refer to the owner-only lineage. Use tag names in the GitHub copy.

## Restore exact project progress on another machine

Extract the owner-only ZIP into an empty private directory, enter that directory and run the following. Git, Python 3 and Node/npm are sufficient for the local backend and Expo development setup. The toolchain versions tested are recorded in docs/research/toolchain.md. The SQL snapshot needs no reimport.

    sha256sum -c SHA256SUMS
    git clone brickwatch-full.bundle brickwatch
    cd brickwatch
    git remote remove origin
    mkdir -p var
    cp ../brickwatch.sqlite3 var/brickwatch.sqlite3
    git fsck --full
    git status --short --branch
    git show-ref --heads --tags
    python3 scripts/check_continuity.py
    python3 -m unittest discover -s tests -v
    cd mobile && npm ci

Run the app and API using README.md. Only main existed at backup time. A normal bundle clone restores that branch and the tags. No account tokens, personal Git config, generated builds, dependency directories or temporary research HTML are needed for this restore.

## Connect the GitHub-safe copy

Use the separate file named brickwatch-github.bundle. From the directory containing it, run the following in a shell with Git and GitHub CLI. Authenticate using your account with write access, preferably through the browser login flow. Never embed credentials in the repository URL.

    gh auth login
    gh auth setup-git
    git clone brickwatch-github.bundle brickwatch-github
    cd brickwatch-github
    git remote set-url origin https://github.com/Deyk000/Lego-Deal-Finder.git
    git status --short --branch
    git remote -v
    git ls-remote --heads --tags origin

From that same clone, the following commands push all local branches and tags in one transaction only after GitHub confirms the destination is private and writable. This backup has one branch, main. Existing incompatible refs will cause an ordinary push rejection. Keep both histories and reconcile separately if the destination has unrelated work. Do not force-push or mirror-delete destination refs.

    (
      set -eu
      test "$(git remote get-url --push origin)" = "https://github.com/Deyk000/Lego-Deal-Finder.git"
      test "$(gh api repos/Deyk000/Lego-Deal-Finder --jq '.private and .permissions.push')" = true
      git push --atomic --dry-run origin 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
      git push --atomic origin 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
      git ls-remote --heads --tags origin
    )

Compare the returned ref names and hashes with git show-ref --heads --tags in the GitHub-safe clone. Future work on GitHub should descend from this filtered lineage. Keep backups outside the checkout. Do not merge the canonical history back into it. If needed for local visual work, copy only the private photos and derived screenshots from the owner's restored checkout to their same paths in the GitHub clone. They are ignored there. The review requires these personal files. Retain the accompanying notices. Re-audit future additions before uploading.

## Verification scope

The GitHub CLI returned HTTP 401 during preparation. Repository visibility, existing GitHub history and write access remain unverified. No push was attempted. The source checkout retains no GitHub remote. The object/path audit and test restores apply to the supplied bundles at this checkpoint, not to future commits.
