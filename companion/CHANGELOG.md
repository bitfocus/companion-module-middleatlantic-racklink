# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Outlet numbers can use variables and expressions.
- Hostnames can be used as the address.
- The connection tries again every 30 seconds after a failure.

### Changed

- Moved to the current Companion module API.
- The password is stored with Companion's other secrets.

### Fixed

- Connection problems show the reason instead of "Unknown error".

## [1.0.1]

- Last release for Companion 2.
