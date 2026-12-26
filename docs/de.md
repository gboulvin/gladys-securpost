# SecurPost

Verbinden Sie Ihren SecurPost-Briefkasten mit Gladys

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **SecurPost** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

> **Aktuelle Einschränkung.** SecurPost bietet noch keine Anmeldung für Gladys an und auch keinen dokumentierten Weg zu einem API-Token. Bis dahin funktioniert die Integration nur für Personen, die bereits ein Zugriffstoken der SecurPost-API haben, und dieses Token läuft ab. Eine Schaltfläche „Verbinden“ wird es ersetzen, sobald SecurPost dies ermöglicht.

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **Zugriffstoken**: ein temporäres Zugriffstoken der SecurPost-API. Ersetzen Sie es nach Ablauf.
- **Nur dieser Briefkasten (ID)**: optional. Leer lassen, um alle Briefkästen Ihres Kontos zu finden.
- **API-Adresse**: Standardwert beibehalten, sofern nicht anders angegeben.
- **Aktualisierungsintervall**: wie oft der Briefkasten gelesen wird (mindestens 60 s).

Speichern Sie und nutzen Sie dann **Verbindung testen**. Die Integration arbeitet über die SecurPost-Cloud, Gladys braucht also Internetzugang.

## Nutzung

Starten Sie nach der Konfiguration eine Suche: Jeder Briefkasten Ihres Kontos erscheint unter seinem SecurPost-Namen. Fügen Sie ihn zu Gladys hinzu, um Folgendes zu erhalten:

- **Mail present** (Post vorhanden) und **Mail waiting** (Anzahl der wartenden Einwürfe);
- **Content** (Inhalt): die letzte Erkennung, `letter` (Brief), `parcel` (Paket), `empty` (leer) oder `unknown` (unbekannt);
- **Door open** (Tür offen), laut dem letzten Ereignis des Briefkastens;
- **Battery** (Batterie) und **Battery low** (Batterie schwach).

Das Abzeichen des Geräts wechselt auf „nicht erreichbar“, wenn der Briefkasten die Verbindung zu SecurPost verliert.

Briefkasten mit Version 1.1.0 hinzugefügt? Starten Sie eine Suche und aktualisieren Sie das Gerät, um die neuen Funktionen zu erhalten.

## Szenen und Dashboards

- **Auslöser**: _Post eingegangen_ (bei jedem neuen Einwurf, mit Filter Brief / Paket), _Briefkasten geleert_, _Batterie schwach_ und _Briefkasten getrennt_. Variablen: `battery`, `mail_count` und `content`.
- **Aktion**: _Briefkasten prüfen_ liest den Briefkasten sofort und liefert `mail_present`, `door_open`, `battery`, `mail_count` und `content`. Wählen Sie den Briefkasten aus, wenn Sie mehrere haben. Sie löst selbst nie einen Auslöser aus.
- **Widget**: _Briefkasten_ zeigt die wartende Post, die Batterie, die letzte Erkennung und eine Aktualisieren-Schaltfläche. Wählen Sie den Briefkasten in den Einstellungen des Widgets.

Der Briefkasten wird im Aktualisierungsintervall gelesen: Ein Auslöser kann sich um diese Zeit verzögern, und Post, die zwischen zwei Lesungen eingeworfen und entnommen wird, bleibt unbemerkt.

## Fehlerbehebung

- **„SecurPost hat das Zugriffstoken abgelehnt“**: Das Token ist falsch oder abgelaufen, geben Sie ein neues ein.
- **„Die SecurPost-Cloud ist nicht erreichbar“**: Prüfen Sie die Internetverbindung von Gladys. Die Integration versucht es jede Minute erneut.
- **Kein Briefkasten gefunden**: Prüfen Sie, ob er in der SecurPost-App gekoppelt ist und ob die Briefkasten-ID leer ist.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-securpost/issues).
