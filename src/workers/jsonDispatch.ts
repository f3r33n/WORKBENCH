
import type { OperationResult } from '../core/common/types';



import {
  compareJsonDocuments,
} from '../core/json/compare';

import {
  formatJsonText,
} from '../core/json/formatter';

import {
  generateTypeScriptFromJson,
  type JsonToTsOptions,
} from '../core/json/toTypeScript';

import {
  minifyJsonText,
} from '../core/json/minifier';

import {
  searchJsonText,
  type JsonSearchOptions,
} from '../core/json/search';

import {
  validateJsonSyntax,
} from '../core/json/validator';

import type { JsonIndentation } from '../core/json/types';

// Shared JSON Worker Action Contract and Dispatcher

export type JsonWorkerAction =
  | { type: 'format'; rawText: string; indentation: JsonIndentation }
  | { type: 'minify'; rawText: string }
  | { type: 'validate'; rawText: string }
  | { type: 'compare'; rawLeft: string; rawRight: string }
  | { type: 'search'; rawText: string; options: JsonSearchOptions }
  | { type: 'toTypeScript'; rawText: string; options?: JsonToTsOptions }
  | { type: 'jsonPath'; rawText: string; expression: string }
  | { type: 'jsonSchema'; rawText: string; rawSchema: string }
  | { type: 'yamlJson'; rawText: string; direction: import('../core/json/yamlConverter').JsonYamlDirection };

export interface JsonWorkerRequest {
  id: number;
  action: JsonWorkerAction;
}

export interface JsonWorkerResponse {
  id: number;
  result: OperationResult<unknown>;
}

export async function dispatchJsonWorkerAction(
  action: JsonWorkerAction,
): Promise<OperationResult<unknown>> {
  switch (action.type) {
    case 'format':
      return formatJsonText(action.rawText, action.indentation);

    case 'minify':
      return minifyJsonText(action.rawText);

    case 'validate':
      return { ok: true, data: validateJsonSyntax(action.rawText) };


    case 'compare':
      return compareJsonDocuments(action.rawLeft, action.rawRight);

    case 'search':
      return searchJsonText(action.rawText, action.options);

    case 'toTypeScript':
      return generateTypeScriptFromJson(action.rawText, action.options);

    case 'jsonPath': {
      const { queryJsonPath } = await import('../core/json/jsonPath');
      return queryJsonPath(action.rawText, action.expression);
    }

    case 'jsonSchema': {
      const { validateJsonSchema } = await import('../core/json/schemaValidator');
      return validateJsonSchema(action.rawText, action.rawSchema);
    }

    case 'yamlJson': {
      const { convertJsonYaml } = await import('../core/json/yamlConverter');
      return convertJsonYaml(action.rawText, action.direction);
    }
  }
}
