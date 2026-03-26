import fs from "fs";
import path from "path";
import z from "zod";

const outputFile = path.resolve(process.cwd(), "src/docs/swagger-output.json");
const appFile = path.resolve(process.cwd(), "src/app.ts");

type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

type ValidatorTarget = "body" | "query" | "params";

type RouteOperation = {
  method: HttpMethod;
  path: string;
  routeFile: string;
  hasAuth: boolean;
  validators: Partial<Record<ValidatorTarget, string>>;
};

type JsonSchema = Record<string, unknown>;

const schemaModuleCache = new Map<string, Record<string, unknown>>();

const responseSchema: JsonSchema = {
  type: "object",
  properties: {
    status: { type: "string", example: "success" },
    message: { type: "string", example: "Request successful" },
    data: {
      type: "object",
      additionalProperties: true,
      example: {},
    },
  },
  required: ["status", "message"],
};

const errorResponseSchema: JsonSchema = {
  type: "object",
  properties: {
    status: { type: "string", example: "error" },
    message: { type: "string", example: "Validation failed" },
    errors: {
      type: "array",
      items: { type: "string" },
      example: ["Invalid request payload"],
    },
  },
  required: ["status", "message"],
};

const normalizePath = (pathValue: string): string => {
  let normalized = pathValue.replace(/\\/g, "/");
  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }
  normalized = normalized.replace(/\/+/g, "/");
  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
};

const toOpenApiPath = (pathValue: string): string => {
  return pathValue.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
};

const parseStringLiteral = (value: string): string | null => {
  const trimmed = value.trim();
  const match = trimmed.match(/^["'`]([^"'`]+)["'`]$/);
  return match ? match[1] : null;
};

const splitTopLevelArguments = (source: string): string[] => {
  const args: string[] = [];
  let current = "";
  let depthParen = 0;
  let depthBrace = 0;
  let depthBracket = 0;
  let quote: '"' | "'" | "`" | null = null;
  let escaping = false;

  for (const char of source) {
    if (quote) {
      current += char;
      if (escaping) {
        escaping = false;
      } else if (char === "\\") {
        escaping = true;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      current += char;
      continue;
    }

    if (char === "(") depthParen += 1;
    if (char === ")") depthParen -= 1;
    if (char === "{") depthBrace += 1;
    if (char === "}") depthBrace -= 1;
    if (char === "[") depthBracket += 1;
    if (char === "]") depthBracket -= 1;

    if (
      char === "," &&
      depthParen === 0 &&
      depthBrace === 0 &&
      depthBracket === 0
    ) {
      args.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) {
    args.push(current.trim());
  }

  return args;
};

const extractRouterCalls = (fileContent: string, routeFile: string) => {
  const operations: Array<RouteOperation> = [];
  const regex = /router\.(get|post|put|patch|delete)\s*\(/g;

  for (const match of fileContent.matchAll(regex)) {
    const method = match[1].toLowerCase() as HttpMethod;
    const callStart = match.index ?? 0;
    const argsStart = callStart + match[0].length;

    let cursor = argsStart;
    let depth = 1;
    let quote: '"' | "'" | "`" | null = null;
    let escaping = false;

    while (cursor < fileContent.length && depth > 0) {
      const char = fileContent[cursor];
      if (quote) {
        if (escaping) {
          escaping = false;
        } else if (char === "\\") {
          escaping = true;
        } else if (char === quote) {
          quote = null;
        }
        cursor += 1;
        continue;
      }

      if (char === '"' || char === "'" || char === "`") {
        quote = char;
        cursor += 1;
        continue;
      }

      if (char === "(") depth += 1;
      if (char === ")") depth -= 1;
      cursor += 1;
    }

    const argsContent = fileContent.slice(argsStart, cursor - 1);
    const args = splitTopLevelArguments(argsContent);
    if (args.length === 0) {
      continue;
    }

    const routePathLiteral = parseStringLiteral(args[0]);
    if (!routePathLiteral) {
      continue;
    }

    const validators: Partial<Record<ValidatorTarget, string>> = {};
    let hasAuth = false;

    for (const part of args.slice(1)) {
      if (part.includes("verifyToken")) {
        hasAuth = true;
      }

      const validatorMatch = part.match(
        /^validate\(\s*([A-Za-z_$][\w$]*)\s*(?:,\s*["'`](query|params|body)["'`])?/,
      );

      if (!validatorMatch) {
        continue;
      }

      const schemaName = validatorMatch[1];
      const target = (validatorMatch[2] ?? "body") as ValidatorTarget;
      validators[target] = schemaName;
    }

    operations.push({
      method,
      path: routePathLiteral,
      routeFile,
      hasAuth,
      validators,
    });
  }

  return operations;
};

const extractAppRoutes = (fileContent: string) => {
  const routes: Array<RouteOperation> = [];
  const regex = /app\.(get|post|put|patch|delete)\(\s*["'`]([^"'`]+)["'`]/g;

  for (const match of fileContent.matchAll(regex)) {
    routes.push({
      method: match[1].toLowerCase() as HttpMethod,
      path: toOpenApiPath(normalizePath(match[2])),
      routeFile: appFile,
      hasAuth: false,
      validators: {},
    });
  }

  return routes;
};

const loadSchemaModule = (routeFile: string): Record<string, unknown> => {
  const schemaFile = routeFile.replace(/\.route\.ts$/, ".schema.ts");
  if (!fs.existsSync(schemaFile)) {
    return {};
  }

  if (!schemaModuleCache.has(schemaFile)) {
    const loaded = require(schemaFile) as Record<string, unknown>;
    schemaModuleCache.set(schemaFile, loaded);
  }

  return schemaModuleCache.get(schemaFile) ?? {};
};

const isZodSchema = (value: unknown): value is z.ZodTypeAny => {
  return (
    typeof value === "object" &&
    value !== null &&
    "safeParse" in value &&
    typeof (value as { safeParse?: unknown }).safeParse === "function"
  );
};

const sanitizeJsonSchema = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sanitizeJsonSchema);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  const obj = value as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};

  for (const [key, child] of Object.entries(obj)) {
    if (key === "$schema") {
      continue;
    }
    sanitized[key] = sanitizeJsonSchema(child);
  }

  return sanitized;
};

const schemaFromZod = (value: unknown): JsonSchema | null => {
  if (!isZodSchema(value)) {
    return null;
  }

  try {
    return sanitizeJsonSchema(z.toJSONSchema(value)) as JsonSchema;
  } catch {
    return null;
  }
};

const buildExampleFromSchema = (schema: JsonSchema): unknown => {
  if (schema.example !== undefined) {
    return schema.example;
  }

  if (schema.default !== undefined) {
    return schema.default;
  }

  const enumValues = schema.enum;
  if (Array.isArray(enumValues) && enumValues.length > 0) {
    return enumValues[0];
  }

  const schemaType = schema.type;
  const normalizedType = Array.isArray(schemaType)
    ? (schemaType.find((value) => value !== "null") as string | undefined)
    : (schemaType as string | undefined);

  if (normalizedType === "object") {
    const properties = (schema.properties as Record<string, JsonSchema>) ?? {};
    const requiredFields = new Set((schema.required as string[]) ?? []);
    const objectExample: Record<string, unknown> = {};

    for (const [key, propertySchema] of Object.entries(properties)) {
      if (requiredFields.has(key) || propertySchema.default !== undefined) {
        objectExample[key] = buildExampleFromSchema(propertySchema);
      }
    }

    return objectExample;
  }

  if (normalizedType === "array") {
    const itemSchema = (schema.items as JsonSchema | undefined) ?? { type: "string" };
    return [buildExampleFromSchema(itemSchema)];
  }

  if (normalizedType === "boolean") {
    return true;
  }

  if (normalizedType === "integer") {
    return 1;
  }

  if (normalizedType === "number") {
    return 1.5;
  }

  const format = schema.format;
  if (format === "uuid") {
    return "550e8400-e29b-41d4-a716-446655440000";
  }
  if (format === "date-time") {
    return "2026-03-26T10:00:00.000Z";
  }
  if (format === "date") {
    return "2026-03-26";
  }

  return "string";
};

const createParametersFromSchema = (
  schema: JsonSchema,
  parameterIn: "path" | "query",
) => {
  const properties = (schema.properties as Record<string, JsonSchema>) ?? {};
  const requiredFields = new Set((schema.required as string[]) ?? []);

  return Object.entries(properties).map(([name, propertySchema]) => ({
    name,
    in: parameterIn,
    required: parameterIn === "path" ? true : requiredFields.has(name),
    schema: propertySchema,
    example: buildExampleFromSchema(propertySchema),
  }));
};

const buildOperationId = (method: HttpMethod, pathValue: string) => {
  const normalized = pathValue
    .replace(/[{}]/g, "")
    .split("/")
    .filter(Boolean)
    .join("_")
    .replace(/[^A-Za-z0-9_]/g, "_");

  return `${method}_${normalized || "root"}`;
};

const appSource = fs.readFileSync(appFile, "utf-8");

const importRegex =
  /import\s+([A-Za-z_$][\w$]*)\s+from\s+["'`](\.[^"'`]+\.route)["'`];?/g;
const routerImportMap = new Map<string, string>();

for (const match of appSource.matchAll(importRegex)) {
  const importName = match[1];
  const importPath = path.resolve(path.dirname(appFile), `${match[2]}.ts`);
  routerImportMap.set(importName, importPath);
}

const appUseRegex =
  /app\.use\(\s*["'`]([^"'`]+)["'`]\s*,\s*([A-Za-z_$][\w$]*)\s*\)/g;
const prefixedRoutes: Array<RouteOperation> = [];

for (const match of appSource.matchAll(appUseRegex)) {
  const basePath = normalizePath(match[1]);
  const routerVarName = match[2];
  const routeFile = routerImportMap.get(routerVarName);
  if (!routeFile || !fs.existsSync(routeFile)) {
    continue;
  }

  const routeSource = fs.readFileSync(routeFile, "utf-8");
  const localRoutes = extractRouterCalls(routeSource, routeFile);

  for (const route of localRoutes) {
    const combinedPath =
      route.path === "/"
        ? basePath
        : normalizePath(`${basePath}/${route.path.replace(/^\/+/, "")}`);

    prefixedRoutes.push({
      ...route,
      path: toOpenApiPath(combinedPath),
    });
  }
}

const standaloneAppRoutes = extractAppRoutes(appSource);

const paths: Record<string, Record<string, unknown>> = {};

for (const route of [...prefixedRoutes, ...standaloneAppRoutes]) {
  if (!paths[route.path]) {
    paths[route.path] = {};
  }

  const schemaModule = loadSchemaModule(route.routeFile);
  const bodySchema = schemaFromZod(
    route.validators.body ? schemaModule[route.validators.body] : undefined,
  );
  const querySchema = schemaFromZod(
    route.validators.query ? schemaModule[route.validators.query] : undefined,
  );
  const paramsSchema = schemaFromZod(
    route.validators.params ? schemaModule[route.validators.params] : undefined,
  );

  const parameters: Array<Record<string, unknown>> = [];
  if (paramsSchema) {
    parameters.push(...createParametersFromSchema(paramsSchema, "path"));
  }
  if (querySchema) {
    parameters.push(...createParametersFromSchema(querySchema, "query"));
  }

  const operation: Record<string, unknown> = {
    operationId: buildOperationId(route.method, route.path),
    tags: [route.path.split("/")[2] ?? "general"],
    parameters,
    responses: {
      200: {
        description: "OK",
        content: {
          "application/json": {
            schema: responseSchema,
            example: {
              status: "success",
              message: "Request successful",
              data: {},
            },
          },
        },
      },
      400: {
        description: "Bad Request",
        content: {
          "application/json": {
            schema: errorResponseSchema,
            example: {
              status: "error",
              message: "Validation failed",
              errors: ["Invalid request payload"],
            },
          },
        },
      },
      500: {
        description: "Internal Server Error",
        content: {
          "application/json": {
            schema: errorResponseSchema,
            example: {
              status: "error",
              message: "Internal server error",
              errors: ["Unexpected error occurred"],
            },
          },
        },
      },
    },
  };

  if (route.hasAuth) {
    operation.security = [{ bearerAuth: [] }];
    operation.responses = {
      ...(operation.responses as Record<string, unknown>),
      401: {
        description: "Unauthorized",
        content: {
          "application/json": {
            schema: errorResponseSchema,
            example: {
              status: "error",
              message: "Unauthorized",
              errors: ["Invalid or expired token"],
            },
          },
        },
      },
    };
  }

  if (bodySchema) {
    const requiredFields = (bodySchema.required as string[] | undefined) ?? [];
    operation.requestBody = {
      required: requiredFields.length > 0,
      content: {
        "application/json": {
          schema: bodySchema,
          example: buildExampleFromSchema(bodySchema),
        },
      },
    };
  }

  paths[route.path][route.method] = operation;
}

const doc: Record<string, unknown> = {
  openapi: "3.0.0",
  info: {
    title: "Benz Backend API",
    description: "API documentation for Benz Backend",
    version: "1.0.0",
  },
  servers: [
    {
      url: "http://localhost:3001",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths,
};

fs.mkdirSync(path.dirname(outputFile), { recursive: true });

fs.writeFileSync(outputFile, JSON.stringify(doc, null, 2));
console.log(`Swagger spec generated at ${outputFile}`);
