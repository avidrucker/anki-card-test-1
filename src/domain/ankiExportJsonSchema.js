// The JSON Schema text of the Anki export model, as committed in
// docs/spec/anki-export.schema.json. Kept out of ankiExport.js so the app
// bundle does not include Zod's JSON Schema converter.
import * as z from "zod";
import { AnkiExportSchema } from "./ankiExport.js";

export function ankiExportJsonSchemaText() {
  return JSON.stringify(z.toJSONSchema(AnkiExportSchema, { target: "draft-2020-12" }), null, 2) + "\n";
}
