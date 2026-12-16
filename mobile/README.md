# PRISKOČI mobile

Separate Expo/React Native application for Android and iOS. It uses the same Supabase project as the web app; it does not embed the website.

This is an initial development version, not a production or store release. It includes customer/provider navigation, account sign-in and sign-up, request creation with images, offers, reviews, provider logo editing and role-specific conversations. It still needs end-to-end testing on actual devices, protected deletion reviews, end-to-end background notification tests and store policy review.

## Help and mobile configuration

The customer dashboard opens the request form with the selected service. Professionals start on matching jobs. The app and the website use the same four-language FAQ and provisional notices in ../src/help. Metro also reads the site's service images from ../public/services. Keep those two directories when building. The PNG navigation icons are rendered from Lucide. Their licence is in assets/LICENCE-lucide.txt.

Run npm test for date, help, notification permissions, device registration, push delivery, private unread counts and account history checks. Run npm run typecheck separately. Test both roles with two consenting test accounts before release. Check switching threads on a slow connection, denied photo access, duplicate offers, withdrawal, completed chats, keyboard resizing and non-Latin labels.

Android and iOS use me.priskoci.app. Firebase Android registration is in priskoci-3c800. For local Android builds use the ignored mobile/google-services.json, or provide the file path as GOOGLE_SERVICES_JSON in the build environment. This is client configuration only. Keep Firebase service account credentials outside the app, repository and client environment. The preview uses Expo FCM v1 with a messaging-only Google service account. Analytics was not enabled during setup.

## Development

Use Node 24 and npm. Install this app's dependencies in this directory with `npm ci` when authorized. The website's dependencies are separate.

The app defaults to the same public Supabase client settings used by the web application. Override them with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the development process environment when testing against another project. These values are public client configuration, not a service-role key; never put a service-role key in a mobile application. Do not add secrets to the repository.

Run `npm start`, then launch a compatible Android emulator or scan the Expo QR code with a physical device. An Expo account may be required in both Expo Go and the CLI for iOS previews. The Android SDK and emulator must be installed. iOS simulator builds require macOS and Xcode; an iPhone or a remote macOS build service can be used for later device testing.

Signup, email changes and password recovery use PKCE in the initiating installation. Android App Links target https://usta-navy.vercel.app/mobile-auth. The website also offers priskoci://auth/return and a copyable code for Expo Go or another device. If the hosting domain or signing key changes, update Supabase redirect settings, the shared callback, the Android intent filter and public/.well-known/assetlinks.json. Web requests still use the browser session. Android preview builds request notification permission after sign-in. Profile lets users retry, opt out or queue one test per minute on the current device. Expo Go does not support this workflow. The app registers only on opt-in and refreshes an active installation when returning to the foreground. Signing out deactivates this session. iOS stays unavailable until the Apple team, APNs credentials and entitlements are configured and extra.apnsReady is enabled for an iOS build.

Mobile conversations store a participant-specific read position per offer. The initial migration starts existing history as read. Opening a chat near the newest message advances only that participant’s position.

The deployed Supabase push workflow uses a session-scoped device table, per-device queue, a 15-second wake schedule and an Edge Function. The endpoint verifies a short-lived HMAC through Vault instead of accepting client JWTs. Deploy only mobile-push-dispatch with --no-verify-jwt. The scheduler SQL targets the PRISKOCI project endpoint explicitly. Check it before installing on another project. No worker credentials belong in the app.

Expo acceptance is not delivery. The worker checks receipts after 15 minutes and removes devices reported as unregistered. The queue is cleaned hourly. Verify opt-in, notification tap, logout, disabled permissions and delivery on an actual build before release. Do not test using a real customer's private conversation.

For account deletion, review [ACCOUNT_DELETION.md](ACCOUNT_DELETION.md).
