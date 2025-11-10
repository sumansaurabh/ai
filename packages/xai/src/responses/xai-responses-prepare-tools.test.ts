import { describe, expect, it } from 'vitest';
import { prepareResponsesTools } from './xai-responses-prepare-tools';

describe('prepareResponsesTools', () => {
  describe('web_search', () => {
    it('should prepare web_search tool with no args', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
        ],
      });

      expect(result).toMatchInlineSnapshot(`
        {
          "toolChoice": undefined,
          "toolWarnings": [],
          "tools": [
            {
              "allowed_domains": undefined,
              "enable_image_understanding": undefined,
              "excluded_domains": undefined,
              "type": "web_search",
            },
          ],
        }
      `);
    });

    it('should prepare web_search tool with allowed domains', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {
              allowedDomains: ['wikipedia.org', 'example.com'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_domains": [
              "wikipedia.org",
              "example.com",
            ],
            "enable_image_understanding": undefined,
            "excluded_domains": undefined,
            "type": "web_search",
          },
        ]
      `);
    });

    it('should prepare web_search tool with excluded domains', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {
              excludedDomains: ['spam.com'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_domains": undefined,
            "enable_image_understanding": undefined,
            "excluded_domains": [
              "spam.com",
            ],
            "type": "web_search",
          },
        ]
      `);
    });

    it('should prepare web_search tool with image understanding', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {
              enableImageUnderstanding: true,
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_domains": undefined,
            "enable_image_understanding": true,
            "excluded_domains": undefined,
            "type": "web_search",
          },
        ]
      `);
    });

    it('should reject when both allowed and excluded domains are provided', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                allowedDomains: ['example.com'],
                excludedDomains: ['spam.com'],
              },
            },
          ],
        }),
      ).rejects.toThrow(
        'Cannot use both allowedDomains and excludedDomains simultaneously',
      );
    });

    it('should reject unsupported OpenAI placeholder: external_web_access', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                external_web_access: true,
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });

    it('should reject unsupported OpenAI placeholder: search_context_size', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                search_context_size: 'high',
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });

    it('should reject unsupported OpenAI placeholder: user_location', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                user_location: 'US',
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });

    it('should accept exactly 5 allowed domains', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {
              allowedDomains: ['a.com', 'b.com', 'c.com', 'd.com', 'e.com'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_domains": [
              "a.com",
              "b.com",
              "c.com",
              "d.com",
              "e.com",
            ],
            "enable_image_understanding": undefined,
            "excluded_domains": undefined,
            "type": "web_search",
          },
        ]
      `);
    });

    it('should reject more than 5 allowed domains', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                allowedDomains: [
                  'a.com',
                  'b.com',
                  'c.com',
                  'd.com',
                  'e.com',
                  'f.com',
                ],
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });

    it('should accept exactly 5 excluded domains', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {
              excludedDomains: ['a.com', 'b.com', 'c.com', 'd.com', 'e.com'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_domains": undefined,
            "enable_image_understanding": undefined,
            "excluded_domains": [
              "a.com",
              "b.com",
              "c.com",
              "d.com",
              "e.com",
            ],
            "type": "web_search",
          },
        ]
      `);
    });

    it('should reject more than 5 excluded domains', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.web_search',
              name: 'web_search',
              args: {
                excludedDomains: [
                  'a.com',
                  'b.com',
                  'c.com',
                  'd.com',
                  'e.com',
                  'f.com',
                ],
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });
  });

  describe('x_search', () => {
    it('should prepare x_search tool with no args', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.x_search',
            name: 'x_search',
            args: {},
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_x_handles": undefined,
            "enable_image_understanding": undefined,
            "enable_video_understanding": undefined,
            "excluded_x_handles": undefined,
            "from_date": undefined,
            "to_date": undefined,
            "type": "x_search",
          },
        ]
      `);
    });

    it('should prepare x_search tool with allowed handles', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.x_search',
            name: 'x_search',
            args: {
              allowedXHandles: ['elonmusk', 'xai'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_x_handles": [
              "elonmusk",
              "xai",
            ],
            "enable_image_understanding": undefined,
            "enable_video_understanding": undefined,
            "excluded_x_handles": undefined,
            "from_date": undefined,
            "to_date": undefined,
            "type": "x_search",
          },
        ]
      `);
    });

    it('should prepare x_search tool with date range', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.x_search',
            name: 'x_search',
            args: {
              fromDate: '2025-01-01',
              toDate: '2025-12-31',
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_x_handles": undefined,
            "enable_image_understanding": undefined,
            "enable_video_understanding": undefined,
            "excluded_x_handles": undefined,
            "from_date": "2025-01-01",
            "to_date": "2025-12-31",
            "type": "x_search",
          },
        ]
      `);
    });

    it('should prepare x_search tool with video understanding', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.x_search',
            name: 'x_search',
            args: {
              enableVideoUnderstanding: true,
              enableImageUnderstanding: true,
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "allowed_x_handles": undefined,
            "enable_image_understanding": true,
            "enable_video_understanding": true,
            "excluded_x_handles": undefined,
            "from_date": undefined,
            "to_date": undefined,
            "type": "x_search",
          },
        ]
      `);
    });
  });

  describe('code_execution', () => {
    it('should prepare code_execution tool as code_interpreter', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.code_execution',
            name: 'code_execution',
            args: {},
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "type": "code_interpreter",
          },
        ]
      `);
    });

    it('should reject unsupported OpenAI placeholder: container', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.code_execution',
              name: 'code_execution',
              args: {
                container: 'custom-container',
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });
  });

  describe('view_image', () => {
    it('should prepare view_image tool', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.view_image',
            name: 'view_image',
            args: {},
          },
        ],
      });

      expect(result.tools).toEqual([{ type: 'view_image' }]);
    });
  });

  describe('view_x_video', () => {
    it('should prepare view_x_video tool', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.view_x_video',
            name: 'view_x_video',
            args: {},
          },
        ],
      });

      expect(result.tools).toEqual([{ type: 'view_x_video' }]);
    });
  });

  describe('file_search', () => {
    it('should prepare file_search tool', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.file_search',
            name: 'file_search',
            args: {},
          },
        ],
      });

      expect(result.tools).toEqual([{ type: 'file_search' }]);
    });

    it('should reject unsupported OpenAI placeholder: filters', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.file_search',
              name: 'file_search',
              args: {
                filters: { file_type: 'pdf' },
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });

    it('should reject unsupported OpenAI placeholder: ranking_options', async () => {
      await expect(
        prepareResponsesTools({
          tools: [
            {
              type: 'provider-defined',
              id: 'xai.file_search',
              name: 'file_search',
              args: {
                ranking_options: { ranker: 'auto' },
              },
            },
          ],
        }),
      ).rejects.toThrow();
    });
  });

  describe('function tools', () => {
    it('should prepare function tools', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'function',
            name: 'weather',
            description: 'get weather information',
            inputSchema: {
              type: 'object',
              properties: {
                location: { type: 'string' },
              },
              required: ['location'],
            },
          },
        ],
      });

      expect(result.tools).toMatchInlineSnapshot(`
        [
          {
            "function": {
              "description": "get weather information",
              "name": "weather",
              "parameters": {
                "properties": {
                  "location": {
                    "type": "string",
                  },
                },
                "required": [
                  "location",
                ],
                "type": "object",
              },
            },
            "type": "function",
          },
        ]
      `);
    });
  });

  describe('tool choice', () => {
    it('should handle tool choice auto', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
        ],
        toolChoice: { type: 'auto' },
      });

      expect(result.toolChoice).toBe('auto');
    });

    it('should handle tool choice required', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
        ],
        toolChoice: { type: 'required' },
      });

      expect(result.toolChoice).toBe('required');
    });

    it('should handle tool choice none', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
        ],
        toolChoice: { type: 'none' },
      });

      expect(result.toolChoice).toBe('none');
    });

    it('should handle specific tool choice', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'function',
            name: 'weather',
            description: 'get weather',
            inputSchema: { type: 'object', properties: {} },
          },
        ],
        toolChoice: { type: 'tool', toolName: 'weather' },
      });

      expect(result.toolChoice).toEqual({
        type: 'function',
        name: 'weather',
      });
    });

    it('should handle provider-defined tool choice mapping', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
        ],
        toolChoice: { type: 'tool', toolName: 'web_search' },
      });

      expect(result.toolChoice).toEqual({ type: 'web_search' });
    });
  });

  describe('multiple tools', () => {
    it('should handle multiple tools including provider-defined and functions', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'function',
            name: 'calculator',
            description: 'calculate numbers',
            inputSchema: { type: 'object', properties: {} },
          },
          {
            type: 'provider-defined',
            id: 'xai.web_search',
            name: 'web_search',
            args: {},
          },
          {
            type: 'provider-defined',
            id: 'xai.x_search',
            name: 'x_search',
            args: {},
          },
        ],
      });

      expect(result.tools).toHaveLength(3);
      expect(result.tools?.[0].type).toBe('function');
      expect(result.tools?.[1].type).toBe('web_search');
      expect(result.tools?.[2].type).toBe('x_search');
    });
  });

  describe('empty tools', () => {
    it('should return undefined for empty tools array', async () => {
      const result = await prepareResponsesTools({
        tools: [],
      });

      expect(result.tools).toBeUndefined();
      expect(result.toolChoice).toBeUndefined();
    });

    it('should return undefined for undefined tools', async () => {
      const result = await prepareResponsesTools({
        tools: undefined,
      });

      expect(result.tools).toBeUndefined();
    });
  });

  describe('unsupported tools', () => {
    it('should warn about unsupported provider-defined tools', async () => {
      const result = await prepareResponsesTools({
        tools: [
          {
            type: 'provider-defined',
            id: 'unsupported.tool',
            name: 'unsupported',
            args: {},
          },
        ],
      });

      expect(result.toolWarnings).toHaveLength(1);
      expect(result.toolWarnings[0].type).toBe('unsupported-tool');
    });
  });
});
