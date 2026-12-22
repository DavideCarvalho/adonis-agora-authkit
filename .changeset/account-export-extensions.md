---
"@adonis-agora/authkit-core": minor
"@adonis-agora/authkit-server": minor
"@adonis-agora/authkit-client": minor
---

The account data export includes what other packages keep. An account extension can declare `exportData(ctx)`, in the IdP's app or in one behind `accountConsole.remote`, and its data goes in the export's new `extensions`. What could not be read is listed in `incomplete` instead of being left out silently.
