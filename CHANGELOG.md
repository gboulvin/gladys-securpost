# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

### Added

- Every mailbox of the SecurPost account is discovered automatically, under its own name. The mailbox id is now optional and restricts the discovery to one mailbox.
- New device features: mail waiting (count), content (letter, parcel, empty, unknown) and battery low. Run a scan and update a mailbox added with 1.1.0 to get them.
- `mail_delivered` can be filtered by content (letter or parcel). The triggers and the `refresh_mailbox` action give the mail count and the content.
- The action and the widget let you choose the mailbox when there are several. The widget shows the last detection and a lost connection.
- The device badge shows a mailbox that lost its connection as unreachable.
- The SecurPost sign-in (OAuth 2) is ready in the code, but not offered yet: SecurPost must first register Gladys.

### Changed

- "Mail present" is a generic input instead of a motion sensor.
- The documentation says that SecurPost offers no documented way to get an access token yet, and has a troubleshooting section.

### Fixed

- `mail_delivered` fires for each new delivery, even when the mailbox was not emptied since the previous one.
- The connection status follows reality: it is updated when the configuration is saved and after each read, and a refused token no longer shows as connected.
- An unknown battery level is no longer returned as 0 % by the `refresh_mailbox` action.
- A change that happens while the integration restarts is no longer missed.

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
