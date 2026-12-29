import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import {
  CodingAgent,
  type Prisma,
  WorkItemDecisionKind,
  WorkItemKind,
  WorkItemState,
  WorkItemStateReason,
  WorkItemTaskKind,
  WorkItemTaskStatus,
} from '../../../generated/prisma/client.js';
import { IssueDto, PullRequestDto, workItemInclude } from '../../work-items/dto.js';
import { createMarkdownExcerpt } from '../markdown-excerpt.js';
import { type ApprovalBlocker, approvalBlockers } from '../work-item-approval.js';
import { fingerprintDisplayed } from '../work-item-fingerprint.js';
import { lastFailure } from '../work-item-state.js';

const subjectSelect = { body: true, number: true, providerCreatedAt: true, title: true } as const;

/** Relations required to describe an item in the list. */
export const workItemListInclude = {
  issue: { select: subjectSelect },
  pullRequest: { select: subjectSelect },
  repository: { select: { agentTasksEnabledAt: true, enabled: true, name: true, owner: true } },
  transitions: lastFailure,
} satisfies Prisma.WorkItemInclude;

/** Relations required to describe an item with its content and history. */
export const workItemDetailInclude = {
  agentSession: true,
  issue: { include: workItemInclude },
  pullRequest: { include: workItemInclude },
  plans: { orderBy: { revision: 'desc' } },
  repository: {
    select: {
      agentTasksEnabledAt: true,
      codingProjectKey: true,
      enabled: true,
      mergesEnabledAt: true,
      name: true,
      owner: true,
    },
  },
  tasks: {
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { status: true },
    take: 1,
    where: { kind: { in: [WorkItemTaskKind.PLAN, WorkItemTaskKind.IMPLEMENT] } },
  },
  transitions: { include: { decision: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.WorkItemInclude;

/** Persisted item with the relations of `workItemListInclude`. */
export type WorkItemListModel = Prisma.WorkItemGetPayload<{ include: typeof workItemListInclude }>;

/** Persisted item with the relations of `workItemDetailInclude`. */
export type WorkItemDetailModel = Prisma.WorkItemGetPayload<{ include: typeof workItemDetailInclude }>;

/** Decisions that users can make in the inbox. */
export const availableDecisions = [
  WorkItemDecisionKind.APPROVE,
  WorkItemDecisionKind.APPROVE_PLAN,
  WorkItemDecisionKind.REQUEST_CHANGES,
  WorkItemDecisionKind.REJECT,
  WorkItemDecisionKind.WITHDRAW,
  WorkItemDecisionKind.RECONSIDER,
  WorkItemDecisionKind.RETRY,
] as const;

/** Decision that users can make in the inbox. */
export type AvailableDecision = (typeof availableDecisions)[number];

/** Decision about exactly the content that the user has seen. */
export class DecideWorkItemDto {
  @ApiProperty({ enum: availableDecisions })
  @IsIn(availableDecisions)
  kind!: AvailableDecision;

  @ApiProperty({ description: 'Fingerprint of the displayed content.', example: 'a'.repeat(64) })
  @Matches(/^[0-9a-f]{64}$/)
  fingerprint!: string;

  @ApiPropertyOptional({ description: 'Required exactly for REQUEST_CHANGES.', maxLength: 10_000 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(10_000)
  comment?: string;
}

/** Items that are rejected together. */
export class RejectWorkItemsDto {
  @ApiProperty({ format: 'uuid', isArray: true, maxItems: 100, minItems: 1, type: String })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  ids!: string[];
}

/** Result of rejecting several items. */
export class RejectedWorkItemsDto {
  @ApiProperty({
    description: 'Rejected items. Items that changed or that the caller cannot manage are missing.',
    format: 'uuid',
    isArray: true,
    type: String,
  })
  rejectedIds!: string[];
}

/** Number of visible items per view of the inbox. */
export class WorkItemSummaryDto {
  @ApiProperty() needsDecision!: number;
  @ApiProperty() inProgress!: number;
  @ApiProperty() finished!: number;
}

/** Status change of an item. */
export class WorkItemTransitionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiPropertyOptional({ enum: WorkItemState, nullable: true }) fromState!: WorkItemState | null;
  @ApiProperty({ enum: WorkItemState }) toState!: WorkItemState;
  @ApiPropertyOptional({ description: 'Cause of an automatic change.', enum: WorkItemStateReason, nullable: true })
  reason!: WorkItemStateReason | null;
  @ApiPropertyOptional({ description: 'Null for automatic changes.', enum: WorkItemDecisionKind, nullable: true })
  decision!: WorkItemDecisionKind | null;
  @ApiPropertyOptional({ description: 'Comment of a change request.', nullable: true, type: String })
  comment!: string | null;
  @ApiPropertyOptional({ description: 'User who decided.', nullable: true, type: String }) username!: string | null;
}

/** Issue or pull request with its status in the inbox. */
export class WorkItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: WorkItemKind }) kind!: WorkItemKind;
  @ApiProperty({ enum: WorkItemState }) state!: WorkItemState;
  @ApiPropertyOptional({ enum: WorkItemStateReason, nullable: true }) stateReason!: WorkItemStateReason | null;
  @ApiProperty({ format: 'date-time' }) stateChangedAt!: Date;
  @ApiProperty({ format: 'uuid' }) repositoryId!: string;
  @ApiProperty() repositoryOwner!: string;
  @ApiProperty() repositoryName!: string;
  @ApiProperty() number!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'Beginning of the description as plain text.' }) excerpt!: string;
  @ApiProperty({ format: 'date-time' }) providerCreatedAt!: Date;
  @ApiPropertyOptional({
    description: 'Package update that decides about this pull request.',
    format: 'uuid',
    nullable: true,
    type: String,
  })
  updateRequestId!: string | null;
  @ApiProperty({ description: 'Decisions that the caller can make now.', enum: availableDecisions, isArray: true })
  decisions!: AvailableDecision[];

  /**
   * Map a persisted item to its list representation.
   *
   * @param model - Persisted item with its issue or pull request.
   * @param decisions - Decisions that the caller can make now.
   * @returns The public representation without the full description.
   */
  static fromModel(model: WorkItemListModel, decisions: AvailableDecision[]): WorkItemDto {
    const subject = model.issue ?? model.pullRequest;
    return {
      decisions,
      excerpt: createMarkdownExcerpt(subject?.body ?? null),
      id: model.id,
      kind: model.kind,
      number: subject?.number ?? '',
      providerCreatedAt: subject?.providerCreatedAt ?? model.createdAt,
      repositoryId: model.repositoryId,
      repositoryName: model.repository.name,
      repositoryOwner: model.repository.owner,
      state: model.state,
      stateChangedAt: model.stateChangedAt,
      stateReason: model.stateReason,
      title: subject?.title ?? '',
      updateRequestId: model.updateRequestId,
    };
  }
}

/** Plan of an agent. Its text is untrusted Markdown. */
export class WorkItemPlanDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty() revision!: number;
  @ApiProperty() body!: string;
  @ApiProperty() commitSha!: string;
  @ApiProperty({ description: 'Comment on the issue with the same plan.', format: 'uri' }) commentUrl!: string;
}

/** Chat of an agent about an issue. */
export class AgentSessionDto {
  @ApiProperty({ enum: CodingAgent }) agent!: CodingAgent;
  @ApiProperty({ description: 'Identifier of the chat in the program of the agent.' }) id!: string;
  @ApiProperty({ format: 'date-time' }) lastUsedAt!: Date;
}

/** Item with its full content and history. */
export class WorkItemDetailDto extends WorkItemDto {
  @ApiProperty({ description: 'Fingerprint of the displayed content, required for decisions.' }) fingerprint!: string;
  @ApiPropertyOptional({ nullable: true, type: IssueDto }) issue!: IssueDto | null;
  @ApiPropertyOptional({ nullable: true, type: PullRequestDto }) pullRequest!: PullRequestDto | null;
  @ApiProperty({ description: 'Whether the runner merges the pull request after an approval and passed checks.' })
  mergesAfterApproval!: boolean;
  @ApiProperty({ description: 'Whether an approval of the issue asks an agent for a plan.' })
  plansAfterApproval!: boolean;
  @ApiProperty({ description: 'Plans with the newest revision first.', type: [WorkItemPlanDto] })
  plans!: WorkItemPlanDto[];
  @ApiPropertyOptional({ nullable: true, type: AgentSessionDto }) session!: AgentSessionDto | null;
  @ApiPropertyOptional({ description: 'Branch of the agent for the approved issue.', nullable: true, type: String })
  branchName!: string | null;
  @ApiPropertyOptional({ description: 'Status of the latest agent task.', enum: WorkItemTaskStatus, nullable: true })
  agentTaskStatus!: WorkItemTaskStatus | null;
  @ApiPropertyOptional({
    description: 'Reason why the item cannot be approved at the moment.',
    enum: approvalBlockers,
    nullable: true,
  })
  approvalBlocker!: ApprovalBlocker | null;
  @ApiProperty({ type: [WorkItemTransitionDto] }) history!: WorkItemTransitionDto[];

  /**
   * Map a persisted item with its history to its public representation.
   *
   * @param model - Persisted item with its content and history.
   * @param decisions - Decisions that the caller can make now.
   * @param approvalBlocker - Reason why the item cannot be approved, or null.
   * @returns The public representation with the full description.
   * @throws Error - The item has neither an issue nor a pull request.
   */
  static fromDetailModel(
    model: WorkItemDetailModel,
    decisions: AvailableDecision[],
    approvalBlocker: ApprovalBlocker | null,
  ): WorkItemDetailDto {
    return {
      ...WorkItemDto.fromModel(model, decisions),
      agentTaskStatus: model.tasks[0]?.status ?? null,
      approvalBlocker,
      branchName: model.branchName,
      fingerprint: fingerprintDisplayed(model),
      history: model.transitions.map((transition) => ({
        comment: transition.decision?.comment ?? null,
        createdAt: transition.createdAt,
        decision: transition.decision?.kind ?? null,
        fromState: transition.fromState,
        id: transition.id,
        reason: transition.reason,
        toState: transition.toState,
        username: transition.decision?.username ?? null,
      })),
      issue: model.issue && IssueDto.fromModel(model.issue, true),
      mergesAfterApproval:
        model.pullRequest !== null && !model.updateRequestId && model.repository.mergesEnabledAt !== null,
      plans: model.plans.map(({ body, commentUrl, commitSha, createdAt, id, revision }) => ({
        body,
        commentUrl,
        commitSha,
        createdAt,
        id,
        revision,
      })),
      plansAfterApproval: model.issue !== null && model.repository.agentTasksEnabledAt !== null,
      pullRequest: model.pullRequest && PullRequestDto.fromModel(model.pullRequest, true),
      session: model.agentSession && {
        agent: model.agentSession.agent,
        id: model.agentSession.externalId,
        lastUsedAt: model.agentSession.lastUsedAt,
      },
    };
  }
}
