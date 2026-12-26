# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-26

### Added

- Scene triggers `battery_low` and `mailbox_disconnected`, fired once when the SecurPost API reports a low battery or a lost connection.
- The SecurPost client now follows the real API (`/integrations/v1/devices`, taken from the official Home Assistant integration): mail present comes from the waiting mail count, door open from the last event, battery from the reported level. Default API address: `https://api.securpost.app`.
- SecurPost smart mailbox device (mail present, door open, battery), read through the SecurPost cloud.
- Scene triggers `mail_delivered` and `mailbox_emptied`, scene action `refresh_mailbox`, dashboard widget `mailbox_status`.
- "Test the connection" action, manifest texts and documentation in English, French, German and Spanish.
- Cover image drawn for the integration.

### Removed

- The template demo devices and the Open-Meteo example.

[Unreleased]: https://github.com/gboulvin/gladys-securpost/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-securpost/releases/tag/v1.1.0
