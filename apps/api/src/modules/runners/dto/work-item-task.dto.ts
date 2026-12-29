import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import {
  CodingAgent,
  type Prisma,
  WorkItemKind,
  WorkItemTaskErrorCode,
  WorkItemTaskKind,
} from '../../../generated/prisma/client.js';
import type { AgentTaskPayload } from '../../work-item-workflow/agent-task.service.js';
import type { LabelTaskPayload } from '../../work-item-workflow/label-mirror.service.js';
import type { MergeTaskPayload } from '../../work-item-workflow/work-item-merge.service.js';
import type { RunnerLease } from '../runner-lease.js';

const outcomes = ['SUCCEEDED', 'FAILED'] as const;

/** Relations required to describe a leased task. */
export const workItemTaskInclude = {
  workItem: {
    select: {
      appliedLabel: true,
      issue: { select: { number: true } },
      kind: true,
      pullRequest: { select: { number: true } },
      repositoryId: true,
    },
  },
} satisfies Prisma.WorkItemTaskInclude;

type WorkItemTaskModel = Prisma.WorkItemTaskGetPayload<{ include: typeof workItemTaskInclude }>;

/** Selection of the tasks that a runner can perform. */
export class WorkItemTaskClaimDto {
  @ApiProperty({ description: 'Each kind needs its permission.', enum: WorkItemTaskKind, isArray: true })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(Object.values(WorkItemTaskKind), { each: true })
  kinds!: WorkItemTaskKind[];
}

/** Leased task. It contains only data, never commands, URLs, or credentials. */
export class WorkItemTaskDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) leaseId!: string;
  @ApiProperty({ format: 'date-time' }) leaseExpiresAt!: Date;
  @ApiProperty({ enum: WorkItemTaskKind }) kind!: WorkItemTaskKind;
  @ApiProperty({ format: 'uuid' }) repositoryId!: string;
  @ApiProperty({ enum: WorkItemKind }) itemKind!: WorkItemKind;
  @ApiProperty({ description: 'Number of the issue or pull request.', example: 12 }) number!: number;
  @ApiPropertyOptional({ description: 'Only for LABEL.', example: 'ezrepo-approved', nullable: true, type: String })
  addLabel?: string | null;
  @ApiPropertyOptional({ description: 'Only for LABEL.', nullable: true, type: String })
  removeLabel?: string | null;
  @ApiPropertyOptional({
    description:
      'For MERGE, any other commit must not be merged. For PLAN, the branch must have this commit, or must not exist for null.',
    nullable: true,
    type: String,
  })
  expectedHeadSha?: string | null;
  @ApiPropertyOptional({ description: 'Only for MERGE. The approved target branch.', example: 'main' })
  expectedTargetBranch?: string;
  @ApiPropertyOptional({
    description: 'Only for PLAN. Item to which the worktree and the chat belong.',
    format: 'uuid',
  })
  workItemId?: string;
  @ApiPropertyOptional({ description: 'Only for PLAN.', enum: CodingAgent }) codingAgent?: CodingAgent;
  @ApiPropertyOptional({ description: 'Only for PLAN. Name in the configuration of the runner.' })
  codingProjectKey?: string;
  @ApiPropertyOptional({ description: 'Only for PLAN. Null starts a new chat.', nullable: true, type: String })
  sessionId?: string | null;
  @ApiPropertyOptional({ description: 'Only for PLAN. Contains text of third parties in markers.' }) prompt?: string;
  @ApiPropertyOptional({ description: 'Only for PLAN.', example: 'ezrepo/issue-12-8c0f7f2e' }) branchName?: string;
  @ApiPropertyOptional({ description: 'Only for PLAN.', minimum: 1 }) revision?: number;
  @ApiPropertyOptional({ description: 'Only for PLAN. Current plan for a new chat.', nullable: true, type: String })
  planBody?: string | null;
  @ApiPropertyOptional({ description: 'Only for PLAN.' }) timeLimitSeconds?: number;

  /**
   * Map a leased task to the data that the runner needs.
   *
   * @param model - Persisted task with its item.
   * @param lease - Lease created for the runner.
   * @returns The task without internal state.
   */
  static fromModel(model: WorkItemTaskModel, lease: RunnerLease): WorkItemTaskDto {
    const { appliedLabel, issue, kind, pullRequest, repositoryId } = model.workItem;
    const task: WorkItemTaskDto = {
      id: model.id,
      itemKind: kind,
      kind: model.kind,
      leaseExpiresAt: lease.expiresAt,
      leaseId: lease.id,
      number: Number((issue ?? pullRequest)?.number),
      repositoryId,
    };
    if (model.kind === WorkItemTaskKind.LABEL) {
      const { addLabel } = model.payload as unknown as LabelTaskPayload;
      task.addLabel = addLabel;
      task.removeLabel = appliedLabel === addLabel ? null : appliedLabel;
    }
    if (model.kind === WorkItemTaskKind.MERGE) {
      const { expectedHeadSha, expectedTargetBranch } = model.payload as unknown as MergeTaskPayload;
      Object.assign(task, { expectedHeadSha, expectedTargetBranch });
    }
    if (model.kind === WorkItemTaskKind.PLAN) {
      Object.assign(task, model.payload as unknown as AgentTaskPayload, { workItemId: model.workItemId });
    }
    return task;
  }
}

/** Chat that an agent used. */
export class AgentSessionReferenceDto {
  @ApiProperty({ example: 'ses_4f2a', maxLength: 128 })
  @Matches(/^[A-Za-z0-9_-]{1,128}$/)
  id!: string;

  @ApiProperty({ enum: CodingAgent })
  @IsIn(Object.values(CodingAgent))
  agent!: CodingAgent;
}

/** Published plan of an agent. */
export class AgentPlanDto {
  @ApiProperty({ description: 'Markdown that ezRepo shows without active content.', maxLength: 60_000 })
  @IsString()
  @MinLength(1)
  @MaxLength(60_000)
  body!: string;

  @ApiProperty({ example: 'https://github.com/owner/repository/issues/12#issuecomment-1', maxLength: 2_048 })
  @IsString()
  @MaxLength(2_048)
  commentUrl!: string;
}

/** Outcome of a task. Free-form logs are rejected, so that credentials cannot reach ezRepo. */
export class WorkItemTaskResultDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  leaseId!: string;

  @ApiProperty({ enum: outcomes })
  @IsIn(outcomes)
  outcome!: (typeof outcomes)[number];

  @ApiPropertyOptional({ description: 'Required exactly for FAILED.', enum: WorkItemTaskErrorCode, nullable: true })
  @IsOptional()
  @IsIn(Object.values(WorkItemTaskErrorCode))
  errorCode?: WorkItemTaskErrorCode | null;

  @ApiPropertyOptional({
    description: 'Commit that the runner pushed. Required for a successful PLAN.',
    nullable: true,
  })
  @IsOptional()
  @Matches(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/)
  headSha?: string | null;

  @ApiPropertyOptional({
    description: 'Required for a successful PLAN.',
    nullable: true,
    type: AgentSessionReferenceDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AgentSessionReferenceDto)
  session?: AgentSessionReferenceDto | null;

  @ApiPropertyOptional({ description: 'Required for a successful PLAN.', nullable: true, type: AgentPlanDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AgentPlanDto)
  plan?: AgentPlanDto | null;
}
