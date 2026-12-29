import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PromptTemplateKind } from '../../../generated/prisma/client.js';

const sources = ['BUILT_IN', 'GLOBAL', 'REPOSITORY'] as const;

/** Scope that provides a text. */
export type PromptSource = (typeof sources)[number];

/** Repository whose prompts are requested. */
export class PromptScopeDto {
  @ApiPropertyOptional({ description: 'Without a repository, the global prompts are used.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  repositoryId?: string;
}

/** Changed text of a prompt. */
export class UpdatePromptTemplateDto {
  @ApiProperty({ maxLength: 20_000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20_000)
  body!: string;
}

/** Text that is shown with the values of an example issue. */
export class PreviewPromptDto extends UpdatePromptTemplateDto {
  @ApiProperty({ enum: PromptTemplateKind })
  @IsEnum(PromptTemplateKind)
  kind!: PromptTemplateKind;
}

/** Complete prompt for an example issue. */
export class PromptPreviewDto {
  @ApiProperty() prompt!: string;
}

/** Prompt of one kind of agent task in one scope. */
export class PromptTemplateDto {
  @ApiProperty({ enum: PromptTemplateKind }) kind!: PromptTemplateKind;
  @ApiProperty({ description: 'Text that the next task uses.' }) body!: string;
  @ApiProperty({ description: 'Text that applies after a reset.' }) inheritedBody!: string;
  @ApiProperty({ description: 'Scope that provides the text.', enum: sources }) source!: PromptSource;
  @ApiProperty({ description: 'Names that can be used between double braces.', isArray: true, type: String })
  placeholders!: string[];
  @ApiProperty({ description: 'Placeholders that the text must contain.', isArray: true, type: String })
  requiredPlaceholders!: string[];
  @ApiPropertyOptional({ description: 'Null for a built-in text.', format: 'date-time', nullable: true })
  updatedAt!: Date | null;
  @ApiPropertyOptional({ nullable: true, type: String }) updatedByUsername!: string | null;
}
