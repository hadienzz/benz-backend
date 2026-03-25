import { PointSourceType, Prisma, BookingStatus } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { generateEntityCode } from "../../utils/code.util";
import { bookingRepository } from "../booking/booking.repository";
import { branchRepository } from "../branch/branch.repository";
import { pointsService } from "../points/points.service";
import { transactionRepository } from "./transaction.repository";
import { CreateServiceTransactionInput } from "./transaction.schema";

type ServiceTransactionRecord = Awaited<
  ReturnType<typeof transactionRepository.listRecentTransactions>
>[number];

const mapServiceTransaction = (transaction: ServiceTransactionRecord) => ({
  id: transaction.id,
  user_id: transaction.user_id,
  branch_id: transaction.branch_id,
  booking_id: transaction.booking_id,
  transaction_code: transaction.transaction_code,
  service_amount: Number(transaction.service_amount),
  part_amount: Number(transaction.part_amount),
  total_amount: Number(transaction.total_amount),
  points_awarded: transaction.points_awarded,
  transacted_at: transaction.transacted_at,
  created_at: transaction.created_at,
  updated_at: transaction.updated_at,
  user: transaction.user,
  branch: transaction.branch,
  booking: transaction.booking,
});

const normalizeCurrency = (value: number) => Math.round(value * 100);

const createServiceTransaction = async (input: CreateServiceTransactionInput) => {
  const branch = await branchRepository.findBranchById(input.branch_id);

  if (!branch || !branch.is_active) {
    throw new APIError("Branch not found", 404);
  }

  const user = await transactionRepository.findUserById(input.user_id);

  if (!user) {
    throw new APIError("User not found", 404);
  }

  if (
    normalizeCurrency(input.total_amount) !==
    normalizeCurrency(input.service_amount + input.part_amount)
  ) {
    throw new APIError(
      "Total amount must equal service amount plus part amount",
      400,
    );
  }

  if (input.booking_id) {
    const booking = await bookingRepository.findBookingById(input.booking_id);

    if (!booking) {
      throw new APIError("Booking not found", 404);
    }

    if (booking.user_id !== input.user_id) {
      throw new APIError("Booking does not belong to the selected user", 400);
    }

    if (booking.branch_id !== input.branch_id) {
      throw new APIError("Booking does not belong to the selected branch", 400);
    }

    if (booking.status === BookingStatus.cancelled) {
      throw new APIError("Cancelled bookings cannot be linked to a transaction", 400);
    }
  }

  return prisma.$transaction(
    async (tx) => {
      const transaction = await transactionRepository.createServiceTransaction(
        {
          user_id: input.user_id,
          branch_id: input.branch_id,
          booking_id: input.booking_id ?? null,
          transaction_code: generateEntityCode("TRX"),
          service_amount: input.service_amount,
          part_amount: input.part_amount,
          total_amount: input.total_amount,
          points_awarded: input.points_awarded,
          transacted_at: input.transacted_at,
        },
        tx,
      );

      const pointMutation = await pointsService.applyPointMutation({
        userId: input.user_id,
        sourceType: PointSourceType.service_transaction,
        amount: input.points_awarded,
        description: `Service transaction ${transaction.transaction_code}`,
        sourceRefId: transaction.id,
        db: tx,
      });

      return {
        transaction: mapServiceTransaction(transaction),
        point_balance: pointMutation.point_balance,
        point_transaction: pointMutation.point_transaction,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

export const transactionService = {
  createServiceTransaction,
  mapServiceTransaction,
};
