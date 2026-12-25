# Chhoti Paheli

Free puzzles for children aged 5 and over. No ads, no accounts, and nothing leaves the device.

**[Play it now](https://hardikjindal.github.io/chhoti-paheli/)** on a phone, tablet or computer.

This is an early trial. It has five games with 60 levels each, from easy to expert:

- **Colour bottles:** pour until each bottle has one colour
- **Drive out:** tap cars in the right order so each can leave
- **Clear the way:** slide cars so the rickshaw can get out
- **Bunny maze:** lead the bunny to the carrot
- **Animal sudoku:** no animal twice in a row, column or box

Sounds can be turned off on the front page. After the first visit it also works without the internet.

## Install it on a phone

Open the link above, then:

- **Android (Chrome):** open the menu and choose **Add to Home screen** or **Install app**
- **iPhone or iPad (Safari):** tap **Share**, then **Add to Home Screen**

## Run it on your computer

You need Node 22 or later. Nothing has to be installed to play.

```
npm start        # this computer only
npm run phone    # also lets phones on the same Wi-Fi connect
```

Offline play needs `localhost` or an `https` address, so it does not work on a phone through `npm run phone`.

Use `npm run phone` only on a network you trust, and stop it with Ctrl+C when you finish.

## Work on it

```
npm install
npm test                  # levels, then the app in Chrome
npm run stamp             # run after changing any app file, or devices keep the old copy
npm run levels            # makes every level again, about a minute
npm run levels -- maze    # makes one game's levels again
```

If you change levels, also change the number in `store` in `app.js`, because old progress would mark the wrong levels.

Set `TEST_BROWSER` to `msedge`, `firefox` or `webkit` to test another browser.

All phrases are in `text.js`, sounds in `sound.js` and pictures in `art.js`. To add a game, copy the shape of a file in `games/`.

## Licence

[MIT](LICENSE)
