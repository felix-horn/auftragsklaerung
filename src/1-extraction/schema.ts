import { z } from "zod";

export const emailExtractionSchema = z.object({
  intents: z
    .array(
      z.object({
        type: z.enum([
          "order_status",
          "complaint",
          "purchase_inquiry",
          "invoice_question",
          "cancellation",
          "document_request",
          "spam",
          "other",
        ]),
        confidence: z
          .number()
          .min(0)
          .max(1)
          .describe(
            "Your confidence that this intent is present, from 0 to 1, judged for each intent on its own: the values need not add up to 1. Leave out an intent whose confidence would be below 0.5.",
          ),
      }),
    )
    .min(1)
    .describe(
      "Every request in the email, each as the code of its category with your confidence. Each request belongs to exactly one category. A request is something the sender wants from us that the reply must deal with in its own right. One team answers each email with a single reply; list several intents only when that reply must cover several independent points. A fact that only gives the reason for another request is not a request of its own. In doubt: would a reply that dealt with only one of the two leave the sender fully satisfied? Then it is one request. Greetings, signatures and quoted earlier messages hold no request. Each code at most once, even when two requests share a category. At least one intent; never an empty array.",
    ),

  // Left out of the next two descriptions on purpose: 'A-' marks an order
  // number and 'K-' a customer number, whatever the customer calls it.
  // assignIdentifiersByPrefix applies that after the model. Stated here, it
  // made the answers worse (docs/decisions/pipeline.md, Code or model).
  orderNumbers: z
    .array(z.string())
    .describe(
      "The order numbers the customer's current request is about, each number once and on its own, without the words around it. Empty array if there is none. Orders the customer describes as settled, and orders that appear only in quoted earlier messages, are background: leave them out. If it cannot be told which of several orders the customer means, include all of them rather than choosing one. A number without the prefix 'A-' or 'K-' is an order number only if the customer explicitly calls it an order or an order number (Auftrag, Bestellung, Auftragsnummer, Bestellnummer, or an abbreviation of one of these); copy it as written, without adding a prefix. Leave out any other number without such a prefix, whether the customer calls it something else or gives it no name, even if it could be an order number.",
    ),

  customerNumbers: z
    .array(z.string())
    .describe(
      "The customer numbers in the email, each number once and on its own, without the words around it. Empty array if there is none. A number without the prefix 'A-' or 'K-' is a customer number only if the customer explicitly calls it a customer number (Kundennummer, or an abbreviation of it); copy it as written, without adding a prefix. Leave out any other number without such a prefix, whether the customer calls it something else or gives it no name, even if it could be a customer number.",
    ),

  requestedAction: z
    .string()
    .nullable()
    .describe(
      "What the customer explicitly asks us to do, in a few words of your own ending with the verb in the infinitive. Record it when the email states it: as a request, as a question, or as a statement of what the customer expects; the polite forms usual in business correspondence count in full. Several actions go into one entry, separated by semicolons. What can be dealt with on its own is an action of its own: never join two with 'and', even when they share a verb. The same request about several orders, invoices or articles stays one action. A request that adds nothing to what the customer already asks for, such as to deal with it or to reply, is no action of its own; if it is all the customer asks for, it is the action. Record every action the customer asks for, also one that belongs to another request and is no request of its own. A confirmation is an action of its own only when the customer explicitly asks us to confirm something. Null when the customer only describes facts and asks for nothing, even when an action seems obvious: null records that the customer did not say what they want. Whether an action is stated changes nothing in the intents.",
    ),

  deadlineStated: z
    .string()
    .nullable()
    .describe(
      "A deadline: a point in time by which the customer demands a reply or a resolution from us. Quote only the time expression together with the word that introduces it, without the verb and without the rest of the sentence, capitalisation unchanged. A punctuation mark that ends the sentence is not part of it; the dot of a date is. Null if the email states no deadline. A date that describes something else is not a deadline, even when 'bis' introduces it: a delivery date the customer asks for, a date we promised, or something that has already happened. A deadline that has passed by now is still a deadline: what counts is what the customer demanded when writing.",
    ),

  escalationSignals: z
    .array(
      z.enum([
        "repeat_contact",
        "threat_to_cancel",
        "production_halt",
        "legal_threat",
      ]),
    )
    .describe(
      "The escalation signals the email states explicitly, each code at most once. Empty array if there is none. 'repeat_contact': the customer writes that they have contacted us before about the same matter. 'threat_to_cancel': the customer threatens to cancel an order or to end the business relationship if something does not happen; a cancellation the customer already declares is no threat but a request of the category 'cancellation'. 'production_halt': the customer writes that their own operations stand still or are blocked. 'legal_threat': the customer mentions a lawyer, legal steps or formal claims. How the email is written decides nothing: capital letters, exclamation marks, words calling the matter urgent, a sharp tone and rudeness are no escalation signal.",
    ),
});

export type EmailExtraction = z.infer<typeof emailExtractionSchema>;
