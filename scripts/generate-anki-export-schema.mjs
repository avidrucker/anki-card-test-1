// Writes docs/spec/anki-export.schema.json from the Zod schema in
// src/domain/ankiExport.js. src/__tests__/ankiExport.test.js fails if the
// committed file differs from what this writes.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ankiExportJsonSchemaText } from "../src/domain/ankiExportJsonSchema.js";

const out = fileURLToPath(new URL("../docs/spec/anki-export.schema.json", import.meta.url));
writeFileSync(out, ankiExportJsonSchemaText());
console.log(`wrote ${out}`);
