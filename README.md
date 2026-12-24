# DarkPass

A fast, private password generator. Dark by default.

- Passwords, passphrases (EFF large wordlist) and PINs.
- Everything is generated in the browser with `crypto.getRandomValues` and unbiased rejection sampling. Nothing is sent or stored.
- Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Run locally

```
npx serve .
```

## Privacy

Zero ads, zero cookies, zero analytics, and zero third-party scripts. Browser `localStorage` keeps only your display settings (mode, length, character options, and theme).

## Deploy

AWS Amplify builds from `main` on every push.

## Credits

Passphrase words: [EFF Large Wordlist](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases), CC BY 3.0 US.
