import { Prisma, SlotStatus } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import {
  formatDateOnly,
  formatTimeOnly,
  getDatePartsInTimeZone,
  parseDateOnly,
  parseTimeOnly,
} from "../../utils/date.util";
import { branchRepository } from "./branch.repository";
import { CreateBranchInput, UpdateBranchInput } from "./branch.schema";

const SLOT_TIME_ZONE = "Asia/Jakarta";

type BranchRecord = NonNullable<
  Awaited<ReturnType<typeof branchRepository.findActiveBranchById>>
>;
type SlotRecord = NonNullable<
  Awaited<ReturnType<typeof branchRepository.findBranchSlotById>>
>;

const mapBranch = (branch: BranchRecord) => ({
  id: branch.id,
  name: branch.name,
  address: branch.address,
  city: branch.city,
  phone: branch.phone,
  latitude: branch.latitude === null ? null : Number(branch.latitude),
  longitude: branch.longitude === null ? null : Number(branch.longitude),
  is_active: branch.is_active,
  created_at: branch.created_at,
  updated_at: branch.updated_at,
});

const mapSlot = (slot: SlotRecord) => ({
  id: slot.id,
  branch_id: slot.branch_id,
  slot_date: formatDateOnly(slot.slot_date),
  start_time: formatTimeOnly(slot.start_time),
  end_time: formatTimeOnly(slot.end_time),
  quota: slot.quota,
  booked_count: slot.booked_count,
  remaining_quota: Math.max(slot.quota - slot.booked_count, 0),
  status: slot.status,
  created_at: slot.created_at,
  updated_at: slot.updated_at,
});

const ensureValidSlotInputs = (
  slots: NonNullable<CreateBranchInput["slots"]>,
) => {
  const uniqueSlotKeys = new Set<string>();

  for (const slot of slots) {
    if (slot.start_time >= slot.end_time) {
      throw new APIError("Slot start time must be earlier than end time", 400);
    }

    const slotKey = `${slot.slot_date}:${slot.start_time}:${slot.end_time}`;

    if (uniqueSlotKeys.has(slotKey)) {
      throw new APIError("Duplicate slot definitions are not allowed", 400);
    }

    uniqueSlotKeys.add(slotKey);
  }
};

const resolveSlotStatus = (quota: number, bookedCount: number) => {
  if (bookedCount >= quota) {
    return SlotStatus.full;
  }

  return SlotStatus.available;
};

const isUpcomingSlot = (slotDate: Date, startTime: Date) => {
  const slotDateValue = formatDateOnly(slotDate);
  const slotTimeValue = formatTimeOnly(startTime);
  const now = getDatePartsInTimeZone(new Date(), SLOT_TIME_ZONE);

  return (
    slotDateValue > now.date ||
    (slotDateValue === now.date && slotTimeValue >= now.time)
  );
};

const listBranches = async () => {
  const branches = await branchRepository.findActiveBranches();

  return {
    items: branches.map((branch) => mapBranch(branch)),
  };
};

const getBranchDetail = async (branchId: string) => {
  const branch = await branchRepository.findActiveBranchById(branchId);

  if (!branch) {
    throw new APIError("Branch not found", 404);
  }

  return mapBranch(branch);
};

const getAvailableSlots = async (branchId: string, date?: string) => {
  const branch = await branchRepository.findActiveBranchById(branchId);

  if (!branch) {
    throw new APIError("Branch not found", 404);
  }

  const slotDate = date ? parseDateOnly(date) : undefined;
  const slots = await branchRepository.findAvailableSlots(branchId, slotDate);

  return {
    branch: mapBranch(branch),
    items: slots
      .filter(
        (slot) =>
          slot.status === SlotStatus.available &&
          slot.booked_count < slot.quota &&
          isUpcomingSlot(slot.slot_date, slot.start_time),
      )
      .map((slot) => mapSlot(slot)),
  };
};

const createBranch = async (input: CreateBranchInput) => {
  if (input.slots) {
    ensureValidSlotInputs(input.slots);
  }

  return prisma.$transaction(
    async (tx) => {
      const branch = await branchRepository.createBranch(
        {
          name: input.name,
          address: input.address,
          city: input.city,
          phone: input.phone ?? null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
        },
        tx,
      );

      if (input.slots?.length) {
        for (const slot of input.slots) {
          await branchRepository.createBranchSlot(
            {
              branch_id: branch.id,
              slot_date: parseDateOnly(slot.slot_date),
              start_time: parseTimeOnly(slot.start_time),
              end_time: parseTimeOnly(slot.end_time),
              quota: slot.quota,
              status: SlotStatus.available,
            },
            tx,
          );
        }
      }

      return mapBranch(branch);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const updateBranch = async (branchId: string, input: UpdateBranchInput) => {
  if (input.slots) {
    ensureValidSlotInputs(input.slots);
  }

  const existingBranch = await branchRepository.findBranchById(branchId);

  if (!existingBranch) {
    throw new APIError("Branch not found", 404);
  }

  return prisma.$transaction(
    async (tx) => {
      const updatedBranch = await branchRepository.updateBranch(
        branchId,
        {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.city !== undefined ? { city: input.city } : {}),
          ...(input.phone !== undefined ? { phone: input.phone ?? null } : {}),
          ...(input.latitude !== undefined
            ? { latitude: input.latitude ?? null }
            : {}),
          ...(input.longitude !== undefined
            ? { longitude: input.longitude ?? null }
            : {}),
        },
        tx,
      );

      if (input.slots?.length) {
        for (const slot of input.slots) {
          if (slot.id) {
            const existingSlot = await branchRepository.findBranchSlotById(
              slot.id,
              tx,
            );

            if (!existingSlot || existingSlot.branch_id !== branchId) {
              throw new APIError("Slot not found for this branch", 404);
            }

            if (slot.quota < existingSlot.booked_count) {
              throw new APIError(
                "Slot quota cannot be lower than the current booked count",
                400,
              );
            }

            await branchRepository.updateBranchSlot(
              slot.id,
              {
                slot_date: parseDateOnly(slot.slot_date),
                start_time: parseTimeOnly(slot.start_time),
                end_time: parseTimeOnly(slot.end_time),
                quota: slot.quota,
                status: resolveSlotStatus(slot.quota, existingSlot.booked_count),
              },
              tx,
            );
          } else {
            await branchRepository.createBranchSlot(
              {
                branch_id: branchId,
                slot_date: parseDateOnly(slot.slot_date),
                start_time: parseTimeOnly(slot.start_time),
                end_time: parseTimeOnly(slot.end_time),
                quota: slot.quota,
                status: SlotStatus.available,
              },
              tx,
            );
          }
        }
      }

      return mapBranch(updatedBranch);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const deactivateBranch = async (branchId: string) => {
  const branch = await branchRepository.findBranchById(branchId);

  if (!branch) {
    throw new APIError("Branch not found", 404);
  }

  const updatedBranch = await branchRepository.updateBranch(branchId, {
    is_active: false,
  });

  return mapBranch(updatedBranch);
};

export const branchService = {
  listBranches,
  getBranchDetail,
  getAvailableSlots,
  createBranch,
  updateBranch,
  deactivateBranch,
};
