# Pahuncho Google Maps setup

Pahuncho uses `react-native-maps` for native map rendering. Android uses Google Maps. iOS uses Google Maps when its iOS SDK key is configured; otherwise it keeps the native Apple Maps fallback.

## Google Cloud project

1. Create or select the Pahuncho Google Cloud project and attach a billing account.
2. Enable **Maps SDK for Android**, **Maps SDK for iOS**, **Places API (New)**, and **Routes API**.
3. Create separate mobile SDK keys:
   - Android key: restrict by Android application package `com.emergent.tierride.zqohff` and the release/build SHA-1 fingerprint.
   - iOS key: restrict by iOS application bundle ID `com.emergent.tierride.zqohff`.
4. Create a separate server key for Places and Routes. Restrict it to the Places API (New) and Routes API, and to the server's egress IP addresses when stable egress is available.

Never commit real keys to GitHub or paste them into chat.

## Environment variables

Mobile build environment:
- `GOOGLE_MAPS_ANDROID_API_KEY` — Android SDK key, build-time only.
- `GOOGLE_MAPS_IOS_API_KEY` — iOS SDK key, build-time only.
- `EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY` — set to a non-secret presence flag/value so the app selects the Google provider on iOS. It is bundled in the app; restrict the actual iOS key by bundle ID.

Backend environment (Render, when the Maps proxy endpoints are deployed):
- `GOOGLE_MAPS_SERVER_API_KEY` — secret server-side key. Do not use an `EXPO_PUBLIC_*` prefix.

After adding/changing native SDK keys, create a fresh development/production build. Updating JavaScript alone does not change native manifest or iOS build settings.

## APIs and intended use

- Maps SDK: render maps and markers in the passenger and driver app.
- Places API (New): place search/autocomplete and place details, called through the backend so the server key is not exposed.
- Routes API: road distance, ETA, and encoded route polyline, called through the backend. Fare calculation must use server-verified route results, not client-supplied distance.

Google Maps platform billing and usage limits should be monitored in Google Cloud. Keep API restrictions enabled and review usage before launch.
