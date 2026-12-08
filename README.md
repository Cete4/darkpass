# DarkPass

A fast, private password generator. Dark by default.

- Passwords, passphrases (EFF large wordlist) and PINs.
- Everything is generated in the browser with `crypto.getRandomValues` and unbiased rejection sampling. Nothing is sent or stored.
- Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Run locally

```
npx serve .
```

## Settings

`config.js` holds the public GA4 measurement id and the AdSense publisher and ad unit ids. With them empty the site has no analytics and no ads.

## Deploy

AWS Amplify builds from `main` on every push.

## Credits

Passphrase words: [EFF Large Wordlist](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases), CC BY 3.0 US.
