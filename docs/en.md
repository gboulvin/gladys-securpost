# SecurPost

Connect your SecurPost smart mailbox to Gladys

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **SecurPost** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

> **Current limitation.** SecurPost does not offer a sign-in for Gladys yet, nor a documented way to get an API token. Until it does, the integration only works for people who already have a SecurPost API access token, and that token expires. A "Connect" button will replace it as soon as SecurPost allows it.

Open the **Configuration** tab and fill in:

- **Access token**: a temporary access token of the SecurPost API. Replace it when it expires.
- **Only this mailbox (id)**: optional. Leave it empty to find every mailbox of your account.
- **API address**: leave the default unless told otherwise.
- **Refresh interval**: how often the mailbox is read (60 s minimum).

Save, then use **Test the connection**. The integration works through the SecurPost cloud, so Gladys needs an internet connection.

## Usage

Once configured, run a scan: each mailbox of your account appears under its SecurPost name. Add it to Gladys to get:

- **Mail present** and **Mail waiting** (number of deliveries);
- **Content**: the last thing detected, `letter`, `parcel`, `empty` or `unknown`;
- **Door open**, as of the last event of the mailbox;
- **Battery** and **Battery low**.

The device badge turns to "unreachable" when the mailbox loses its connection to SecurPost.

Mailbox added with version 1.1.0? Run a scan and update the device to get the new features.

## Scenes and dashboards

- **Triggers**: _Mail delivered_ (each new delivery, with a letter / parcel filter), _Mailbox emptied_, _Battery low_ and _Mailbox disconnected_. Variables: `battery`, `mail_count` and `content`.
- **Action**: _Check the mailbox_ reads the mailbox now and returns `mail_present`, `door_open`, `battery`, `mail_count` and `content`. Choose the mailbox if you have several. It never fires a trigger itself.
- **Widget**: _Mailbox_ shows the mail waiting, the battery, the last detection and a refresh button. Choose the mailbox in its settings.

The mailbox is read at the refresh interval: a trigger can be late by that much, and mail delivered then taken between two reads is not seen.

## Troubleshooting

- **"SecurPost refused the access token"**: the token is wrong or has expired, enter a new one.
- **"The SecurPost cloud cannot be reached"**: check the internet connection of Gladys. The integration tries again every minute.
- **No mailbox found**: check that it is paired in the SecurPost app, and that the mailbox id is empty.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-securpost/issues).
