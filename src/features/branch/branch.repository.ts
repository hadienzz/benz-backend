import { Prisma, SlotStatus } from "@prisma/client";

import prisma from "../../database/prisma";

type BranchRepositoryClient = Pick<typeof prisma, "dealerBranch" | "bookingSlot">;

type CreateBranchRecordInput = {
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

type UpdateBranchRecordInput = Partial<CreateBranchRecordInput> & {
  is_active?: boolean;
};

type CreateBranchSlotRecordInput = {
  branch_id: string;
  slot_date: Date;
  start_time: Date;
  end_time: Date;
  quota: number;
  status?: SlotStatus;
};

type UpdateBranchSlotRecordInput = Partial<
  Omit<CreateBranchSlotRecordInput, "branch_id">
> & {
  booked_count?: number;
};

const branchSelect = {
  id: true,
  name: true,
  address: true,
  city: true,
  phone: true,
  latitude: true,
  longitude: true,
  is_active: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.DealerBranchSelect;

const bookingSlotSelect = {
  id: true,
  branch_id: true,
  slot_date: true,
  start_time: true,
  end_time: true,
  quota: true,
  booked_count: true,
  status: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.BookingSlotSelect;

const findActiveBranches = async () => {
  return prisma.dealerBranch.findMany({
    where: { is_active: true },
    select: branchSelect,
    orderBy: [{ city: "asc" }, { name: "asc" }],
  });
};

const findActiveBranchById = async (branchId: string) => {
  return prisma.dealerBranch.findFirst({
    where: {
      id: branchId,
      is_active: true,
    },
    select: branchSelect,
  });
};

const findBranchById = async (branchId: string) => {
  return prisma.dealerBranch.findUnique({
    where: { id: branchId },
    select: branchSelect,
  });
};

const findAvailableSlots = async (branchId: string, slotDate?: Date) => {
  return prisma.bookingSlot.findMany({
    where: {
      branch_id: branchId,
      status: SlotStatus.available,
      ...(slotDate
        ? {
            slot_date: slotDate,
          }
        : {}),
    },
    select: bookingSlotSelect,
    orderBy: [{ slot_date: "asc" }, { start_time: "asc" }],
  });
};

const findBranchSlotById = async (
  slotId: string,
  db: BranchRepositoryClient = prisma,
) => {
  return db.bookingSlot.findUnique({
    where: { id: slotId },
    select: bookingSlotSelect,
  });
};

const createBranch = async (
  data: CreateBranchRecordInput,
  db: BranchRepositoryClient = prisma,
) => {
  return db.dealerBranch.create({
    data,
    select: branchSelect,
  });
};

const updateBranch = async (
  branchId: string,
  data: UpdateBranchRecordInput,
  db: BranchRepositoryClient = prisma,
) => {
  return db.dealerBranch.update({
    where: { id: branchId },
    data,
    select: branchSelect,
  });
};

const createBranchSlot = async (
  data: CreateBranchSlotRecordInput,
  db: BranchRepositoryClient = prisma,
) => {
  return db.bookingSlot.create({
    data: {
      ...data,
      status: data.status ?? SlotStatus.available,
    },
    select: bookingSlotSelect,
  });
};

const updateBranchSlot = async (
  slotId: string,
  data: UpdateBranchSlotRecordInput,
  db: BranchRepositoryClient = prisma,
) => {
  return db.bookingSlot.update({
    where: { id: slotId },
    data,
    select: bookingSlotSelect,
  });
};

export const branchRepository = {
  findActiveBranches,
  findActiveBranchById,
  findBranchById,
  findAvailableSlots,
  findBranchSlotById,
  createBranch,
  updateBranch,
  createBranchSlot,
  updateBranchSlot,
};
