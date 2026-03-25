import { Prisma, RedemptionStatus, RewardStatus } from "@prisma/client";

import prisma from "../../database/prisma";

type RewardRepositoryClient = Pick<typeof prisma, "reward" | "rewardRedemption">;

type CreateRewardRecordInput = {
  title: string;
  description?: string | null;
  points_cost: number;
  stock?: number | null;
  start_at: Date;
  end_at?: Date | null;
  status?: RewardStatus;
};

type UpdateRewardRecordInput = Partial<CreateRewardRecordInput>;

type CreateRewardRedemptionRecordInput = {
  user_id: string;
  reward_id: string;
  redemption_code: string;
  points_spent: number;
  status?: RedemptionStatus;
  expires_at?: Date | null;
};

const rewardSelect = {
  id: true,
  title: true,
  description: true,
  points_cost: true,
  stock: true,
  status: true,
  start_at: true,
  end_at: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.RewardSelect;

const rewardRedemptionSelect = {
  id: true,
  user_id: true,
  reward_id: true,
  redemption_code: true,
  points_spent: true,
  status: true,
  issued_at: true,
  used_at: true,
  expires_at: true,
  created_at: true,
  updated_at: true,
  reward: {
    select: rewardSelect,
  },
} satisfies Prisma.RewardRedemptionSelect;

const findRewardById = async (
  rewardId: string,
  db: RewardRepositoryClient = prisma,
) => {
  return db.reward.findUnique({
    where: { id: rewardId },
    select: rewardSelect,
  });
};

const findActiveRewards = async (now: Date) => {
  return prisma.reward.findMany({
    where: {
      status: RewardStatus.active,
      start_at: {
        lte: now,
      },
      AND: [
        {
          OR: [{ end_at: null }, { end_at: { gte: now } }],
        },
        {
          OR: [{ stock: null }, { stock: { gt: 0 } }],
        },
      ],
    },
    select: rewardSelect,
    orderBy: [{ points_cost: "asc" }, { title: "asc" }],
  });
};

const createReward = async (
  data: CreateRewardRecordInput,
  db: RewardRepositoryClient = prisma,
) => {
  return db.reward.create({
    data: {
      ...data,
      status: data.status ?? RewardStatus.active,
    },
    select: rewardSelect,
  });
};

const updateReward = async (
  rewardId: string,
  data: UpdateRewardRecordInput,
  db: RewardRepositoryClient = prisma,
) => {
  return db.reward.update({
    where: { id: rewardId },
    data,
    select: rewardSelect,
  });
};

const createRewardRedemption = async (
  data: CreateRewardRedemptionRecordInput,
  db: RewardRepositoryClient = prisma,
) => {
  return db.rewardRedemption.create({
    data: {
      ...data,
      status: data.status ?? RedemptionStatus.pending,
    },
    select: rewardRedemptionSelect,
  });
};

const listUserRewardRedemptions = async (
  userId: string,
  page: number,
  limit: number,
) => {
  return prisma.rewardRedemption.findMany({
    where: {
      user_id: userId,
    },
    select: rewardRedemptionSelect,
    orderBy: [{ created_at: "desc" }, { redemption_code: "desc" }],
    skip: (page - 1) * limit,
    take: limit,
  });
};

const countUserRewardRedemptions = async (userId: string) => {
  return prisma.rewardRedemption.count({
    where: {
      user_id: userId,
    },
  });
};

export const rewardRepository = {
  findRewardById,
  findActiveRewards,
  createReward,
  updateReward,
  createRewardRedemption,
  listUserRewardRedemptions,
  countUserRewardRedemptions,
};
