---
name: Expo Router path types
description: TypeScript-typed router.replace() paths and workarounds for group paths.
---

## Rule
`router.replace("/(tabs)/")` causes TS2345 because the trailing slash form is not in the generated route types.

**Why:** Expo Router generates strict route types from the file system. The group path `(tabs)` without trailing slash is the correct form.

## How to apply
- Use `router.replace("/(tabs)" as any)` when redirecting to the tabs group
- Or use `router.replace("/(tabs)/index")` if the index file is explicit
- Same applies to `router.replace("/(auth)/login")` — check if it's in generated types first
