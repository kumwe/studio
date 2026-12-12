# Studio playground and integration guides

This site pairs the released Studio browser module with working examples. The editor starts locally.
Visitors can edit a sample, start blank, inspect their draft and download a project without an account.
The host guides explain how to add persistence, authenticated preview and publication.

## Release selection

The default playground tracks the highest verified stable Studio version. Until the first stable release,
it shows the latest verified beta with its prerelease label. A failed check must leave the previous
deployment in place. Pull requests build and test the site without publishing it.

## Hosting

Use GitHub Pages with GitHub Actions as the source for this repository. Verify the domain, configure
`studio.kumwe.net` in Pages settings, then point the `studio` DNS CNAME at `kumwe.github.io` and enforce
HTTPS. The site must also work under the project path `/studio/`. Do not put credentials, uploaded
projects or host configuration for a live application in the Pages artifact.
