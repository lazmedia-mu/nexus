# Nexus Vault — Shared Password Access

Futuristic team password vault. Login requires **username + phone number + OTP**.  
OTP is validated with **Firebase Phone Auth** (or demo mode).

## Files

| File        | Purpose                          |
|-------------|----------------------------------|
| `index.html`| Structure & Firebase SDK         |
| `styles.css`| Futuristic dark / neon UI        |
| `app.js`    | Auth logic, users, passwords     |

## Demo mode (works immediately)

1. Open `index.html` in a browser (or serve the folder).
2. Use one of the test accounts:

| Username | Phone          | Demo OTP |
|----------|----------------|----------|
| alice    | +94771234567   | 123456   |
| bob      | +94779876543   | 123456   |
| charlie  | +94770001122   | 123456   |

3. After successful OTP you see only that user’s shared credentials.

## Enable real Firebase Phone Auth

1. Create a project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Phone**.
3. Add a web app and copy the config object.
4. In `app.js`:
   - Set `CONFIG.useFirebase = true`
   - Paste your `firebaseConfig` values
5. Add your domain to **Authorized domains** (and for local testing use a local server, not `file://`).
6. For production, also set up reCAPTCHA correctly (invisible is used by default).

## Adding / editing teammates

Edit the `USERS` object in `app.js`:

```js
alice: {
  phone: "+94771234567",          // must match login phone exactly
  displayName: "Alice Fernando",
  passwords: [
    { service: "Team Notion", username: "...", password: "..." },
    // more entries...
  ],
},
```

## Security notes

- This is a **frontend prototype**. All user data and passwords live in client-side JavaScript and are visible to anyone who inspects the page.
- For real shared secrets use a proper backend + encrypted vault (or a service like 1Password / Bitwarden Business).
- Never commit real production secrets into this repo.
