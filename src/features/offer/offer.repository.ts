import { OfferStatus, Prisma } from "@prisma/client";

import prisma from "../../database/prisma";

type CreateOfferRecordInput = {
  title: string;
  description?: string | null;
  terms?: string | null;
  min_tier_id?: string | null;
  branch_id?: string | null;
  start_at: Date;
  end_at?: Date | null;
  status?: OfferStatus;
};

type UpdateOfferRecordInput = Partial<CreateOfferRecordInput>;

const tierSelect = {
  id: true,
  title: true,
  minimum_points: true,
} satisfies Prisma.TierSelect;

const branchSelect = {
  id: true,
  name: true,
  city: true,
  address: true,
  phone: true,
  is_active: true,
} satisfies Prisma.DealerBranchSelect;

const offerSelect = {
  id: true,
  title: true,
  description: true,
  terms: true,
  min_tier_id: true,
  branch_id: true,
  start_at: true,
  end_at: true,
  status: true,
  created_at: true,
  updated_at: true,
  min_tier: {
    select: tierSelect,
  },
  branch: {
    select: branchSelect,
  },
} satisfies Prisma.OfferSelect;

const findOfferById = async (offerId: string) => {
  return prisma.offer.findUnique({
    where: { id: offerId },
    select: offerSelect,
  });
};

const findTierById = async (tierId: string) => {
  return prisma.tier.findUnique({
    where: { id: tierId },
    select: tierSelect,
  });
};

const listActiveOffers = async (now: Date, branchId?: string) => {
  return prisma.offer.findMany({
    where: {
      status: OfferStatus.active,
      start_at: {
        lte: now,
      },
      AND: [
        {
          OR: [{ end_at: null }, { end_at: { gte: now } }],
        },
        ...(branchId
          ? [
              {
                OR: [{ branch_id: null }, { branch_id: branchId }],
              },
            ]
          : []),
      ],
    },
    select: offerSelect,
    orderBy: [{ start_at: "desc" }, { title: "asc" }],
  });
};

const createOffer = async (data: CreateOfferRecordInput) => {
  return prisma.offer.create({
    data: {
      ...data,
      status: data.status ?? OfferStatus.active,
    },
    select: offerSelect,
  });
};

const updateOffer = async (offerId: string, data: UpdateOfferRecordInput) => {
  return prisma.offer.update({
    where: { id: offerId },
    data,
    select: offerSelect,
  });
};

export const offerRepository = {
  findOfferById,
  findTierById,
  listActiveOffers,
  createOffer,
  updateOffer,
};
