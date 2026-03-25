import { PointSourceType } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { pointsRepository } from "./points.repository";
import {
  PointsHistoryQuery,
  RecentPointActivitiesQuery,
} from "./points.schema";

type PointBalanceRecord = Awaited<
  ReturnType<typeof pointsRepository.findPointBalanceByUserId>
>;
type PointTransactionRecord = Awaited<
  ReturnType<typeof pointsRepository.listRecentPointTransactionsByUserId>
>[number];

type PointMutationInput = {
  userId: string;
  sourceType: PointSourceType;
  amount: number;
  description?: string;
  sourceRefId?: string | null;
  db?: Pick<typeof prisma, "pointBalance" | "pointTransaction">;
};

const mapPointBalance = (pointBalance: PointBalanceRecord) => ({
  balance: pointBalance?.balance ?? 0,
  lifetime_earned: pointBalance?.lifetime_earned ?? 0,
  lifetime_spent: pointBalance?.lifetime_spent ?? 0,
  updated_at: pointBalance?.updated_at ?? null,
});

const mapPointTransaction = (transaction: PointTransactionRecord) => ({
  id: transaction.id,
  user_id: transaction.user_id,
  source_type: transaction.source_type,
  source_ref_id: transaction.source_ref_id,
  amount: transaction.amount,
  description: transaction.description,
  created_at: transaction.created_at,
  updated_at: transaction.updated_at,
});

const getCurrentUserPointBalance = async (userId: string) => {
  const pointBalance = await pointsRepository.findPointBalanceByUserId(userId);

  return mapPointBalance(pointBalance);
};

const getCurrentUserPointHistory = async (
  userId: string,
  query: PointsHistoryQuery,
) => {
  const [transactions, total] = await Promise.all([
    pointsRepository.listPointTransactionsByUserId(userId, query.page, query.limit),
    pointsRepository.countPointTransactionsByUserId(userId),
  ]);

  return {
    items: transactions.map((transaction) => mapPointTransaction(transaction)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.max(Math.ceil(total / query.limit), 1),
    },
  };
};

const getRecentPointActivities = async (
  userId: string,
  query: RecentPointActivitiesQuery,
) => {
  const transactions = await pointsRepository.listRecentPointTransactionsByUserId(
    userId,
    query.limit,
  );

  return {
    items: transactions.map((transaction) => mapPointTransaction(transaction)),
  };
};

const applyPointMutation = async (input: PointMutationInput) => {
  if (input.amount === 0) {
    throw new APIError("Point mutation amount must not be zero", 400);
  }

  const db = input.db ?? prisma;
  const currentPointBalance = await pointsRepository.findPointBalanceByUserId(
    input.userId,
    db,
  );
  const currentBalance = currentPointBalance?.balance ?? 0;
  const nextBalance = currentBalance + input.amount;

  if (nextBalance < 0) {
    throw new APIError("Insufficient points", 400);
  }

  const updatedPointBalance = await pointsRepository.savePointBalance(
    input.userId,
    {
      balance: nextBalance,
      lifetime_earned:
        (currentPointBalance?.lifetime_earned ?? 0) +
        (input.amount > 0 ? input.amount : 0),
      lifetime_spent:
        (currentPointBalance?.lifetime_spent ?? 0) +
        (input.amount < 0 ? Math.abs(input.amount) : 0),
    },
    db,
  );

  const transaction = await pointsRepository.createPointTransaction(
    {
      user_id: input.userId,
      source_type: input.sourceType,
      source_ref_id: input.sourceRefId ?? null,
      amount: input.amount,
      description: input.description ?? null,
    },
    db,
  );

  return {
    point_balance: mapPointBalance(updatedPointBalance),
    point_transaction: mapPointTransaction(transaction),
  };
};

export const pointsService = {
  getCurrentUserPointBalance,
  getCurrentUserPointHistory,
  getRecentPointActivities,
  applyPointMutation,
};
