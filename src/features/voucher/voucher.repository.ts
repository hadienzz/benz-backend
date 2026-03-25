import { Prisma, VoucherStatus } from "@prisma/client";

import prisma from "../../database/prisma";

type VoucherRepositoryClient = Pick<typeof prisma, "pointVoucher">;

type UpdateVoucherRecordInput = {
  status?: VoucherStatus;
  scanned_by_user_id?: string | null;
  scanned_at?: Date | null;
};

const voucherSelect = {
  id: true,
  title: true,
  code: true,
  points_amount: true,
  status: true,
  starts_at: true,
  expires_at: true,
  scanned_by_user_id: true,
  scanned_at: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.PointVoucherSelect;

const findVoucherByCode = async (code: string) => {
  return prisma.pointVoucher.findUnique({
    where: { code },
    select: voucherSelect,
  });
};

const updateVoucher = async (
  voucherId: string,
  data: UpdateVoucherRecordInput,
  db: VoucherRepositoryClient = prisma,
) => {
  return db.pointVoucher.update({
    where: { id: voucherId },
    data,
    select: voucherSelect,
  });
};

export const voucherRepository = {
  findVoucherByCode,
  updateVoucher,
};
