# PRISKOČI mobile

Separate Expo/React Native application for Android and iOS. It uses the same Supabase project as the web app; it does not embed the website.

This is an initial development version, not a production or store release. It includes customer/provider navigation, account sign-in and sign-up, request creation with images, offers, reviews, provider logo editing and role-specific conversations. It still needs end-to-end testing on actual devices, account deletion, mobile deep links, background push notifications and store policy review.

## Development

Use Node 24 and npm. Install this app's dependencies in this directory with `npm ci` when authorized. The website's dependencies are separate.

The app defaults to the same public Supabase client settings used by the web application. Override them with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the development process environment when testing against another project. These values are public client configuration, not a service-role key; never put a service-role key in a mobile application. Do not add secrets to the repository.

Run `npm start`, then launch a compatible Android emulator or scan the Expo QR code with a physical device. An Expo account may be required in both Expo Go and the CLI for iOS previews. The Android SDK and emulator must be installed. iOS simulator builds require macOS and Xcode; an iPhone or a remote macOS build service can be used for later device testing.

Email confirmation and password recovery currently return to the website; mobile deep links require explicit configuration. The in-app foreground notification banner is not a background push system: background push requires development builds, platform credentials and a server-side delivery service. Do not release until these flows, authorization boundaries, and store policy requirements have been verified on both platforms.

The push migration and dispatcher are development-only and have not been deployed. They require Firebase and APNs credentials, a trusted scheduler with a separate dispatch secret, registration and removal on login/logout, ticket receipt handling, retry/deduplication review, and end-to-end device tests before activation. Push payloads must not include message content.

Account deletion must be designed before it is exposed; see [ACCOUNT_DELETION.md](ACCOUNT_DELETION.md). Do not simply call the admin delete-user API from the app.
