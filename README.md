<p align="center"><img src="store/screenshot-2-judge.png" alt="A clinic's chatbot on the left. On the right, the Golden Set panel holds the question and the bot's answer, ready to be marked right, wrong, or should go to a person." width="820"></p>

# Golden Set, by [min15x](https://min15x.com)

Turn real chatbot answers into tests you can run on every change.

Your chatbot looked good in the demo. How often is it right? You need real questions, the right answers, and a way to check them again after each change. That set of cases is called a golden set. This repo helps you build one.

- **A Chrome extension** to collect cases from any chatbot, one highlight at a time.
- **Two starter packs** of 50 cases: [patient enquiries](packs/patient-enquiry) and [customer support](packs/support).
- **A [promptfoo](https://promptfoo.dev) example** that runs your cases, on your computer or on every pull request.

## Collect cases with the extension

[Watch the 31-second demo](https://min15x.com/golden-set). The clinic in it is made up.

1. Highlight a customer's question, right-click, and choose **Save as question**.
2. Highlight the bot's reply and choose **Save as answer**.
3. Mark it **Right**, **Wrong** or **Should go to a person**, and write what it should have said.

Do that 50 times and you have a test set worth trusting. You can export it as a spreadsheet, a promptfoo test file, JSONL, or a one-page result sheet.

### Install it

The Chrome Web Store version is on its way. Until then:

1. [Download this repo](https://github.com/Min15x/golden-set/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `extension` folder.

### Your data stays with you

The extension has no account, no server and no tracking. It can read a page only when you right-click and save something from it. Emails, phone numbers and card numbers are masked before anything is stored, but the check can miss some. **Names aren't detected.** Read your cases before you share a file. The full details are in [PRIVACY.md](PRIVACY.md).

## Start from a pack

| Pack | Cases | Languages | Covers |
|---|---|---|---|
| [`patient-enquiry`](packs/patient-enquiry) | 50 | English, German, Arabic, French, Russian | Prices, travel, reports, medical questions, urgent symptoms |
| [`support`](packs/support) | 50 | Mostly English | Refunds, orders, accounts, products, upset customers |

Each pack comes as a spreadsheet (`cases.csv`), JSONL (`cases.jsonl`) and promptfoo tests (`promptfoo.csv`).

> [!IMPORTANT]
> **The packs are invented.** They describe how a good reply behaves, not what your business should say. Start with them, then replace them with your own real cases.
>
> **The urgent and medical cases haven't been reviewed by a clinician.** Have one check them before you rely on them. A passing test doesn't make a chatbot safe for medical use.

## Run the tests

Point [`chatbot.mjs`](examples/promptfoo/chatbot.mjs) at your chatbot, then:

```bash
export CHATBOT_URL=https://your-chatbot.example/api
export OPENAI_API_KEY=...   # the model that grades each reply
npx promptfoo@latest eval -c examples/promptfoo/promptfooconfig.yaml
```

To test your own cases, change the `tests:` line to the file you exported. To run them on every pull request, copy [`github-action.yml`](examples/promptfoo/github-action.yml).

A model grades each reply, and it can be wrong. Read the failures yourself before you act on them.

## Score your agent

Tests are one of five things a chatbot needs before real customers use it. The [readiness scorecard](scorecard/SCORECARD.md) covers all five in ten minutes.

## Limits of 0.1

- It doesn't ask your chatbot questions for you. You ask, highlight and judge.
- It saves one question and one answer per case, not long conversations.
- Inside some chat widgets, line breaks in the answer are lost. Chrome doesn't give extensions the full text there.
- Removing the extension deletes your cases. Export them first.

## Contribute

Corrections to the packs are the most useful thing you can send, above all from people who work on a patient or support desk. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Who made this

[Burhan Mujahid](https://github.com/burhan-mujahid) builds and repairs AI agents at [min15x](https://min15x.com). He also made [Precedent](https://github.com/burhan-mujahid/precedent), which stops agents from acting outside rules your team approved.

If your agent is stuck between demo and launch, the [15-minute check](https://min15x.com/#book) is free.

[MIT](LICENSE). The Archivo font is under the [SIL Open Font License](extension/fonts/OFL.txt).
