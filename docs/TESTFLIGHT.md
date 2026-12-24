# TestFlight

`build.yml` tests the game and takes iPhone screenshots on every push. `testflight.yml` signs and uploads, and runs only by hand. Same route as the fitness app.

| Item | Value | Can it change? |
|---|---|---|
| Bundle ID | `com.alexandrub.casinohowto` | Not after the first upload |
| Name | House Edge Academy | Yes. Change `App/project.yml`, both workflows and App Store Connect together |
| SKU | `casinohowto` | No. Never shown to users |

## One-time setup (owner)
1. **Secret:** this repository on GitHub, Settings, Secrets and variables, Actions, New repository secret. Name `ASC_PRIVATE_KEY`, value the whole text of `AuthKey_9D4BSN9HV4.p8`. Never commit it or paste it in chat.
2. **Bundle ID:** developer.apple.com, Certificates, Identifiers & Profiles, Identifiers, +, App IDs, App. Description `House Edge Academy`, explicit ID `com.alexandrub.casinohowto`, no capabilities.
3. **App record:** App Store Connect, Apps, +, New App. iOS, name `House Edge Academy`, English, the bundle ID above, SKU `casinohowto`, full access.
4. **Tester:** the app's TestFlight tab, Internal Testing, +, create a group and add yourself. No Apple review.

## Each new build
1. Wait for Build to pass and look at its screenshots.
2. Actions, TestFlight, Run workflow.
3. "Upload succeeded" only means Apple received it. Check TestFlight, Build Uploads in App Store Connect for "Complete".

From April 2027 uploads must use Xcode 27 (from the fitness app's notes). Move both workflows to a newer Mac image before then.
