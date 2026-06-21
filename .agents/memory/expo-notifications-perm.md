---
name: expo-notifications permissions API compatibility
description: How to safely call getPermissionsAsync() across Expo SDK versions.
---

## Rule
Cast the result of `Notifications.getPermissionsAsync()` to `any` and check `.granted ?? .status === "granted"`.

**Why:** TypeScript type for `NotificationPermissionsStatus` differs between Expo SDK versions — some expose `.granted`, some expose `.status`. The runtime value always has both, but the types don't always agree.

## How to apply
```ts
const permResult = await Notifications.getPermissionsAsync() as any;
let isGranted: boolean = permResult.granted ?? permResult.status === "granted";
```
