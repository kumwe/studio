---
'@kumwe/studio-core': patch
'@kumwe/studio-protocol': patch
'@kumwe/studio-testkit': patch
'@kumwe/studio': patch
---

Hosts can opt into the native layout design controls with `includeProductionPresentation: true`.
Regenerate and migrate layout locks before enabling the option. With `includeProductionContent: true`,
request the exact versions returned by `createCoreProductionPatterns(coreLayout)` to use Studio's
starter patterns alongside host fields without shipping pattern trees in deployment JSON.
