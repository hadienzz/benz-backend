import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { offerService } from "./offer.service";
import { ListActiveOffersQuery } from "./offer.schema";

const listActiveOffers = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as ListActiveOffersQuery;
    const data = await offerService.listActiveOffers(query);

    res.status(200).json({
      status: "success",
      message: "Offers fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getOfferDetail = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { offerId } = req.params as unknown as { offerId: string };
    const data = await offerService.getOfferDetail(offerId);

    res.status(200).json({
      status: "success",
      message: "Offer fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const createOffer = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await offerService.createOffer(req.body);

    res.status(201).json({
      status: "success",
      message: "Offer created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateOffer = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { offerId } = req.params as unknown as { offerId: string };
    const data = await offerService.updateOffer(offerId, req.body);

    res.status(200).json({
      status: "success",
      message: "Offer updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const deactivateOffer = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { offerId } = req.params as unknown as { offerId: string };
    const data = await offerService.deactivateOffer(offerId);

    res.status(200).json({
      status: "success",
      message: "Offer deactivated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const offerController = {
  listActiveOffers,
  getOfferDetail,
  createOffer,
  updateOffer,
  deactivateOffer,
};
