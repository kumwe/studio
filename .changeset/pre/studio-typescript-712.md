---
'@kumwe/studio': patch
'@kumwe/studio-core': patch
'@kumwe/studio-media': patch
'@kumwe/studio-preview': patch
'@kumwe/studio-protocol': patch
'@kumwe/studio-renderer-web': patch
'@kumwe/studio-rich-text': patch
'@kumwe/studio-testkit': patch
---

Rebuild declaration maps with TypeScript 7.1.2 and retain the JSON import attribute in the editor’s
catalog declaration. The compiler now checks both JSON depth-limit vectors against their generated
schema type. The runtime validation rules and portable document format are unchanged.
