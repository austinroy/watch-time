import { openApiInfo } from "../packages/contracts/src/index.js";

if (openApiInfo.openapi !== "3.1.0") throw new Error("OpenAPI must use version 3.1.0.");
if (!openApiInfo.info.title || !openApiInfo.info.version) throw new Error("OpenAPI info is incomplete.");
for (const [path, operations] of Object.entries(openApiInfo.paths)) {
  if (!path.startsWith("/v1/")) throw new Error(`Public API path is not versioned: ${path}`);
  for (const [method, operation] of Object.entries(operations)) {
    if (!operation.responses || Object.keys(operation.responses).length === 0) throw new Error(`${method.toUpperCase()} ${path} has no responses.`);
  }
}
console.log(`Validated ${Object.keys(openApiInfo.paths).length} OpenAPI paths.`);
