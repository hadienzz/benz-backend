import { Prisma } from "@prisma/client";

import prisma from "../../database/prisma";

type TransactionRepositoryClient = Pick<typeof prisma, "serviceTransaction" | "user">;

type CreateServiceTransactionRecordInput = {
  user_id: string;
  branch_id: string;
  booking_id?: string | null;
  transaction_code: string;
  service_amount: number;
  part_amount: number;
  total_amount: number;
  points_awarded: number;
  transacted_at: Date;
};

const userSelect = {
  id: true,
  email: true,
  phone: true,
  full_name: true,
} satisfies Prisma.UserSelect;

const branchSelect = {
  id: true,
  name: true,
  address: true,
  city: true,
  phone: true,
  is_active: true,
} satisfies Prisma.DealerBranchSelect;

const bookingSelect = {
  id: true,
  booking_code: true,
  status: true,
} satisfies Prisma.BookingSelect;

const serviceTransactionSelect = {
  id: true,
  user_id: true,
  branch_id: true,
  booking_id: true,
  transaction_code: true,
  service_amount: true,
  part_amount: true,
  total_amount: true,
  points_awarded: true,
  transacted_at: true,
  created_at: true,
  updated_at: true,
  user: {
    select: userSelect,
  },
  branch: {
    select: branchSelect,
  },
  booking: {
    select: bookingSelect,
  },
} satisfies Prisma.ServiceTransactionSelect;

const findUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });
};

const createServiceTransaction = async (
  data: CreateServiceTransactionRecordInput,
  db: TransactionRepositoryClient = prisma,
) => {
  return db.serviceTransaction.create({
    data,
    select: serviceTransactionSelect,
  });
};

const listRecentTransactions = async (limit: number) => {
  return prisma.serviceTransaction.findMany({
    select: serviceTransactionSelect,
    orderBy: [{ transacted_at: "desc" }, { created_at: "desc" }],
    take: limit,
  });
};

export const transactionRepository = {
  findUserById,
  createServiceTransaction,
  listRecentTransactions,
};
