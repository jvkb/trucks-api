import { getSchemaPath } from "@nestjs/swagger";
import type { SchemaObject } from "@nestjs/swagger/dist/interfaces/open-api-spec.interface";
import { PaginationSwagger } from "./pagination.swagger";

export const errorSchema = (): SchemaObject => ({
  properties: {
    success: { type: "boolean", example: false },
    error: { type: "string", example: "Error message" },
  },
});

export const successSchema = (ref: string): SchemaObject => ({
  properties: {
    success: { type: "boolean", example: true },
    data: { $ref: ref },
  },
});

export const successPaginatedSchema = (ref: string): SchemaObject => ({
  properties: {
    success: { type: "boolean", example: true },
    data: { type: "array", items: { $ref: ref } },
    pagination: { $ref: getSchemaPath(PaginationSwagger) },
  },
});
