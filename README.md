# Notenhub Reworked – Mobile

Android-App-Hülle für die bestehende NhR-Webseite:

**https://notenhubreworked.lovable.app**

## Konzept

Die App lädt die veröffentlichte NhR-Webseite direkt. Änderungen, die auf der Website veröffentlicht werden, sind dadurch beim nächsten Laden auch in der App verfügbar. Die Website bleibt die zentrale Anwendung; Funktionen werden nicht separat in der App nachgebaut.

## Android-APK

Bei jedem Push auf `main` und über den manuellen Workflow-Start wird automatisch eine Android-Debug-APK gebaut.

1. Öffne den Tab **Actions**.
2. Wähle **NhR Mobile Android APK**.
3. Öffne einen erfolgreichen Lauf.
4. Lade unter **Artifacts** die Datei `NhR-Mobile-debug-APK` herunter.

Die Debug-APK ist für Tests und direkte Installation gedacht, nicht für eine Veröffentlichung im Play Store.

## Voraussetzungen und Grenzen

- Für die Live-Website ist eine Internetverbindung erforderlich.
- Website-Updates benötigen normalerweise kein neues APK.
- Änderungen an der nativen App-Hülle oder Capacitor-Konfiguration benötigen einen neuen Build.
- Das iOS-Projekt und die Apple-Signierung werden in einem späteren Schritt ergänzt.
- Keine Passwörter, API-Schlüssel, privaten Tokens oder Signaturdateien in dieses öffentliche Repository committen.

## Technische Basis

- Capacitor
- Android Gradle Build
- GitHub Actions

## Dynamische Website-Version

Beim App-Start fragt Android die veröffentlichte Website im Hintergrund per HTTPS ab und liest die Meta-Tags `nhr-version` und `nhr-release` direkt aus dem ausgelieferten HTML-Head. Die Werte werden lokal gespeichert und im Splashscreen sowie im dauerhaften App-Versionsbadge angezeigt. Bei fehlender Verbindung bleiben die zuletzt gespeicherten Werte erhalten; ein Timeout blockiert den Start nicht. Die Abfrage legt weder einen zusätzlichen JSON-Endpunkt noch einen Website-seitigen Update-Mechanismus an.
