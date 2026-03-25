import { PointSourceType, Prisma } from "@prisma/client";

import prisma from "../../database/prisma";

type PointsRepositoryClient = Pick<typeof prisma, "pointBalance" | "pointTransaction">;

type SavePointBalanceInput = {
  balance: number;
  lifetime_earned: number;
  lifetime_spent: number;
};

type CreatePointTransactionRecordInput = {
  user_id: string;
  source_type: PointSourceType;
  source_ref_id?: string | null;
  amount: number;
  description?: string | null;
};

const pointBalanceSelect = {
  user_id: true,
  balance: true,
  lifetime_earned: true,
  lifetime_spent: true,
  updated_at: true,
} satisfies Prisma.PointBalanceSelect;

const pointTransactionSelect = {
  id: true,
  user_id: true,
  source_type: true,
  source_ref_id: true,
  amount: true,
  description: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.PointTransactionSelect;

const findPointBalanceByUserId = async (
  userId: string,
  db: PointsRepositoryClient = prisma,
) => {
  return db.pointBalance.findUnique({
    where: { user_id: userId },
    select: pointBalanceSelect,
  });
};

const savePointBalance = async (
  userId: string,
  data: SavePointBalanceInput,
  db: PointsRepositoryClient = prisma,
) => {
  return db.pointBalance.upsert({
    where: { user_id: userId },
    create: {
      user_id: userId,
      ...data,
    },
    update: data,
    select: pointBalanceSelect,
  });
};

const createPointTransaction = async (
  data: CreatePointTransactionRecordInput,
  db: PointsRepositoryClient = prisma,
) => {
  return db.pointTransaction.create({
    data,
    select: pointTransactionSelect,
  });
};

const listPointTransactionsByUserId = async (
  userId: string,
  page: number,
  limit: number,
) => {
  return prisma.pointTransaction.findMany({
    where: { user_id: userId },
    select: pointTransactionSelect,
    orderBy: { created_at: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
};

const countPointTransactionsByUserId = async (userId: string) => {
  return prisma.pointTransaction.count({
    where: { user_id: userId },
  });
};

const listRecentPointTransactionsByUserId = async (
  userId: string,
  limit: number,
) => {
  return prisma.pointTransaction.findMany({
    where: { user_id: userId },
    select: pointTransactionSelect,
    orderBy: { created_at: "desc" },
    take: limit,
  });
};

export const pointsRepository = {
  findPointBalanceByUserId,
  savePointBalance,
  createPointTransaction,
  listPointTransactionsByUserId,
  countPointTransactionsByUserId,
  listRecentPointTransactionsByUserId,
};
