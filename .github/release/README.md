# Seen 1.1.5 publication

The read-only build job runs the test suite, dependency and binary scans, then checks the archive against the repository and the pinned runtime hashes. It emits the archive SHA-256 and uploads the package and validation report.

After that job passes, the main-branch publish job runs only for this repository and version. `publish_1_1_5.py` requires the reviewed archive digest, checks the exact commit, downloads the artifact from that run and validates it again. It creates a private draft, checks all four assets and private vulnerability reporting, then publishes v1.1.5 as a regular release and verifies the tag and anonymous downloads. Existing releases and assets are preserved. No deployment is performed.

Previous version-specific scripts remain for history. See [the release process](../../docs/release-process.md) for the full sequence.
