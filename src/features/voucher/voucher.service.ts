import { PointSourceType, Prisma, VoucherStatus } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { pointsService } from "../points/points.service";
import { voucherRepository } from "./voucher.repository";
import { ScanVoucherInput } from "./voucher.schema";

type VoucherRecord = NonNullable<
  Awaited<ReturnType<typeof voucherRepository.findVoucherByCode>>
>;

const mapVoucher = (voucher: VoucherRecord) => ({
  id: voucher.id,
  title: voucher.title,
  code: voucher.code,
  points_amount: voucher.points_amount,
  status: voucher.status,
  starts_at: voucher.starts_at,
  expires_at: voucher.expires_at,
  scanned_by_user_id: voucher.scanned_by_user_id,
  scanned_at: voucher.scanned_at,
  created_at: voucher.created_at,
  updated_at: voucher.updated_at,
});

const scanVoucher = async (userId: string, input: ScanVoucherInput) => {
  const normalizedCode = input.code.trim().toUpperCase();
  const voucher = await voucherRepository.findVoucherByCode(normalizedCode);

  if (!voucher) {
    throw new APIError("Voucher not found", 404);
  }

  if (voucher.status !== VoucherStatus.active) {
    throw new APIError("Voucher is not active", 400);
  }

  if (voucher.scanned_by_user_id || voucher.scanned_at) {
    throw new APIError("Voucher has already been used", 400);
  }

  const now = new Date();

  if (voucher.starts_at && voucher.starts_at > now) {
    throw new APIError("Voucher is not active yet", 400);
  }

  if (voucher.expires_at && voucher.expires_at < now) {
    throw new APIError("Voucher has expired", 400);
  }

  return prisma.$transaction(
    async (tx) => {
      const updatedVoucher = await voucherRepository.updateVoucher(
        voucher.id,
        {
          status: VoucherStatus.used,
          scanned_by_user_id: userId,
          scanned_at: now,
        },
        tx,
      );

      const pointMutation = await pointsService.applyPointMutation({
        userId,
        sourceType: PointSourceType.voucher_scan,
        amount: voucher.points_amount,
        description: `Voucher scan reward for ${voucher.code}`,
        sourceRefId: voucher.id,
        db: tx,
      });

      return {
        voucher: mapVoucher(updatedVoucher),
        point_balance: pointMutation.point_balance,
        point_transaction: pointMutation.point_transaction,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

export const voucherService = {
  scanVoucher,
};
