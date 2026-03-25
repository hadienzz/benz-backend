import {
  PointSourceType,
  Prisma,
  RedemptionStatus,
  RewardStatus,
} from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { generateEntityCode } from "../../utils/code.util";
import { pointsService } from "../points/points.service";
import { rewardRepository } from "./reward.repository";
import {
  CreateRewardInput,
  RewardHistoryQuery,
  UpdateRewardInput,
} from "./reward.schema";

type RewardRecord = NonNullable<
  Awaited<ReturnType<typeof rewardRepository.findRewardById>>
>;
type RewardRedemptionRecord = Awaited<
  ReturnType<typeof rewardRepository.listUserRewardRedemptions>
>[number];

const mapReward = (reward: RewardRecord) => ({
  id: reward.id,
  title: reward.title,
  description: reward.description,
  points_cost: reward.points_cost,
  stock: reward.stock,
  status: reward.status,
  start_at: reward.start_at,
  end_at: reward.end_at,
  created_at: reward.created_at,
  updated_at: reward.updated_at,
});

const mapRewardRedemption = (redemption: RewardRedemptionRecord) => ({
  id: redemption.id,
  user_id: redemption.user_id,
  reward_id: redemption.reward_id,
  redemption_code: redemption.redemption_code,
  points_spent: redemption.points_spent,
  status: redemption.status,
  issued_at: redemption.issued_at,
  used_at: redemption.used_at,
  expires_at: redemption.expires_at,
  created_at: redemption.created_at,
  updated_at: redemption.updated_at,
  reward: mapReward(redemption.reward),
});

const assertRewardWindow = (startAt: Date, endAt?: Date | null) => {
  if (endAt && endAt <= startAt) {
    throw new APIError("Reward end date must be later than the start date", 400);
  }
};

const assertRewardRedeemable = (reward: RewardRecord, now: Date) => {
  if (reward.status !== RewardStatus.active) {
    throw new APIError("Reward is not active", 400);
  }

  if (reward.start_at > now) {
    throw new APIError("Reward is not active yet", 400);
  }

  if (reward.end_at && reward.end_at < now) {
    throw new APIError("Reward has expired", 400);
  }

  if (reward.stock !== null && reward.stock <= 0) {
    throw new APIError("Reward is out of stock", 400);
  }
};

const listActiveRewards = async () => {
  const rewards = await rewardRepository.findActiveRewards(new Date());

  return {
    items: rewards.map((reward) => mapReward(reward)),
  };
};

const getRewardDetail = async (rewardId: string) => {
  const reward = await rewardRepository.findRewardById(rewardId);

  if (!reward) {
    throw new APIError("Reward not found", 404);
  }

  assertRewardRedeemable(reward, new Date());

  return mapReward(reward);
};

const redeemReward = async (userId: string, rewardId: string) => {
  const reward = await rewardRepository.findRewardById(rewardId);

  if (!reward) {
    throw new APIError("Reward not found", 404);
  }

  const now = new Date();
  assertRewardRedeemable(reward, now);

  return prisma.$transaction(
    async (tx) => {
      const latestReward = await rewardRepository.findRewardById(rewardId, tx);

      if (!latestReward) {
        throw new APIError("Reward not found", 404);
      }

      assertRewardRedeemable(latestReward, now);

      const redemption = await rewardRepository.createRewardRedemption(
        {
          user_id: userId,
          reward_id: rewardId,
          redemption_code: generateEntityCode("RDM"),
          points_spent: latestReward.points_cost,
          status: RedemptionStatus.pending,
          expires_at: latestReward.end_at ?? null,
        },
        tx,
      );

      if (latestReward.stock !== null) {
        await rewardRepository.updateReward(
          rewardId,
          {
            stock: Math.max(latestReward.stock - 1, 0),
          },
          tx,
        );
      }

      const pointMutation = await pointsService.applyPointMutation({
        userId,
        sourceType: PointSourceType.redemption,
        amount: -latestReward.points_cost,
        description: `Reward redemption for ${latestReward.title}`,
        sourceRefId: redemption.id,
        db: tx,
      });

      return {
        redemption: mapRewardRedemption(redemption),
        point_balance: pointMutation.point_balance,
        point_transaction: pointMutation.point_transaction,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const listCurrentUserRedemptionHistory = async (
  userId: string,
  query: RewardHistoryQuery,
) => {
  const [redemptions, total] = await Promise.all([
    rewardRepository.listUserRewardRedemptions(userId, query.page, query.limit),
    rewardRepository.countUserRewardRedemptions(userId),
  ]);

  return {
    items: redemptions.map((redemption) => mapRewardRedemption(redemption)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.max(Math.ceil(total / query.limit), 1),
    },
  };
};

const createReward = async (input: CreateRewardInput) => {
  assertRewardWindow(input.start_at, input.end_at);

  const reward = await rewardRepository.createReward({
    title: input.title,
    description: input.description ?? null,
    points_cost: input.points_cost,
    stock: input.stock ?? null,
    start_at: input.start_at,
    end_at: input.end_at ?? null,
    status: input.status ?? RewardStatus.active,
  });

  return mapReward(reward);
};

const updateReward = async (rewardId: string, input: UpdateRewardInput) => {
  const existingReward = await rewardRepository.findRewardById(rewardId);

  if (!existingReward) {
    throw new APIError("Reward not found", 404);
  }

  const nextStartAt = input.start_at ?? existingReward.start_at;
  const nextEndAt =
    input.end_at !== undefined ? input.end_at ?? null : existingReward.end_at;

  assertRewardWindow(nextStartAt, nextEndAt);

  if (input.stock !== undefined && input.stock !== null && input.stock < 0) {
    throw new APIError("Reward stock must not be negative", 400);
  }

  const reward = await rewardRepository.updateReward(rewardId, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined
      ? { description: input.description ?? null }
      : {}),
    ...(input.points_cost !== undefined ? { points_cost: input.points_cost } : {}),
    ...(input.stock !== undefined ? { stock: input.stock ?? null } : {}),
    ...(input.start_at !== undefined ? { start_at: input.start_at } : {}),
    ...(input.end_at !== undefined ? { end_at: input.end_at ?? null } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
  });

  return mapReward(reward);
};

const deactivateReward = async (rewardId: string) => {
  const existingReward = await rewardRepository.findRewardById(rewardId);

  if (!existingReward) {
    throw new APIError("Reward not found", 404);
  }

  const reward = await rewardRepository.updateReward(rewardId, {
    status: RewardStatus.inactive,
  });

  return mapReward(reward);
};

export const rewardService = {
  listActiveRewards,
  getRewardDetail,
  redeemReward,
  listCurrentUserRedemptionHistory,
  createReward,
  updateReward,
  deactivateReward,
};
