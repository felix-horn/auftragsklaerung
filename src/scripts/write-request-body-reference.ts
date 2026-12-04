// Loads ANTHROPIC_API_KEY from .env: the request below is a real one.
import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { extractEmail } from "../1-extraction/extract.js";

// "What it is for"
// `npm run write:request-body-reference`: one real API call.
// It writes the request body exactly as sent to REFERENCE_PATH.
// Run it after changing the system prompt, schema.ts or a generateText parameter,
// then `git diff docs/request-body-reference.json`.
//
// "Why a real email"
// Any fixed text would do: the body is written before the request is sent.
// It stays the same from run to run,
// so the diff shows only what the change moved.
// A realistic email keeps the reference readable as a real request,
// and the model's answer then passes the schema.
const REFERENCE_PATH = "docs/request-body-reference.json";
const EMAIL_TEXT = `Guten Tag, zu Bestellung 61150 hätte ich eine Rückfrage zum Liefertermin. Kundennummer K-40928. MfG, R. Hoffmann`;

await extractEmail(EMAIL_TEXT, {
  fetch: async (url, options) => {
    const parsedBody = JSON.parse(options?.body as string);
    await writeFile(REFERENCE_PATH, JSON.stringify(parsedBody, null, 2));
    return fetch(url, options);
  },
});
