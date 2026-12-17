# Security policy

## Private reporting setup

The source repository is public. Before publishing a release, maintainers must enable GitHub private vulnerability reporting and verify that **Security → Advisories → Report a vulnerability** is available. Enablement could not be independently confirmed in the 2026-10-12 repository review; see [the review](docs/repository-review-2026-10-12.md). No private contact address or response SLA is invented here.

## Reporting a vulnerability

Use this repository's private vulnerability reporting facility. Do not include credentials, real viewer lists, private message content, or production identifiers in public issues.

Include the plugin and Mattermost versions, affected endpoint or component, relevant server topology, a minimal reproduction using synthetic accounts, expected and actual behavior, and impact. Redact cookies, tokens and deployment identifiers from logs or HAR files.

If private reporting is unavailable, request a private reporting channel without posting exploit details or sensitive data publicly. Maintainers must provide that channel before requesting detailed reports.

## Supported scope

Version 1.1.5 rebuilds both Linux executables with Go 1.26.12 and golang.org/x/net 0.64.0. The first 1.1.5 branch scan reported [GO-2026-7051](https://pkg.go.dev/vuln/GO-2026-7051), [GO-2026-7052](https://pkg.go.dev/vuln/GO-2026-7052) and [GO-2026-6859](https://pkg.go.dev/vuln/GO-2026-6859) at symbol level with the 1.1.4 toolchain and dependencies. Prefer 1.1.5 over the older installers. ESLint, typescript-eslint and their lockfile dependencies were updated to address npm audit findings in development tooling. The browser bundle is unchanged from 1.1.5-rc.2.

See [release readiness](docs/release-readiness.md) and [the 1.1.5 notes](docs/release-1.1.5.md). Use the successful CI run for the release commit for scan results. A long-term support policy and patch response timeline have not been established. Review status is not a guarantee that all vulnerabilities have been found.

Security-relevant behavior includes:

- Mattermost gateway authentication and CSRF handling;
- channel membership and read permission checks;
- author-only summaries and viewer lists;
- isolation of receipts between users and messages;
- safe profile rendering, retention, dependency handling and release provenance.

The trusted computing base includes Mattermost, its database, administrators and other privileged server-side plugins. A compromised host, malicious privileged plugin or malicious browser extension is outside the plugin's ordinary-user authorization boundary.

## Important limitations

- A client can report its own view of an accessible message without a human reading it. This is inherent in viewport receipts, not evidence of identity spoofing.
- Undelivered receipts are held in browser memory. This is not durable offline messaging.
- Version 1.0.1 prevents receipt resurrection after a deletion tombstone commits; storage failures, old writers and mixed-version deployments are excluded from that guarantee. Deleted-message API access remains denied.
- Retention does not remove database backups or guarantee immediate erasure on user/channel deletion.
- Server concurrency controls are process-local; per-user limiting is local to each process, and real HA/load validation is not claimed.
- Go module-level scanners can flag the unmaintained x/crypto/openpgp package (GO-2026-5932). The receipt plugin does not import OpenPGP; verify the compiled dependency list and current scanner output for each release rather than assuming that every x/crypto package is used or that the module is entirely free of advisories.

Maintainers should reproduce findings privately, add regression tests, issue a versioned fix, and document affected versions and deployment requirements. Do not publish a changed binary under an unchanged checksum or silently replace an audited release artifact.
