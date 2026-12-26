# SecurPost

Connect your SecurPost smart mailbox to Gladys

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **SecurPost** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **API token**: the personal token of your SecurPost account.
- **Mailbox id**: the identifier of your mailbox in SecurPost. Changing it creates a new device.
- **API address**: leave the default unless told otherwise.
- **Refresh interval**: how often the mailbox is read (60 s minimum).

Save, then use **Test the connection**. The integration works through the SecurPost cloud, so the mailbox needs an internet connection.

## Usage

Once configured, run a scan: the **SecurPost mailbox** device appears with three features: mail present, door open and battery. Add it to your dashboards.

## Scenes and dashboards

- **Triggers**: _Mail delivered_, _Mailbox emptied_, _Battery low_ and _Mailbox disconnected_, fired when the mailbox changes state (variable: `battery`).
- **Action**: _Check the mailbox_ reads the mailbox now and returns `mail_present`, `door_open` and `battery`. It never fires a trigger itself.
- **Widget**: _Mailbox_ shows the mail presence and the battery, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-securpost/issues).
