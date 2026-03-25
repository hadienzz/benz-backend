import { OfferStatus } from "@prisma/client";

import { APIError } from "../../middleware/error.middleware";
import { branchRepository } from "../branch/branch.repository";
import { offerRepository } from "./offer.repository";
import {
  CreateOfferInput,
  ListActiveOffersQuery,
  UpdateOfferInput,
} from "./offer.schema";

type OfferRecord = NonNullable<
  Awaited<ReturnType<typeof offerRepository.findOfferById>>
>;

const mapOffer = (offer: OfferRecord) => ({
  id: offer.id,
  title: offer.title,
  description: offer.description,
  terms: offer.terms,
  min_tier_id: offer.min_tier_id,
  branch_id: offer.branch_id,
  start_at: offer.start_at,
  end_at: offer.end_at,
  status: offer.status,
  created_at: offer.created_at,
  updated_at: offer.updated_at,
  min_tier: offer.min_tier,
  branch: offer.branch,
});

const assertOfferWindow = (startAt: Date, endAt?: Date | null) => {
  if (endAt && endAt <= startAt) {
    throw new APIError("Offer end date must be later than the start date", 400);
  }
};

const assertOfferActive = (offer: OfferRecord, now: Date) => {
  if (offer.status !== OfferStatus.active) {
    throw new APIError("Offer is not active", 404);
  }

  if (offer.start_at > now) {
    throw new APIError("Offer is not active yet", 404);
  }

  if (offer.end_at && offer.end_at < now) {
    throw new APIError("Offer has expired", 404);
  }
};

const listActiveOffers = async (query: ListActiveOffersQuery) => {
  const effectiveDate = query.date ?? new Date();
  const offers = await offerRepository.listActiveOffers(
    effectiveDate,
    query.branch_id,
  );

  if (!query.tier_id) {
    return {
      items: offers.map((offer) => mapOffer(offer)),
    };
  }

  const tier = await offerRepository.findTierById(query.tier_id);

  if (!tier) {
    throw new APIError("Tier not found", 404);
  }

  return {
    items: offers
      .filter(
        (offer) =>
          !offer.min_tier ||
          offer.min_tier.minimum_points <= tier.minimum_points,
      )
      .map((offer) => mapOffer(offer)),
  };
};

const getOfferDetail = async (offerId: string) => {
  const offer = await offerRepository.findOfferById(offerId);

  if (!offer) {
    throw new APIError("Offer not found", 404);
  }

  assertOfferActive(offer, new Date());

  return mapOffer(offer);
};

const createOffer = async (input: CreateOfferInput) => {
  assertOfferWindow(input.start_at, input.end_at);

  if (input.branch_id) {
    const branch = await branchRepository.findBranchById(input.branch_id);

    if (!branch) {
      throw new APIError("Branch not found", 404);
    }
  }

  if (input.min_tier_id) {
    const tier = await offerRepository.findTierById(input.min_tier_id);

    if (!tier) {
      throw new APIError("Tier not found", 404);
    }
  }

  const offer = await offerRepository.createOffer({
    title: input.title,
    description: input.description ?? null,
    terms: input.terms ?? null,
    min_tier_id: input.min_tier_id ?? null,
    branch_id: input.branch_id ?? null,
    start_at: input.start_at,
    end_at: input.end_at ?? null,
    status: input.status ?? OfferStatus.active,
  });

  return mapOffer(offer);
};

const updateOffer = async (offerId: string, input: UpdateOfferInput) => {
  const existingOffer = await offerRepository.findOfferById(offerId);

  if (!existingOffer) {
    throw new APIError("Offer not found", 404);
  }

  const nextStartAt = input.start_at ?? existingOffer.start_at;
  const nextEndAt =
    input.end_at !== undefined ? input.end_at ?? null : existingOffer.end_at;

  assertOfferWindow(nextStartAt, nextEndAt);

  if (input.branch_id) {
    const branch = await branchRepository.findBranchById(input.branch_id);

    if (!branch) {
      throw new APIError("Branch not found", 404);
    }
  }

  if (input.min_tier_id) {
    const tier = await offerRepository.findTierById(input.min_tier_id);

    if (!tier) {
      throw new APIError("Tier not found", 404);
    }
  }

  const offer = await offerRepository.updateOffer(offerId, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined
      ? { description: input.description ?? null }
      : {}),
    ...(input.terms !== undefined ? { terms: input.terms ?? null } : {}),
    ...(input.min_tier_id !== undefined
      ? { min_tier_id: input.min_tier_id ?? null }
      : {}),
    ...(input.branch_id !== undefined ? { branch_id: input.branch_id ?? null } : {}),
    ...(input.start_at !== undefined ? { start_at: input.start_at } : {}),
    ...(input.end_at !== undefined ? { end_at: input.end_at ?? null } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
  });

  return mapOffer(offer);
};

const deactivateOffer = async (offerId: string) => {
  const existingOffer = await offerRepository.findOfferById(offerId);

  if (!existingOffer) {
    throw new APIError("Offer not found", 404);
  }

  const offer = await offerRepository.updateOffer(offerId, {
    status: OfferStatus.inactive,
  });

  return mapOffer(offer);
};

export const offerService = {
  listActiveOffers,
  getOfferDetail,
  createOffer,
  updateOffer,
  deactivateOffer,
};
