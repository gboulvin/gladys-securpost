# SecurPost

Verbinden Sie Ihren SecurPost-Briefkasten mit Gladys

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **SecurPost** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **API-Token**: das persönliche Token Ihres SecurPost-Kontos.
- **Briefkasten-ID**: die Kennung Ihres Briefkastens in SecurPost. Eine Änderung erstellt ein neues Gerät.
- **API-Adresse**: Standardwert beibehalten, sofern nicht anders angegeben.
- **Aktualisierungsintervall**: wie oft der Briefkasten gelesen wird (mindestens 60 s).

Speichern Sie und nutzen Sie dann **Verbindung testen**. Die Integration arbeitet über die SecurPost-Cloud, der Briefkasten braucht also Internetzugang.

## Nutzung

Starten Sie nach der Konfiguration eine Suche: Das Gerät **SecurPost mailbox** erscheint mit drei Funktionen: Post vorhanden, Tür offen und Batterie. Fügen Sie es Ihren Dashboards hinzu.

## Szenen und Dashboards

- **Auslöser**: _Post eingegangen_, _Briefkasten geleert_, _Batterie schwach_ und _Briefkasten getrennt_, ausgelöst bei einer Zustandsänderung (Variable: `battery`).
- **Aktion**: _Briefkasten prüfen_ liest den Briefkasten sofort und liefert `mail_present`, `door_open` und `battery`. Sie löst selbst nie einen Auslöser aus.
- **Widget**: _Briefkasten_ zeigt Post-Anzeige und Batterie mit einer Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-securpost/issues).
