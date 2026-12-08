import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { CATEGORIES, type Garment, type GarmentTags, type OutfitSuggestion } from '../types';
import {
  closetToText,
  sanitizeSuggestions,
  STYLIST_SYSTEM_PROMPT,
  type AIProvider,
  type PhotoInput,
} from './provider';

const TagsSchema = z.object({
  category: z.enum(CATEGORIES),
  description: z.string(),
  brand: z.string().nullable(),
  cut: z.string().nullable(),
  size: z.string().nullable(),
  material: z.string().nullable(),
  colors: z.array(z.string()),
  volume: z.number().int().min(1).max(5),
  length: z.number().int().min(1).max(5),
  fitNote: z.string().nullable(),
});


const OutfitsSchema = z.object({
  outfits: z.array(
    z.object({
      garmentIds: z.array(z.number().int()),
      why: z.string(),
    }),
  ),
});

export class ClaudeProvider implements AIProvider {
  readonly name = 'Claude';
  private client: Anthropic;

  constructor(
    apiKey: string,
    private model: string,
    baseURL?: string,
  ) {
    // OJO: v1 corre solo en tu iPhone. Con la llave dentro de la app esto es
    // aceptable para pruebas personales, nunca para publicarla. Para eso,
    // apunta baseURL a un proxy tuyo que guarde la llave.
    this.client = new Anthropic({ apiKey, baseURL, dangerouslyAllowBrowser: true });
  }

  async tagGarment(photos: PhotoInput[]): Promise<GarmentTags> {
    const res = await this.client.messages.parse({
      model: this.model,
      max_tokens: 2000,
      output_config: { effort: 'low', format: zodOutputFormat(TagsSchema) },
      messages: [
        {
          role: 'user',
          content: [
            ...photos.flatMap((p) => [
              { type: 'text' as const, text: `Foto: ${p.kind}` },
              { type: 'image' as const, source: { type: 'base64' as const, media_type: p.mediaType, data: p.base64 } },
            ]),
            {
              type: 'text',
              text:
                'Son fotos de una sola prenda. Etiquétala. Si hay foto de etiqueta, de ahí saca marca, talla y material. ' +
                'Si no ves la marca (logo, etiqueta, diseño reconocible), null. ' +
                'volume: 1 muy ajustada a 5 muy holgada. length: 1 muy corta a 5 muy larga. fitNote: null (lo llena el usuario).',
            },
          ],
        },
      ],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) {
      throw new Error('La IA no pudo etiquetar la foto. Llénalo a mano.');
    }
    return { ...res.parsed_output, productUrl: null };
  }

  async suggestOutfits(protagonist: Garment, closet: Garment[], count: number): Promise<OutfitSuggestion[]> {
    const res = await this.client.messages.parse({
      model: this.model,
      max_tokens: 4000,
      system: STYLIST_SYSTEM_PROMPT,
      output_config: { effort: 'medium', format: zodOutputFormat(OutfitsSchema) },
      messages: [
        {
          role: 'user',
          content:
            `Mi closet:\n${closetToText(closet)}\n\n` +
            `Protagonista: #${protagonist.id}.\n` +
            `Arma ${count} outfits distintos. Cada uno lleva a la protagonista y una prenda por parte que haga falta ` +
            '(arriba, abajo, calzado; capa y accesorio opcionales). Usa solo ids de la lista. ' +
            'En "why" explica en una línea por qué funciona.',
        },
      ],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) {
      throw new Error('La IA no pudo armar outfits esta vez.');
    }
    return sanitizeSuggestions(res.parsed_output.outfits, protagonist, closet).slice(0, count);
  }
}
